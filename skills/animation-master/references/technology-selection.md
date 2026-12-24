# Elegir tecnología

Lee esto cuando no esté claro con qué hacerlo, cuando alguien proponga añadir una librería o al planear una migración.

Primero, dos filtros que ganan a cualquier tabla: **lo que ya usa el proyecto** y **lo que prefiere la persona** (`CLAUDE.md`, `AGENTS.md`, conversación). Si su configuración dice «GSAP por defecto», GSAP es la respuesta salvo que el caso concreto lo haga peor, y entonces se explica en una frase y se le deja decidir.

## Matriz

| Necesidad | Primera opción | Sube a | Cuando |
|---|---|---|---|
| Hover, foco, pulsación | CSS `transition` | nada | |
| Aparecer y desaparecer (menú, modal) | CSS `@starting-style` con `popover` o `dialog` | Motion `AnimatePresence` | React retira el nodo y la salida importa en todos los navegadores |
| Altura automática | `grid-template-rows: 0fr → 1fr` | `interpolate-size` como mejora | Ver soporte en [css-and-waapi](css-and-waapi.md) |
| Muelle sin gesto | `linear()` generado con `easing.mjs` | Muelle propio en JS ([spring-sheet](../examples/javascript/spring-sheet.html)) o Motion | Hay que interrumpirlo conservando velocidad: CSS y WAAPI conservan la posición, no la velocidad |
| Arrastre con inercia | Pointer Events y un muelle propio (60 líneas) | Motion `drag`, GSAP Draggable | Hay límites, reordenación o varios gestos |
| Aparecer al hacer scroll | `IntersectionObserver` y una clase | `animation-timeline: view()` | El progreso sigue al scroll |
| Progreso ligado al scroll | `animation-timeline` | GSAP ScrollTrigger | Hay varios elementos coordinados, inercia o cálculos |
| Sección fija | `position: sticky` | ScrollTrigger `pin` | Un ancestro impide sticky o hay que fijar fuera de su contenedor |
| Cambio de vista con elemento compartido | View Transitions | Motion `layoutId`, GSAP Flip | Hay que interrumpir a mitad o dentro de un componente vivo |
| Reordenar una lista | View Transitions | Motion `layout`, GSAP Flip | Cambios muy seguidos |
| Texto por palabras o líneas | `<span>` a mano si el texto es fijo | GSAP SplitText | El corte de línea depende del ancho |
| Trazado SVG | `pathLength="1"` y CSS | GSAP DrawSVG o MorphSVG | Formas incompatibles o secuencia larga |
| Secuencia de más de cuatro piezas con solapes | WAAPI con un reproductor | GSAP timeline | Se ajusta a menudo o se controla desde fuera |
| Personaje o icono con estados | SVG y CSS | Rive | Hay quien lo mantenga en su editor |
| Animación de After Effects existente | Lottie ligero | dotLottie | Muchos archivos o temas |
| Más de unos cientos de elementos | Canvas 2D | Pixi, WebGL | Miles o efectos por píxel |
| Objeto 3D | Imagen o vídeo si no se interactúa | Three.js, R3F en React | La interacción aporta |

## Cuándo una dependencia nueva está justificada

Responde a las cuatro en una línea cada una:

1. ¿Qué hace que no pueda hacer lo que ya hay, o qué código propio de riesgo evita?
2. ¿Cuánto pesa en la ruta que la usa y se puede cargar en diferido?
3. ¿Qué licencia tiene? GSAP es gratuito con todos sus plugins, pero su licencia es propia y no MIT; los archivos de Rive exportados con el plan gratuito muestran su pantalla de marca.
4. ¿Quién la mantiene después?

Si la única respuesta es «es más cómodo de escribir», no.

## Combinar

- **Dos librerías pueden convivir si no tocan el mismo elemento.** Motion para presencia y GSAP para una escena de scroll es razonable. Las dos animando el `transform` de la misma card, no.
- Una librería de scroll suave por página, y con motivo. Ver [scroll-and-transitions](scroll-and-transitions.md).
- Componentes copiados de catálogos (React Bits y similares): sirven si se adaptan a la identidad, se comprueba su limpieza y no traen tres dependencias para un efecto.

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| 60 kB para un fundido | Librería elegida por costumbre | CSS |
| 300 líneas de JS para una secuencia | Empeño en no usar librería | GSAP timeline |
| Todo es `'use client'` | La animación se puso en el layout | Envoltorio cliente pequeño que recibe `children` |
| La novedad CSS no hace nada en Firefox o Safari | Se usó sin comprobar soporte | `@supports` y un estado final correcto sin ella |

## Cómo comprobarlo

Quita la librería elegida mentalmente y describe qué perdería la persona que usa la web. Si no hay respuesta concreta, baja un escalón.
