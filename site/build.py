#!/usr/bin/env python3
"""Genera docs/index.html (es) y docs/en/index.html a partir de template.html y body.html.

Textos en pareja: [[español||English]]. Uso: python site/build.py
"""
import json, re
from datetime import date
from pathlib import Path

HERE, OUT = Path(__file__).parent, Path(__file__).parent.parent / "docs"
BASE = "https://alejandropd05.github.io/animation-master/"
REPO = "https://github.com/AlejandroPD05/animation-master"
VERSION = re.search(r"version: (\S+)", (HERE.parent / "skills/animation-master/SKILL.md").read_text(encoding="utf-8"))[1]
src = (HERE / "template.html").read_text(encoding="utf-8")
for part in ("body", "case"):
    src = src.replace("{{include:%s}}" % part, (HERE / f"{part}.html").read_text(encoding="utf-8"))

for i, lang in enumerate(("es", "en")):
    page = re.sub(r"\[\[(.*?)\|\|(.*?)\]\]", lambda m: m[i + 1], src, flags=re.S)
    url = BASE + ("en/" if i else "")
    text = lambda s: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", s)).strip()
    faq = re.findall(r"<summary>(.*?)</summary>\s*<div>(.*?)</div>", page, re.S)
    desc = re.search(r'name="description" content="(.*?)"', page)[1]
    graph = [{"@type": "SoftwareSourceCode", "name": "Animation Master", "description": desc, "url": url, "codeRepository": REPO,
              "license": "https://opensource.org/license/mit", "version": VERSION, "inLanguage": lang, "programmingLanguage": ["JavaScript", "Python"],
              "runtimePlatform": "Claude Code", "author": {"@type": "Person", "name": "AlejandroPD05", "url": "https://github.com/AlejandroPD05"}}]
    if faq:
        graph.append({"@type": "FAQPage", "inLanguage": lang, "mainEntity": [{"@type": "Question", "name": text(q), "acceptedAnswer": {"@type": "Answer", "text": text(a)}} for q, a in faq]})
    values = {"lang": lang, "url": url, "base": BASE, "root": "../" if i else "", "self": "./", "version": VERSION,
              "jsonld": json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False).replace("</", "<\\/")}
    page = re.sub(r"\{\{(\w+)\}\}", lambda m: values[m[1]], page)
    assert "[[" not in page and "||" not in page, "pareja de idiomas mal cerrada"
    dest = OUT / ("en/index.html" if i else "index.html")
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(page, encoding="utf-8", newline="\n")

today = date.today().isoformat()
alt = "".join(f'<xhtml:link rel="alternate" hreflang="{h}" href="{u}"/>' for h, u in (("es", BASE), ("en", BASE + "en/"), ("x-default", BASE + "en/")))
(OUT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    + "".join(f"  <url><loc>{u}</loc><lastmod>{today}</lastmod>{alt}</url>\n" for u in (BASE, BASE + "en/")) + "</urlset>\n", encoding="utf-8", newline="\n")
(OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {BASE}sitemap.xml\n", encoding="utf-8", newline="\n")
(OUT / ".nojekyll").touch()
print("docs/ generado, versión", VERSION)
