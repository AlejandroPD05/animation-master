# Ejemplos

Cada archivo resuelve un problema concreto y explica por qué eligió su técnica. Son material de consulta: copia la idea, no el aspecto. Si el resultado de un encargo se parece a uno de estos ejemplos, algo ha ido mal.

Los HTML se abren tal cual. Los de `gsap/` y `threejs/` descargan su librería de jsDelivr con versión fijada, así que necesitan red. `react/` es un proyecto Vite: `npm install` y `npm run dev`.

| Tema | Archivo | Técnica y motivo |
|---|---|---|
| Hero | `css/hero-tide.html` | CSS puro: una secuencia lineal de tres tiempos no necesita librería |
| Texto por líneas | `css/hero-tide.html`, `gsap/pinned-exhibition.html` | Máscara CSS con líneas conocidas; SplitText cuando dependen del ancho |
| Navegación con indicador | `microinteractions/tool-library.html` | WAAPI desde la posición visual actual |
| Botones y estados asíncronos | `microinteractions/tool-library.html` | El estado sigue a la respuesta, no a un temporizador |
| Cards | `microinteractions/tool-library.html` | Cada herramienta se mueve como se usa |
| Modales y menús | `microinteractions/tool-library.html` | `dialog` y `popover` con `@starting-style` |
| Scroll storytelling y parallax | `css/scroll-violin.html` | `animation-timeline` con alternativa legible |
| Recorrido horizontal | `gsap/pinned-exhibition.html` | `sticky` para fijar, GSAP para el recorrido |
| Trazado SVG | `svg/route-profile.html` | Un reproductor WAAPI que se pausa y se arrastra |
| Listas con cascada y salida | `react/src/Pass.tsx` | Motion: presencia y reordenación con estado de React |
| Transición entre vistas | `transitions/shared-element.html` | View Transitions con elemento compartido |
| Arrastre y muelles | `javascript/spring-sheet.html` | Muelle propio que hereda la velocidad del dedo |
| Marquesina | `javascript/marquee.html` | Pausa visible, bucle sin salto |
| Fondo interactivo y partículas | `canvas/pollen-field.html` | Canvas 2D con paso fijo y parada fuera de pantalla |
| Escena 3D | `threejs/lathe-vase.html` | Render bajo demanda y liberación de memoria |
| React con GSAP | `react/src/ServiceTape.tsx` | `useGSAP`, `contextSafe`, relanzar sin acumular |
| Movimiento reducido | Todos | Variante propia en cada uno, no un apagado global |
| Reparación | `repair/before.html`, `repair/after.html`, `repair/diagnosis.md` | Seis defectos reproducidos, medidos y corregidos |

## Qué se ha comprobado

Comprobado en Chromium 161 sobre Windows 11, diciembre de 2026, con `scripts/motion_probe.mjs`: consola limpia, contenido visible tras recorrer la página, sin desbordamiento horizontal ni CLS por encima de 0,1, en 1440 × 900, 390 × 844 y con movimiento reducido. De cada uno se revisaron a ojo las tiras de fotogramas de su animación principal.

También en Firefox 162: `scroll-violin`, `tool-library`, `shared-element` y `pinned-exhibition`, con las mismas comprobaciones automáticas.

Pendiente: Safari, teléfonos reales y tecnologías de asistencia. Nada de lo que hay aquí lo demuestra.
