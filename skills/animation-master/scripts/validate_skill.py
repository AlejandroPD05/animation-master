#!/usr/bin/env python3
"""Valida la estructura y la integridad de la skill. Solo biblioteca estándar.

    python validate_skill.py [carpeta de la skill] [--strict] [--json]

Comprueba SKILL.md y su frontmatter, archivos obligatorios, enlaces y anclas, rutas citadas, archivos
huérfanos o vacíos, sintaxis de scripts y ejemplos, evals y datos que no deben publicarse.
Salida: 0 correcto, 1 con errores (o avisos si --strict), 2 uso incorrecto.
"""
from __future__ import annotations

import ast
import json
import re
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote

KEYS = {"name", "description", "license", "compatibility", "metadata", "allowed-tools"}
REQUIRED = ["SKILL.md", "README.md", "CHANGELOG.md", "references/sources.md", "examples/README.md", "scripts/README.md",
            "evals/README.md", "evals/cases.jsonl", "evals/quality-rubric.md", "evals/expected-behaviors.md", "evals/regression-checklist.md"]
JUNK = {"node_modules", "__pycache__", ".motion-probe", ".DS_Store", "Thumbs.db", "dist", ".git", ".workspace"}
CASE_KEYS = {"id": str, "mode": str, "area": list, "prompt": str, "context": str, "expected": str, "acceptance": list, "blocking": list}
MODES = {"CREATE", "AUDIT", "FIX", "OPTIMIZE", "RECREATE", "ENHANCE", "MIGRATE", "EXPLAIN"}
RUBRIC = 100
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
TEXT = {".md", ".py", ".mjs", ".js", ".cjs", ".ts", ".tsx", ".jsx", ".css", ".html", ".json", ".jsonl", ".txt", ".yml", ".yaml"}
# Datos personales y secretos. Los patrones se parten para que este archivo no se detecte a sí mismo.
PRIVATE = [(r"[A-Za-z]:[\\/]+Users[\\/]+(?!<|\.\.\.|TU_|USUARIO|USERNAME)\w+", "ruta personal de Windows"), (r"/(?:home|Users)/(?!<|USER|usuario|you\b)[a-z][\w.-]+/", "ruta personal"),
           (r"\b(?:sk-[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16})\b", "posible credencial"), (r"-----BEGIN [A-Z ]*PRIVATE" + r" KEY-----", "clave privada")]


class Report:
    def __init__(self) -> None:
        self.errors: list[str] = []
        self.warnings: list[str] = []
        self.checks = 0

    def check(self, ok: bool, message: str, warn: bool = False) -> bool:
        self.checks += 1
        if not ok:
            (self.warnings if warn else self.errors).append(message)
        return ok


def frontmatter(text: str) -> tuple[dict[str, object], str, list[str]]:
    """Lee el subconjunto de YAML que usa una skill: pares clave: valor y un nivel anidado."""
    problems: list[str] = []
    m = re.match(r"---\r?\n(.*?)\r?\n---\r?\n(.*)", text, re.S)
    if not m:
        return {}, text, ["no empieza por un frontmatter delimitado con ---"]
    data: dict[str, object] = {}
    parent = None
    for n, line in enumerate(m[1].splitlines(), 2):
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        pair = re.match(r"(\s*)([\w-]+):(?:\s+(.*)|\s*)$", line)
        if not pair:
            problems.append(f"línea {n}: no es «clave: valor»")
            continue
        indent, key, value = pair[1], pair[2], (pair[3] or "").strip()
        if value[:1] in "'\"" and value:
            if len(value) < 2 or value[-1] != value[0]:
                problems.append(f"línea {n}: comillas sin cerrar en {key}")
            elif value[0] == "'" and re.search(r"(?<!')'(?!')", value[1:-1].replace("''", "")):
                problems.append(f"línea {n}: comilla simple sin duplicar en {key}")
            value = value[1:-1].replace("''", "'") if value[0] == "'" else value[1:-1]
        elif re.search(r":\s|\s#", value):
            problems.append(f"línea {n}: {key} contiene «: » o « #» y necesita comillas")
        if indent and parent:
            data.setdefault(parent, {})[key] = value  # type: ignore[index]
        elif key in data:
            problems.append(f"línea {n}: clave repetida {key}")
        else:
            data[key] = value if value else {}
            parent = key if not value else None
    return data, m[2], problems


def slug(heading: str) -> str:
    heading = re.sub(r"[`*_]|\[([^\]]*)\]\([^)]*\)", r"\1", heading).strip().lower()
    return re.sub(r"\s", "-", re.sub(r"[^\w\s-]", "", heading))


