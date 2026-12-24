#!/usr/bin/env python3
"""Empaqueta la skill en dist/animation-master-X.Y.Z.zip, sin temporales, cachés ni archivos ocultos. Uso: python site/package.py"""
import re, zipfile
from pathlib import Path

ROOT = Path(__file__).parent.parent
SKILL = ROOT / "skills/animation-master"
SKIP = {"node_modules", "__pycache__", "dist", ".motion-probe"}
version = re.search(r"version: (\S+)", (SKILL / "SKILL.md").read_text(encoding="utf-8"))[1]
out = ROOT / f"dist/animation-master-{version}.zip"
out.parent.mkdir(exist_ok=True)
files = [p for p in sorted(SKILL.rglob("*")) if p.is_file() and not any(x in SKIP or x.startswith(".") for x in p.relative_to(SKILL).parts)]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for p in files:
        z.write(p, Path("animation-master") / p.relative_to(SKILL))
    z.write(ROOT / "LICENSE", "animation-master/LICENSE")
print(out.name, len(files) + 1, "archivos", out.stat().st_size // 1024, "kB")
