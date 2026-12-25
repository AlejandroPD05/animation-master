# Animation Master

**English** · [Español](#español) · [Website](https://alejandropd05.github.io/animation-master/en/)

An [Agent Skill](https://agentskills.io) that gives coding agents such as Claude Code the judgement of a motion director, the craft of a web animation engineer and the habits of a QA specialist. It decides what deserves to move, uses the simplest technique that gives the best result, and looks at what it made, frame by frame in a real browser, before calling it done.

It is not a library of effects.

## Install

As a Claude Code plugin, typing each line on its own:

```
/plugin marketplace add AlejandroPD05/animation-master
/plugin install animation-master@animation-master
```

Or by copying the folder:

```bash
git clone --depth 1 https://github.com/AlejandroPD05/animation-master
mkdir -p ~/.claude/skills
cp -r animation-master/skills/animation-master ~/.claude/skills/
```

Start a new session and ask for something: “the menu jumps if I close it before it finishes opening”, or call it directly with `/animation-master`. Installed as a plugin, the command is `/animation-master:animation-master`.

The instructions are written in Spanish. The agent answers in your language.

## What it does

| Mode | You say | You get |
|---|---|---|
| Create | “Animate this hero” | One idea that belongs to your product, built and tested |
| Enhance | “It looks like a template” | Fewer pieces, better directed, and a list of what was removed |
| Fix | “Sometimes it closes by itself” | The proven cause and the smallest fix |
| Optimise | “It stutters on my phone” | Measurements before and after, same look |
| Recreate | “Like in this video” | Measured timing and curves, in your own identity |
| Migrate | “Drop this library” | Same behaviour without the dependency |
| Audit | “Review the motion” | Findings by severity, with file and line. Edits nothing |
| Explain | “Why does it flicker?” | The explanation, on your own code. Edits nothing |

It covers CSS, the Web Animations API, View Transitions, GSAP, Motion, SVG, Lottie, Rive, Canvas, Three.js and Pixi, with or without React, Next, Vue, Nuxt, Svelte, Astro or Angular.

## What is inside

| Folder | Content |
|---|---|
| [`SKILL.md`](skills/animation-master/SKILL.md) | Modes, judgement, rules and delivery. The only file that always loads |
| [`references/`](skills/animation-master/references) | 18 topic guides, opened only when the task needs them |
| [`examples/`](skills/animation-master/examples) | Runnable pages, a React project and a complete repair with its measurements |
| [`scripts/`](skills/animation-master/scripts) | Film strips, trajectories, performance, leaks, motion census, curve fitting, reference video timing |
| [`evals/`](skills/animation-master/evals) | Cases, faulty projects, rubric and [results](skills/animation-master/evals/RESULTS.md) |

The scripts need nothing installed by the skill. The probe uses Node 20 and a Playwright you already have; the video tool needs ffmpeg. Without them the skill still works, and says what it could not check.

## Does it help?

Eight of the twenty cases have been run with and without the skill and graded blind by another agent that opened the pages. Average: **78.7 with it, 73.7 without**, preferred in 7 of 8. That is a modest gain, from one run per case, and five of those cases were used to correct the skill. It helps most with reduced motion, mobile and cost, and least with small repairs a model already solves. One case still fails. [Full results](skills/animation-master/evals/RESULTS.md), in Spanish.

If you have many skills installed, Claude Code shortens their descriptions and may not pick this one by itself. Call it by name, or mention it in your `CLAUDE.md`.

## Limits

- It measures in the browser on your machine. It has not been tested in Safari or on real phones, and it will tell you so instead of promising 60 fps.
- It does not edit video, rig characters or design your brand.

## Contributing

Run `python skills/animation-master/scripts/validate_skill.py` before opening a pull request, and add the evidence for any claim about browser behaviour to `references/sources.md`.

The website is generated: edit `site/` and run `python site/build.py`.

## Licence

[MIT](LICENSE). Libraries mentioned in the examples keep their own licence: GSAP is free but not MIT. The website fonts, Archivo and Shantell Sans, use the SIL Open Font License.

---

## Español

Una [Agent Skill](https://agentskills.io) que da a los agentes de código, como Claude Code, el criterio de un director de movimiento, el oficio de un ingeniero de animación web y las costumbres de alguien de control de calidad. Decide qué merece moverse, usa la técnica más sencilla que dé el mejor resultado y mira lo que ha hecho, fotograma a fotograma en un navegador real, antes de darlo por bueno.

No es una colección de efectos.

**Instalar:** los mismos comandos de arriba. Abre una sesión nueva y pide algo como «el menú salta si lo cierro antes de que termine de abrirse», o invócala con `/animation-master` (como plugin, `/animation-master:animation-master`).

**Usar:** en el [README de la skill](skills/animation-master/README.md) hay diez encargos listos para copiar, los requisitos opcionales, cómo actualizarla y sus límites.

**¿Sirve?** Ocho de los veinte casos se han hecho con y sin la skill, puntuados a ciegas por otro agente que abría las páginas: 78,7 de media con ella y 73,7 sin ella, preferida en 7 de 8. Es una mejora modesta, con una ejecución por caso, y uno sigue fallando. Detalle y pendientes en [RESULTS.md](skills/animation-master/evals/RESULTS.md).

**Web:** [alejandropd05.github.io/animation-master](https://alejandropd05.github.io/animation-master/)
