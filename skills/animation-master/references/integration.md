# Trabajar con otras skills

Lee esto cuando haya más skills instaladas que toquen el mismo encargo o cuando no sepas quién debe decidir qué.

Animation Master conserva cuatro cosas: el modo, la dirección, el alcance y la verificación. El detalle de cada terreno es de quien lo conoce mejor.

## Regla

1. Mira qué hay disponible en la lista de skills de la sesión. Los nombres de abajo son los habituales, no una garantía.
2. Carga una skill solo si aporta algo que el encargo necesita. Dos o tres bastan casi siempre.
3. Si no está, sigue con la referencia propia de la columna derecha. No pidas que la instalen ni finjas haberla usado.
4. Se invocan con el mecanismo normal del agente. No hay una forma especial de encadenarlas.

| Terreno | Skill, si existe | Sin ella |
|---|---|---|
| API de GSAP y plugins | `gsap` | [gsap](gsap.md) |
| Scroll suave | `lenis` | [scroll-and-transitions](scroll-and-transitions.md) |
| Componentes animados listos en React | `react-bits` | [motion-and-frameworks](motion-and-frameworks.md) |
| Movimiento de interfaz en general | `ui-animation`, y el `animate` de `impeccable` | Mismo terreno que esta skill: no las cargues además, salvo que la persona las nombre |
| Diseño visual, jerarquía, identidad | `frontend-design`, `impeccable`, `hallmark`, `ui-ux-pro-max` | [motion-direction](motion-direction.md) |
| Alternativas cuando algo no gusta | `alternativas-diseno` | Tres tesis de movimiento distintas |
| Figuras técnicas y 3D explicativo | `anatomy` | [canvas-and-3d](canvas-and-3d.md) |
| Efectos en pixel art | `pixelfx` | Canvas 2D sin suavizado |
| Accesibilidad general | `accessibility` | [accessibility-responsive](accessibility-responsive.md) |
| Rendimiento general y métricas web | `performance-profiling`, `web-core-vitals`, `react-performance` | [performance](performance.md) |
| Fugas de memoria difíciles | `memory-leaks` | `motion_probe.mjs leak` |
| Pruebas E2E permanentes | `playwright-expert` | [visual-qa](visual-qa.md) |
| Contenido de un vídeo hablado | `video-content` | `video_motion.mjs`, solo para el movimiento |
| Particularidades de un framework | `react-expert`, `nextjs-developer`, `vue-expert`, `astro-dev`, `angular-architect` | [motion-and-frameworks](motion-and-frameworks.md) |

## Si se contradicen

Por este orden: lo que ha pedido la persona ahora, sus instrucciones guardadas, las del proyecto, la documentación oficial de la versión instalada, la skill especializada y, al final, esta.

Contradicciones habituales:

- **«GSAP o Lenis siempre» frente a la solución más simple.** Es una preferencia legítima: respétala. Aun así, un hover no necesita GSAP ni un panel interno necesita Lenis; dilo en una línea si te apartas.
- **Lenis con GSAP.** Muchas guías piden `autoRaf: false`, `gsap.ticker` y `lagSmoothing(0)`; sus autores recomiendan ahora `autoRaf: true` y `lenis.on('scroll', ScrollTrigger.update)`. Valen las dos formas de mover el scroll, pero nunca juntas: avanzaría dos veces por fotograma. Si el proyecto ya tiene una, consérvala. En ambas, sin `lagSmoothing(0)`.
- **`refreshPriority`.** En ScrollTrigger, el número más alto se recalcula primero. Hay documentación para agentes que lo dice al revés.
- **`0.01ms` para todo con movimiento reducido.** Muy difundido, también en skills, y peor que una variante propia.

Una skill de diseño decide cómo se ve; esta, cómo cambia. Si el movimiento exige cambiar la composición, se propone y no se hace por libre.

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| Tres animaciones de entrada en la misma vista | Cada skill añadió la suya | Un momento principal, decidido aquí |
| Contexto lleno antes de empezar | Se cargó todo por si acaso | Carga según el modo |
| Instrucciones opuestas en el mismo archivo | Se mezclaron recetas | Aplica el orden de arriba y anótalo |

## Cómo comprobarlo

En la entrega se puede decir en una línea qué skill aportó qué. Si una no aportó nada, sobraba.