def strip_code(text: str) -> str:
    return re.sub(r"^(```|~~~).*?^\1", "", text, flags=re.S | re.M)


class Page(HTMLParser):
    """Comprueba balance de etiquetas y recoge recursos locales y scripts en línea."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.stack: list[str] = []
        self.problems: list[str] = []
        self.links: list[str] = []
        self.scripts: list[tuple[str, bool]] = []
        self.styles: list[str] = []
        self.seen: set[str] = set()
        self.lang = self.viewport = False
        self._grab = ""
        self._module = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = dict(attrs)
        self.seen.add(tag)
        self.lang |= tag == "html" and bool(a.get("lang"))
        self.viewport |= tag == "meta" and a.get("name") == "viewport"
        for k in ("src", "poster") + (("href",) if tag == "link" else ()):
            if a.get(k):
                self.links.append(a[k] or "")
        if tag == "script" and not a.get("src") and a.get("type") in (None, "module", "text/javascript"):
            self._grab, self._module = "script", a.get("type") == "module"
        elif tag == "style":
            self._grab = "style"
        if tag not in VOID:
            self.stack.append(tag)

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.stack.pop()

    def handle_endtag(self, tag: str) -> None:
        self._grab = ""
        optional = {"li", "p", "td", "th", "tr", "option", "dt", "dd"}
        while self.stack and self.stack[-1] != tag and self.stack[-1] in optional:
            self.stack.pop()
        if self.stack and self.stack[-1] == tag:
            self.stack.pop()
        else:
            self.problems.append(f"línea {self.getpos()[0]}: </{tag}> sin abrir o mal anidado")

    def handle_data(self, data: str) -> None:
        if self._grab == "script":
            self.scripts.append((data, self._module))
        elif self._grab == "style":
            self.styles.append(data)


def node_check(job: tuple[str, str, str]) -> str | None:
    """Sintaxis con node --check. Devuelve el error, o None."""
    label, code, ext = job
    with tempfile.TemporaryDirectory() as d:
        f = Path(d, "check" + ext)
        f.write_text(code, encoding="utf-8")
        r = subprocess.run(["node", "--check", str(f)], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode:
        line = next((x for x in r.stderr.splitlines() if "Error" in x), "error de sintaxis")
        return f"{label}: {line.strip()}"
    return None


def validate(root: Path) -> Report:
    r = Report()
    files = sorted(p for p in root.rglob("*") if p.is_file())
    rel = lambda p: p.relative_to(root).as_posix()

    # --- SKILL.md
    skill = root / "SKILL.md"
    if not r.check(skill.is_file(), f"SKILL.md no existe en {root}"):
        return r
    raw = skill.read_bytes()
    r.check(not raw.startswith(b"\xef\xbb\xbf"), "SKILL.md: tiene BOM; el frontmatter puede no leerse")
    meta, body, problems = frontmatter(raw.decode("utf-8", errors="replace"))
    for p in problems:
        r.check(False, f"SKILL.md: frontmatter, {p}")
    for k in meta:
        r.check(k in KEYS, f"SKILL.md: clave de frontmatter no estándar «{k}». Admitidas: {', '.join(sorted(KEYS))}")
    name, desc = str(meta.get("name") or ""), str(meta.get("description") or "")
    r.check(bool(re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", name)) and len(name) <= 64, f"SKILL.md: name «{name}» debe ser minúsculas, cifras y guiones, hasta 64")
    r.check(name == root.name, f"SKILL.md: name «{name}» no coincide con la carpeta «{root.name}»")
    r.check(80 <= len(desc) <= 1024, f"SKILL.md: description tiene {len(desc)} caracteres; entre 80 y 1024")
    r.check(not re.search(r"<[a-z/]", desc, re.I), "SKILL.md: description no puede contener etiquetas")
    lines = body.count("\n") + 1
    r.check(lines < 500, f"SKILL.md: {lines} líneas; el máximo es 500")
    r.check(len(body) / 3.6 < 5000, f"SKILL.md: unos {len(body) / 3.6:.0f} tokens; por encima de 5000 se recorta al compactar", warn=True)
    r.check(not re.search(r"\$(?:ARGUMENTS|\d)\b", body), "SKILL.md: $1 o $ARGUMENTS se sustituyen al cargar la skill", warn=True)

    # --- estructura
    for f in REQUIRED:
        r.check((root / f).is_file(), f"Falta {f}")
    for p in files:
        r.check(p.stat().st_size > 0 and (p.suffix not in TEXT or bool(p.read_bytes().strip())), f"{rel(p)}: archivo vacío")
    for d in (p for p in root.rglob("*") if p.is_dir()):
        r.check(any(d.iterdir()), f"{rel(d)}/: carpeta vacía")
        r.check(d.name not in JUNK, f"{rel(d)}/: no debe distribuirse")
    for p in files:
        r.check(p.name not in JUNK and p.suffix not in {".pyc", ".log", ".tmp"}, f"{rel(p)}: archivo temporal")
        r.check(p.stat().st_size < 1_500_000, f"{rel(p)}: pesa {p.stat().st_size // 1024} kB", warn=True)

    # --- texto, enlaces y rutas citadas
    texts: dict[str, str] = {}
    for p in files:
        if p.suffix in TEXT:
            try:
                texts[rel(p)] = p.read_text(encoding="utf-8")
            except UnicodeDecodeError:
                r.check(False, f"{rel(p)}: no es UTF-8")
    anchors = {k: {slug(h) for h in re.findall(r"^#{1,6}\s+(.+?)\s*$", strip_code(v), re.M)} for k, v in texts.items() if k.endswith(".md")}
    linked: dict[str, set[str]] = {}
    for k, v in ((k, v) for k, v in texts.items() if k.endswith(".md")):
        base, out = (root / k).parent, linked.setdefault(k, set())
        for target in re.findall(r"(?<!!)\[[^\]]*\]\(\s*<?([^)\s>]+)", strip_code(v)) + re.findall(r"!\[[^\]]*\]\(([^)\s]+)", v):
            if re.match(r"[a-z][a-z0-9+.-]*:|//", target, re.I):
                continue
            path, _, anchor = unquote(target).partition("#")
            dest = (base / path).resolve() if path else root / k
            if not r.check(dest.exists(), f"{k}: enlace roto a {target}"):
                continue
            if not r.check(dest.is_relative_to(root.resolve()), f"{k}: {target} sale de la skill y se romperá al instalarla"):
                continue
            key = dest.relative_to(root.resolve()).as_posix()
            out.add(key)
            if anchor and key in anchors:
                r.check(anchor in anchors[key], f"{k}: el ancla #{anchor} no existe en {key}")
        # Rutas escritas entre comillas invertidas o en comandos: también deben existir.
        for target in re.findall(r"(?:\$\{CLAUDE_SKILL_DIR\}/)?((?:references|scripts|examples|evals)/[\w./-]*\w\.(?:md|mjs|py|html|tsx|json|jsonl))", v):
            hit = next((c for c in (root / target, base / target) if c.is_file()), None)
            if r.check(hit is not None, f"{k}: cita {target}, que no existe"):
                out.add(hit.resolve().relative_to(root.resolve()).as_posix())  # type: ignore[union-attr]
    for k in texts:
        if k.startswith("references/"):
            r.check(k in linked.get("SKILL.md", set()), f"{k}: no se enlaza desde SKILL.md, así que nadie sabrá que existe")
    index = texts.get("examples/README.md", "")
    for k in texts:
        if re.match(r"examples/(?!README)", k) and k.endswith((".html", ".tsx", ".md")) and not k.endswith(("main.tsx", "react/index.html")):
            r.check(k.removeprefix("examples/") in index, f"{k}: no aparece en examples/README.md")
    for k, v in texts.items():
        for pattern, what in PRIVATE:
            m = re.search(pattern, v)
            r.check(m is None, f"{k}:{v[:m.start()].count(chr(10)) + 1 if m else 0}: {what}")
        if not k.startswith(("evals/fixtures/", "scripts/validate_skill")):
            m = re.search(r"\b(TODO|FIXME|XXX|Lorem ipsum)\b", v)
            r.check(m is None, f"{k}: queda un «{m[0] if m else ''}»", warn=True)

    # --- código
    jobs: list[tuple[str, str, str]] = [(k, v, Path(k).suffix) for k, v in texts.items() if k.endswith((".mjs", ".js", ".cjs"))]
    jobs = [(k, v, ".mjs" if s == ".js" else s) for k, v, s in jobs]
    for k, v in texts.items():
        if k.endswith(".py"):
            try:
                ast.parse(v)
            except SyntaxError as e:
                r.check(False, f"{k}:{e.lineno}: {e.msg}")
        elif k.endswith(".json"):
            try:
                json.loads(v)
            except ValueError as e:
                r.check(False, f"{k}: JSON no válido, {e}")
        elif k.endswith(".html"):
            page = Page()
            page.feed(v)
            for p in page.problems[:3]:
                r.check(False, f"{k}: {p}")
            r.check(all(t in {"p", "li"} for t in page.stack), f"{k}: etiquetas sin cerrar: {', '.join(page.stack[-3:])}")
            r.check("title" in page.seen and page.lang and page.viewport, f"{k}: falta title, lang o viewport")
            for link in page.links:
                if re.match(r"https?:|//", link):
                    r.check(bool(re.search(r"@\d+\.\d+\.\d+", link)), f"{k}: {link} no fija versión")
                elif not re.match(r"data:|#|\$", link):
                    target = (root / k).parent / link.lstrip("/").split("?")[0]
                    r.check(target.exists(), f"{k}: recurso inexistente {link}")
            for url in re.findall(r"""['"](https://(?:cdn\.jsdelivr\.net|unpkg\.com|esm\.sh)/[^'"]+)""", v):
                r.check(bool(re.search(r"@\d+\.\d+\.\d+", url)), f"{k}: {url} no fija versión")
            if k.startswith("examples/") and "/react/" not in k:
                r.check("prefers-reduced-motion" in v, f"{k}: no contempla prefers-reduced-motion")
            jobs += [(f"{k} (script en línea)", code, ".mjs" if module else ".cjs") for code, module in page.scripts if code.strip()]
    if shutil.which("node"):
        with ThreadPoolExecutor(8) as pool:
            for job, error in zip(jobs, pool.map(node_check, jobs)):
                r.check(error is None, error or job[0])
    else:
        r.check(False, "node no está instalado: no se ha comprobado la sintaxis de JavaScript", warn=True)

    # --- evals
    ids: set[str] = set()
    modes: set[str] = set()
    count = 0
    for n, line in enumerate(texts.get("evals/cases.jsonl", "").splitlines(), 1):
        if not line.strip():
            continue
        count += 1
        try:
            case = json.loads(line)
        except ValueError as e:
            r.check(False, f"evals/cases.jsonl:{n}: {e}")
            continue
        for key, kind in CASE_KEYS.items():
            r.check(isinstance(case.get(key), kind) and bool(case.get(key)), f"evals/cases.jsonl:{n}: falta {key} o está vacío")
        r.check(case.get("mode") in MODES, f"evals/cases.jsonl:{n}: modo desconocido {case.get('mode')}")
        r.check(case.get("id") not in ids, f"evals/cases.jsonl:{n}: id repetido {case.get('id')}")
        ids.add(case.get("id"))
        modes.add(case.get("mode"))
        if case.get("fixture"):
            r.check((root / "evals/fixtures" / case["fixture"]).is_dir(), f"evals/cases.jsonl:{n}: no existe el fixture {case['fixture']}")
    r.check(count >= 18, f"evals/cases.jsonl: {count} casos; se piden 18")
    r.check(MODES <= modes, f"evals/cases.jsonl: modos sin caso: {', '.join(sorted(MODES - modes))}")
    points = [int(x) for x in re.findall(r"^\|[^|]+\|\s*(\d+)\s*\|", texts.get("evals/quality-rubric.md", ""), re.M)]
    r.check(sum(points) == RUBRIC, f"evals/quality-rubric.md: los bloques suman {sum(points)}, no {RUBRIC}")

    version = (meta.get("metadata") or {}).get("version") if isinstance(meta.get("metadata"), dict) else None
    latest = re.search(r"^##\s+\[?(\d+\.\d+\.\d+)", texts.get("CHANGELOG.md", ""), re.M)
    r.check(bool(version and latest and version == latest[1]), f"La versión de SKILL.md ({version}) no coincide con CHANGELOG.md ({latest[1] if latest else 'ninguna'})")
    return r


def main() -> int:
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8")  # type: ignore[union-attr]
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    flags = {a for a in sys.argv[1:] if a.startswith("--")}
    if flags - {"--strict", "--json"} or len(args) > 1:
        print(__doc__)
        return 0 if flags == {"--help"} else 2
    root = Path(args[0]).resolve() if args else Path(__file__).resolve().parent.parent
    if not root.is_dir():
        print(f"No existe la carpeta {root}", file=sys.stderr)
        return 2
    r = validate(root)
    failed = bool(r.errors or ("--strict" in flags and r.warnings))
    if "--json" in flags:
        print(json.dumps({"ok": not failed, "checks": r.checks, "errors": r.errors, "warnings": r.warnings}, ensure_ascii=False, indent=2))
    else:
        for e in r.errors:
            print(f"ERROR  {e}")
        for w in r.warnings:
            print(f"AVISO  {w}")
        print(f"{r.checks} comprobaciones, {len(r.errors)} errores, {len(r.warnings)} avisos: {'NO VÁLIDA' if failed else 'VÁLIDA'}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
