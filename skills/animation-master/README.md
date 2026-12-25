# Animation Master

Skill para agentes de código que dirige, programa, repara y comprueba animación web. No es una colección de efectos: decide qué merece moverse, usa la técnica más sencilla que dé el resultado y mira lo que ha hecho en un navegador antes de darlo por bueno.

## Instalar

Copia esta carpeta en `~/.claude/skills/animation-master/` (para todos tus proyectos) o en `.claude/skills/animation-master/` (para uno). Claude Code la detecta al empezar una sesión.

Funciona sin instalar nada más. Para aprovecharla entera:

| Con | Ganas |
|---|---|
| Python 3.10 o posterior | Censo del movimiento de un proyecto (`motion_scan.py`) |
| Node 20 o posterior y un Playwright ya instalado | Tiras de fotogramas, trayectorias, rendimiento y fugas (`motion_probe.mjs`) |
| ffmpeg y ffprobe | Medir vídeos y GIF de referencia (`video_motion.mjs`) |

## Usar

Se activa sola cuando pides algo relacionado con movimiento. También puedes invocarla con `/animation-master` seguido del encargo.

Si tienes muchas skills instaladas, Claude Code recorta las descripciones y puede no activarla: llámala por su nombre o añade a tu `CLAUDE.md` una línea como «Para cualquier cosa que se mueva en una web, usa la skill animation-master».

| Quieres | Escribe |
|---|---|
| Mejorar todas las animaciones de una web | `/animation-master Revisa todo el movimiento de esta web y mejóralo. Quita lo que sobre antes de añadir nada y enséñame el antes y el después.` |
| Un hero excepcional | `/animation-master Diseña la apertura de la portada para [producto]. Un solo momento memorable que salga de lo que hacemos. Dime la idea en una frase antes de programarla.` |
| Recrear una referencia | `/animation-master Recrea el movimiento de ref/entrada.mp4 en nuestra sección de proyectos. Mide tiempos y curvas, y usa nuestra identidad.` |
| Reparar transiciones | `/animation-master El menú salta si lo cierro antes de que termine de abrirse. Encuentra la causa y arréglalo sin rediseñar nada.` |
| Mejorar una landing | `/animation-master Esta landing se ve plantilla. Dale dirección al movimiento sin tocar textos ni estructura.` |
| Optimizar GSAP | `/animation-master El scroll va a tirones y usamos GSAP. Mide, busca la causa y enséñame las cifras antes y después.` |
| 3D | `/animation-master Convierte el render del producto en una escena 3D que se pueda girar, con alternativa sin WebGL y sin arrastre.` |
| Auditar accesibilidad | `/animation-master Audita el movimiento de la web con prefers-reduced-motion y WCAG. No toques código.` |
| Optimizar en móvil | `/animation-master En móvil las animaciones pesan y marean. Rehaz la versión móvil, no la encojas.` |
| Un sistema de movimiento | `/animation-master Define el sistema de movimiento del producto: tokens, reglas, qué no se anima, y aplícalo al botón y al modal.` |

Entiende ocho modos (crear, mejorar, reparar, optimizar, recrear, migrar, auditar y explicar) y los deduce del mensaje. Auditar y explicar nunca editan archivos.

## Contenido

```
SKILL.md       modos, criterio, reglas y entrega (lo único que se carga siempre)
references/    detalle por tema, se abre solo lo que toca
examples/      ejemplos ejecutables y un caso de reparación completo
scripts/       medir, censar, ajustar curvas y validar la skill
evals/         casos, proyectos con defectos, rúbrica y resultados
```

## Convivencia

Usa las skills especializadas que tengas instaladas (`gsap`, `lenis`, `react-bits`, `accessibility`…) y se apaña sin ellas. No modifica ninguna. Lo que digas en tu `CLAUDE.md` manda sobre sus recomendaciones.

## Actualizar

Sustituye la carpeta entera por la versión nueva y ejecuta `python scripts/validate_skill.py`. Si has cambiado algo por tu cuenta, guarda antes una copia. Los datos de soporte de navegadores y versiones tienen fecha en [references/sources.md](references/sources.md); conviene revisarlos cada seis meses.

## Límites

- La sonda mide en el navegador de tu equipo. No sustituye a un iPhone ni a un Android modesto.
- El WebKit de Playwright orienta, pero no es Safari.
- No edita vídeo, no anima personajes y no diseña por ti la identidad visual.

## Licencia

MIT. Las librerías que mencionan los ejemplos conservan la suya: GSAP es gratuito con licencia propia, no MIT; Motion, Three.js y React son MIT.
