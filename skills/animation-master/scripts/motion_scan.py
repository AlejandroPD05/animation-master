#!/usr/bin/env python3
"""Inventario estático del movimiento de un proyecto web. Solo biblioteca estándar; no modifica nada.

    python motion_scan.py <carpeta del proyecto> [--json] [--max 8]

Devuelve: stack y versiones instaladas, censo de duraciones y curvas (para ver si hay sistema o caos)
e indicios de defectos con archivo:línea. Son indicios por patrón, no veredictos: confirma cada uno
leyendo el código o midiendo con motion_probe.mjs antes de proponer un cambio.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

SKIP = {"node_modules", ".git", "dist", "build", "out", ".next", ".nuxt", ".svelte-kit", ".astro", ".output", "coverage",
        "vendor", "target", "playwright-report", "test-results", ".angular", "__pycache__", ".motion-probe", ".turbo", ".vercel"}
STYLE = {".css", ".scss", ".sass", ".less"}
MIXED = {".vue", ".svelte", ".astro", ".html"}
CODE = {".js", ".mjs", ".ts", ".jsx", ".tsx"}
LIBS = ["gsap", "@gsap/react", "motion", "framer-motion", "motion-v", "lenis", "@studio-freight/lenis", "locomotive-scroll", "animejs",
        "@formkit/auto-animate", "@react-spring/web", "three", "@react-three/fiber", "@react-three/drei", "@react-three/postprocessing",
        "pixi.js", "lottie-web", "lottie-react", "@lottiefiles/dotlottie-web", "@lottiefiles/dotlottie-react", "@rive-app/canvas",
        "@rive-app/webgl2", "@rive-app/react-canvas", "@rive-app/react-webgl2", "aos", "swiper", "@barba/core", "ogl",
        "react", "next", "vue", "nuxt", "svelte", "@sveltejs/kit", "astro", "@angular/core", "@angular/animations", "tailwindcss",
        "tw-animate-css", "tailwindcss-animate", "@playwright/test", "playwright", "vite", "typescript"]
MOTION_LIBS = r"gsap|motion|framer-motion|motion-v|lenis|locomotive-scroll|animejs|three|@react-three/\w+|@react-spring/\w+|@rive-app/[\w-]+|@lottiefiles/[\w-]+|lottie-web|lottie-react|aos|swiper|@angular/animations|pixi\.js|ogl"
LAYOUT = r"(?:width|height|max-height|min-height|max-width|top|left|right|bottom|margin(?:-\w+)?|padding(?:-\w+)?|font-size|letter-spacing|line-height|inset)"

# id, gravedad orientativa, mensaje, patrón, extensiones, condición opcional sobre el archivo completo
Rule = tuple
RULES: list[Rule] = [
    ("transition-all", "media", "transition: all anima también lo que no se pretendía (y propiedades de layout)", r"transition(?:-property)?\s*:\s*all\b|(?<![\w-])transition-all(?![\w-])", None, None),
    ("layout-transition", "media", "transición sobre una propiedad que recalcula layout", rf"transition(?:-property)?\s*:[^;{{}}]*(?<![\w-]){LAYOUT}(?![\w-])", None, None),
    ("scroll-listener", "media", "listener de scroll en el hilo principal: ¿basta ScrollTimeline, IntersectionObserver o sticky?", r"addEventListener\(\s*['\"]scroll['\"]", None, None),
    ("gsap-no-cleanup", "alta", "GSAP en un componente sin useGSAP / context / matchMedia / revert / kill", r"\bgsap\.(?:to|from|fromTo|timeline)\(|ScrollTrigger\.create\(", {".jsx", ".tsx", ".vue", ".svelte"}, lambda s: not re.search(r"useGSAP|gsap\.context|matchMedia\(|\.revert\(|\.kill\(", s)),
    ("raf-no-cancel", "alta", "requestAnimationFrame en un componente sin cancelAnimationFrame", r"requestAnimationFrame\(", {".jsx", ".tsx", ".vue", ".svelte"}, lambda s: "cancelAnimationFrame" not in s),
    ("listener-no-cleanup", "alta", "addEventListener global en un componente sin removeEventListener ni AbortSignal", r"(?:window|document)\.addEventListener\(", {".jsx", ".tsx", ".vue", ".svelte"}, lambda s: "removeEventListener" not in s and "signal" not in s),
    ("useframe-setstate", "alta", "setState dentro de useFrame: re-render de React en cada fotograma", r"useFrame\([^)]*\)\s*=>\s*\{[^}]*(?<![.\w])set[A-Z]\w*\(", {".jsx", ".tsx"}, None),
    ("useframe-alloc", "media", "se crean objetos three en cada fotograma: reutiliza uno externo", r"useFrame\([^)]*\)\s*=>\s*\{[^}]*new\s+(?:THREE\.)?(?:Vector|Quaternion|Matrix|Color|Euler)", {".jsx", ".tsx"}, None),
    ("three-no-dispose", "media", "renderer de three sin dispose()", r"new\s+(?:THREE\.)?(?:WebGL|WebGPU)Renderer\(", None, lambda s: ".dispose(" not in s),
    ("timeline-order", "alta", "animation-timeline declarado antes del shorthand animation, que lo reinicia", r"animation-timeline\s*:[^;]+;[^{}]*?(?<![\w-])animation\s*:", None, None),
    ("timeline-no-supports", "media", "animation-timeline sin @supports: comprueba el estado sin soporte", r"animation-timeline\s*:", None, lambda s: "@supports" not in s and "CSS.supports" not in s),
    ("will-change-static", "baja", "will-change fijo en CSS: retiene una capa por elemento", r"will-change\s*:\s*(?!auto)", None, None),
    ("timeout-sequence", "media", "setTimeout con cambio de clase o estado: secuencia frágil si se interrumpe", r"setTimeout\([^;]{0,120}(?:classList|\.style\.|(?<![.\w])set[A-Z]\w*\()", None, None),
    ("smooth-global", "baja", "scroll-behavior: smooth global: chocará con Lenis/ScrollTrigger y con cambios de ruta", r"(?:html|:root)[^{}]*\{[^}]*scroll-behavior\s*:\s*smooth", None, None),
    ("focus-removed", "alta", "outline eliminado: comprueba que hay un :focus-visible equivalente", r"outline\s*:\s*(?:none|0)\b", None, lambda s: "focus-visible" not in s),
]
KEYFRAMES = re.compile(r"@keyframes\s+([\w-]+)\s*\{((?:[^{}]|\{[^{}]*\})*)\}", re.S)
TIME = r"(\d*\.?\d+)(ms|s)\b"


def files(root: Path):
    stack = [root]
    while stack:
        try:
            entries = list(stack.pop().iterdir())
        except OSError:
            continue
        for p in entries:
            if p.is_dir():
                # Las carpetas ocultas (.claude, .agents…) no son el proyecto.
                if p.name not in SKIP and not p.name.startswith(("dist", ".")) and not p.is_symlink():
                    stack.append(p)
            elif p.suffix in STYLE | MIXED | CODE and not p.name.endswith((".min.js", ".min.css", ".d.ts")) and p.stat().st_size < 600_000:
                yield p


def strip_comments(s: str) -> str:
    blank = lambda m: re.sub(r"[^\n]", " ", m.group(0))
    return re.sub(r"(?<![:'\"\\])//[^\n]*", blank, re.sub(r"/\*.*?\*/|<!--.*?-->", blank, s, flags=re.S))


def stack_of(root: Path) -> dict:
    inner = sorted(p.parent.relative_to(root).as_posix() for g in ("*/package.json", "*/*/package.json") for p in root.glob(g) if not SKIP & set(p.parts) and not any(x.startswith(".") for x in p.relative_to(root).parts))
    out: dict = {"packages": {}, "innerPackages": inner[:12], "lockfiles": [n for n in ("package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock", "bun.lockb") if (root / n).exists()]}
    try:
        pkg = json.loads((root / "package.json").read_text(encoding="utf-8-sig"))
    except (OSError, ValueError):
        out["note"] = "sin package.json legible: probablemente un sitio estático o la raíz de un monorepo"
        return out
    deps = {**pkg.get("dependencies", {}), **pkg.get("devDependencies", {})}
    for lib in LIBS:
        if lib in deps:
            try:
                installed = json.loads((root / "node_modules" / lib / "package.json").read_text(encoding="utf-8"))["version"]
            except (OSError, ValueError, KeyError):
                installed = "no instalado"
            out["packages"][lib] = {"declared": deps[lib], "installed": installed}
    out["scripts"] = pkg.get("scripts", {})
    return out


def scan(root: Path) -> dict:
    hits: dict[str, list[str]] = defaultdict(list)
    dur, ease, imports = Counter(), Counter(), Counter()
    reduced, infinite, motion_files, total = [], [], set(), 0
    css_vars: dict[str, str] = {}
    refs: Counter = Counter()
    for p in files(root):
        try:
            raw = p.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        total += 1
        s, rel = strip_comments(raw), p.relative_to(root).as_posix()
        line = lambda i: s.count("\n", 0, i) + 1
        if re.search(r"prefers-reduced-motion|useReducedMotion|reducedMotion|prefersReducedMotion|motion-(?:reduce|safe):", s):
            reduced.append(rel)
        if re.search(r"@keyframes|transition\s*:|animation\s*:|\bgsap\b|motion/|framer-motion|\.animate\(|useFrame|requestAnimationFrame|startViewTransition|transition-(?:all|transform|opacity|colors)", s):
            motion_files.add(rel)
        for rid, _, _, pat, exts, cond in RULES:
            if exts and p.suffix not in exts:
                continue
            if rid == "listener-no-cleanup" and p.stem in {"main", "index", "entry-client"}:
                continue  # el punto de entrada vive tanto como la página
            if cond and not cond(s):
                continue
            hits[rid] += [f"{rel}:{line(m.start())}" for m in re.finditer(pat, s, re.S)]
        for m in KEYFRAMES.finditer(s):
            if re.search(rf"(?<![\w-]){LAYOUT}\s*:", m.group(2)):
                hits["layout-keyframes"].append(f"{rel}:{line(m.start())} ({m.group(1)})")
        infinite += [f"{rel}:{line(m.start())}" for m in re.finditer(r"animation(?:-iteration-count)?\s*:[^;{}]*\binfinite\b|repeat\s*:\s*(?:-1|Infinity)\b|iterations\s*:\s*Infinity|--animate-[\w-]+\s*:[^;{}]*\binfinite\b|(?<![\w-])animate-(?:spin|pulse|ping|bounce)\b", s)]
        for m in re.finditer(r"(--[\w-]*(?:dur|ease|time|motion|spring|delay)[\w-]*)\s*:\s*([^;}{]+)[;}]", s):
            css_vars[m.group(1)] = m.group(2).strip()[:70]
        for m in re.finditer(r"(?<![\w-])(?:transition|animation)(?:-duration)?\s*:\s*([^;{}]+)", s):
            refs.update(re.findall(r"var\((--[\w-]+)", m.group(1)))
            for part in re.split(r",(?![^(]*\))", m.group(1)):
                t = re.search(TIME, part)
                if t and float(t.group(1)) * (1000 if t.group(2) == "s" else 1) >= 1:  # 0.01ms es un apagado, no una duración
                    dur[f"{round(float(t.group(1)) * (1000 if t.group(2) == 's' else 1))}ms"] += 1
                ease.update(re.findall(r"cubic-bezier\([^)]*\)|(?<![\w-])(?:ease-in-out|ease-in|ease-out|ease|linear)(?![\w(-])", part))
        if p.suffix in CODE | MIXED:
            dur.update(f"{round(float(v) * 1000)}ms" for v in re.findall(r"\bduration\s*:\s*(\d*\.?\d+)(?=\s*[,}\n])", s) if float(v) <= 20)
            dur.update(f"{v}ms" for v in re.findall(r"(?<![\w-])duration-(\d+)\b", s))
            ease.update(f"[{v}]" for v in re.findall(r"\bease\s*:\s*\[([^\]]+)\]", s))
            ease.update(re.findall(r"\bease\s*:\s*['\"]([\w.(),\s-]+)['\"]", s))
            imports.update(re.findall(rf"(?:from\s+|import\s*\(?\s*|require\(\s*)['\"]((?:{MOTION_LIBS})(?:[/@][\w/@.-]*)?)['\"]", s))
        imports.update(f"{m} (script)" for m in re.findall(rf"<script[^>]+src=['\"][^'\"]*?/({MOTION_LIBS})(?=[@/.])", s))
    for name, n in refs.items():  # var(--dur-1) cuenta como la duración o la curva que contiene
        value = css_vars.get(name, "")
        t = re.fullmatch(TIME.replace(r"\b", ""), value)
        if t:
            dur[f"{round(float(t.group(1)) * (1000 if t.group(2) == 's' else 1))}ms"] += n
        elif re.match(r"cubic-bezier|linear\(|ease", value):
            ease[value] += n
    meta = {r[0]: (r[1], r[2]) for r in RULES} | {"layout-keyframes": ("media", "@keyframes anima propiedades que recalculan layout")}
    findings = [{"id": k, "severity": meta[k][0], "message": meta[k][1], "count": len(v), "where": v} for k, v in hits.items() if v]
    pk = stack_of(root)
    names = pk["packages"]
    if motion_files and not reduced:
        findings.append({"id": "no-reduced-motion", "severity": "alta", "message": "hay movimiento y ninguna mención a prefers-reduced-motion", "count": len(motion_files), "where": sorted(motion_files)})
    if "framer-motion" in names and "motion" in names:
        findings.append({"id": "motion-duplicated", "severity": "media", "message": "framer-motion y motion instalados a la vez", "count": 1, "where": ["package.json"]})
    if {"lenis", "locomotive-scroll"} <= names.keys():
        findings.append({"id": "two-smooth-scrolls", "severity": "alta", "message": "dos librerías de scroll suave", "count": 1, "where": ["package.json"]})
    findings.sort(key=lambda f: (["alta", "media", "baja"].index(f["severity"]), -f["count"]))
    return {"root": str(root), "stack": pk, "filesScanned": total, "filesWithMotion": len(motion_files), "reducedMotionIn": reduced,
            "imports": dict(imports.most_common()), "durations": dict(dur.most_common()), "easings": dict(ease.most_common()),
            "motionTokens": css_vars, "infinite": infinite, "findings": findings}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("root")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--max", type=int, default=8, help="ubicaciones mostradas por indicio")
    a = ap.parse_args()
    root = Path(a.root).resolve()
    if not root.is_dir():
        print(f"Error: no es una carpeta: {root}", file=sys.stderr)
        return 2
    r = scan(root)
    if a.json:
        print(json.dumps(r, ensure_ascii=False, indent=2))
        return 0
    few = lambda d, n=14: ", ".join(f"{k} ×{v}" for k, v in list(d.items())[:n]) or "ninguna"
    print(f"Proyecto: {r['root']}\nArchivos: {r['filesScanned']} leídos, {r['filesWithMotion']} con movimiento")
    print("Stack: " + (", ".join(f"{k} {v['installed'] if v['installed'] != 'no instalado' else v['declared'] + ' (no instalado)'}" for k, v in r["stack"]["packages"].items()) or r["stack"].get("note", "sin librerías conocidas")))
    if r["stack"]["innerPackages"]:
        print(f"Hay otros package.json: {', '.join(r['stack']['innerPackages'])}. Repite el censo en el que toque")
    print(f"Importaciones: {few(r['imports'])}\nDuraciones ({len(r['durations'])} distintas): {few(r['durations'])}\nCurvas ({len(r['easings'])} distintas): {few(r['easings'])}")
    print("Tokens de movimiento: " + (", ".join(f"{k}={v}" for k, v in list(r["motionTokens"].items())[:12]) or "ninguno"))
    print(f"Reduced motion en: {', '.join(r['reducedMotionIn'][:8]) or 'ningún archivo'}")
    if r["infinite"]:
        print(f"Bucles infinitos ({len(r['infinite'])}): {', '.join(r['infinite'][:a.max])}")
    print("\nIndicios (confírmalos antes de tocar nada):" if r["findings"] else "\nSin indicios por patrón. Eso no significa que el movimiento sea bueno: mídelo y míralo.")
    for f in r["findings"]:
        more = f" (+{f['count'] - a.max})" if f["count"] > a.max else ""
        print(f"  [{f['severity']}] {f['message']} ×{f['count']}\n      {', '.join(f['where'][:a.max])}{more}")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
