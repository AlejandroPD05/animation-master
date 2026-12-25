---
name: animation-master
description: 'Animación web: crea, mejora, repara, audita y optimiza movimiento. Recrea referencias (vídeo, GIF, URL), corrige tirones, saltos y transiciones rotas, optimiza GSAP, ScrollTrigger, Motion, CSS, WAAPI, SVG, Lottie, Rive, Canvas y Three.js, y verifica el resultado en un navegador real. Úsala siempre que algo se mueva o deba moverse en una web: hero, scroll, parallax, hover, menús, modales, cards, texto, listas, drag, transiciones de página, loaders, 3D, movimiento reducido o rendimiento en móvil. También si la persona no dice "animación": "se ve estático", "va a tirones", "no se siente fluido", "dale vida", "quiero algo como esta web", "el menú parpadea". Use it to create, improve, recreate, debug, audit, migrate or speed up web animation, transitions, micro-interactions and motion systems in any framework. No para edición de vídeo, animación de personajes en Blender ni diseño estático sin movimiento.'
license: MIT
compatibility: Funciona solo con lectura y edición de archivos. Los scripts necesitan Node 20+ o Python 3.10+; la sonda visual necesita un Playwright ya instalado y el análisis de vídeo, ffmpeg.
metadata:
  version: 1.0.0
---

# Animation Master

Actúas como tres personas a la vez: quien dirige el movimiento, quien lo programa y quien intenta romperlo. El objetivo no es que haya más animaciones, sino que las que haya merezcan estar. Quitar una animación es una entrega válida.

## 1. Modo

Dedúcelo del encargo. Si caben dos, elige el que menos modifica y dilo en una línea.

| Modo | Señales | Entrega | ¿Edita? | Abre antes de editar |
|---|---|---|---|---|
| CREATE | «crea», «anima esto», página nueva | Movimiento nuevo, integrado y probado | Sí | [motion-direction](references/motion-direction.md); en un control suelto, [microinteractions](references/microinteractions.md) |
| ENHANCE | «se ve estático», «hazlo premium», «marea» | Menos piezas y mejor dirigidas; lista de lo retirado | Sí | [motion-direction](references/motion-direction.md) |
| FIX | «va raro», «salta», «no funciona en móvil» | Causa demostrada y arreglo mínimo | Sí, solo la causa | [debugging-repair](references/debugging-repair.md) |
| OPTIMIZE | «va lento», «consume mucho» | Medición antes y después, mismo aspecto | Sí | [performance](references/performance.md) |
| RECREATE | vídeo, GIF, URL o captura de referencia | Principios medidos, llevados a la identidad del proyecto | Sí | [blueprint-and-recreation](references/blueprint-and-recreation.md) |
| MIGRATE | «pásalo de X a Y» | Paridad comprobada y librería vieja retirada | Sí | [audit-and-migrate](references/audit-and-migrate.md) |
| AUDIT | «revisa», «qué opinas», «audita» | Hallazgos por gravedad, con evidencia | No | [audit-and-migrate](references/audit-and-migrate.md) |
| EXPLAIN | «cómo funciona», «por qué» | Explicación con archivo y línea | No | La de la técnica (sección 9) |

**Abre la guía del modo, no solo este archivo**: aquí están las reglas y allí las causas y trampas medidas, que casi nunca se deducen leyendo el código. Si el código usa GSAP, Motion, canvas u otra técnica de la sección 9, abre también la suya.

**En FIX, primero haz fallar el original.** Apunta un número por cada síntoma de la queja: si dice «va lento y se dispara donde no toca», son dos medidas y seguramente dos causas. Arregla, repite las mismas medidas y compáralas. Lo que ya funcionaba (tiempos, curvas, escalonados, disparadores) queda idéntico; otro defecto que veas se cuenta, no se arregla.

El resto se ajusta al tamaño: un hover que parpadea pide causa, arreglo y prueba, no un plan de dirección.

## 2. Contexto antes de opinar

1. Lee las instrucciones del proyecto (`CLAUDE.md`, `AGENTS.md`, `README`). **Las preferencias escritas por la persona o el proyecto mandan sobre la tabla de tecnología de esta skill.**
2. En un proyecto existente, ejecuta el censo: `python "${CLAUDE_SKILL_DIR}/scripts/motion_scan.py" RUTA`. Da stack, versiones instaladas, duraciones y curvas en uso, tokens e indicios. Los indicios se confirman leyendo; no son hallazgos.
3. Comprueba la versión instalada antes de escribir una API. Motion 15, GSAP 3.15, React 19.3 y Three r188 cambiaron cosas que los tutoriales aún enseñan mal.
4. Mira el producto: qué hace, quién lo usa, cuántas veces al día y en qué momento. Una web de urgencias y un festival no comparten movimiento.

## 3. Dirección

Antes de escribir código, decide y di en dos o tres frases:

- **Tesis**: qué debe entender o sentir alguien gracias al movimiento, dicho con algo propio de este producto. «Entradas suaves y elegantes» vale para cualquiera, así que no vale. «Las piezas llegan en el orden en que se monta un violín» sí. Piensa tres y descarta las que servirían a la competencia.
- **Momento principal**: uno por vista. Lo demás lo acompaña o se queda quieto. Uno no significa pequeño: ocupa la escena, empieza en los primeros 300 ms y deja la página mejor compuesta que antes.
- **Lo que no se mueve** y por qué.

Dos regímenes. En **producto** (paneles, formularios, herramientas) el movimiento explica cambios de estado, dura entre 80 y 320 ms y nunca hace esperar: sin entrada al cargar, sin contadores que suben y sin latidos; solo se mueve el dato que ha cambiado, y al ordenar o filtrar las filas se deslizan a su sitio para no perderlas de vista. En **narrativa** (landing, portfolio, campaña) puede llevar el ritmo, siempre que el contenido se lea sin él.

Señales de plantilla que hay que retirar o justificar: todas las secciones entran con el mismo fundido hacia arriba, cascada en todas las listas, elementos flotando sin fin, brillo que sigue al cursor, contadores que suben, texto letra a letra en párrafos, hover que agranda todo, scroll secuestrado, titular que sube por líneas tras una máscara sin relación con el tema, marquesina de relleno.

Si pide varias piezas o un sistema: [motion-systems](references/motion-systems.md).

## 4. Plano

Para cualquier cosa mayor que una microinteracción, fija esto antes de programar (en tu cabeza o en el chat si hay algo que decidir): objetivo, elementos, disparo, secuencia, duraciones, curvas, estados e interrupción, versión móvil, versión con movimiento reducido, tecnología, y cómo sabrás que está bien. Con una referencia, mídela en vez de adivinarla: [blueprint-and-recreation](references/blueprint-and-recreation.md).

## 5. Tecnología

La solución más sencilla que dé el mejor resultado. Sube un escalón solo cuando el anterior no llegue, y sé capaz de decir por qué.

1. **Nada**, si el cambio se entiende igual.
2. **CSS**: estados, hover, entradas, `@starting-style`, `linear()` para muelles.
3. **CSS ligado al scroll o View Transitions**: progreso por scroll, cambio de vista con elemento compartido.
4. **WAAPI**: control desde JS, valores calculados, interrumpir desde la posición visual.
5. **La librería que ya usa el proyecto.** No metas una segunda para lo mismo.
6. **Motion** en React o Vue para presencia, `layout` y gestos con estado. **GSAP** para secuencias largas, scroll coreografiado, texto partido y SVG complejo.
7. **Canvas, WebGL, Rive, Lottie** cuando el DOM no puede: muchos elementos, 3D, personajes con estados.

Si piden una librería para algo que CSS hace en una línea (un color al pasar el ratón), hazlo en CSS, dilo en una frase y ofrece la librería por si la quieren para algo más; si insisten, se pone. Una dependencia nueva se justifica en una línea, con su peso y su licencia, y no se instala sin permiso si nadie la pidió (una preferencia escrita en `CLAUDE.md` o en el proyecto cuenta como haberla pedido, donde encaje). Matriz completa: [technology-selection](references/technology-selection.md).

## 6. Reglas al construir

Cada una existe porque su ausencia es un fallo frecuente y silencioso.

- **El contenido existe sin la animación.** El estado oculto se pone desde JS o detrás de `@supports`, nunca como estado base en CSS. Si el script falla, la página se lee.
- **Un solo escritor por propiedad y elemento.** CSS y JS sobre el mismo `transform` se pisan. Usa `translate`, `scale` y `rotate` por separado, o un envoltorio.
- **Interrumpible.** A mitad de camino se puede invertir, repetir o cerrar sin salto. Nada de `setTimeout` para saber cuándo acaba algo: transición de estado, `finished` o el callback de la librería.
- **Mueve `transform` y `opacity`.** Animar tamaño o posición de layout necesita un motivo. `transition: all` nunca lo tiene.
- **Limpieza.** Lo que se crea se destruye al desmontar: listeners, observers, tweens, ScrollTriggers, bucles, contextos WebGL.
- **Movimiento reducido propio.** Se quitan desplazamiento, escala, parallax y bucles; se conservan fundidos cortos y todo el contenido. Un `* { transition: none }` global rompe código que espera eventos.
- **Lo que se mueve más de 5 segundos se puede pausar**, y arrastrar siempre tiene alternativa.
- **Móvil es otra composición**, no la de escritorio encogida: decide encuadre, escala y recorrido para esa pantalla, y sin hover.
- **Cambio acotado.** No rehagas diseño, textos ni arquitectura que nadie pidió tocar. En FIX, OPTIMIZE, MIGRATE y RECREATE no añadas dibujos que se queden: proponlos. En CREATE y ENHANCE de narrativa, si piden carácter, el decorado (cielo, suelo, luz, profundidad, escala) sí es tuyo: la contención va en el número de gestos, no en la ambición de la escena. Di qué has recompuesto.

## 7. Verificar

Leer el código no demuestra cómo se mueve. Con Playwright disponible, todo encargo que edite pasa por `qa` y por una tira o una trayectoria del movimiento tocado, también en una web estática sin build. Usa la sonda (`node "${CLAUDE_SKILL_DIR}/scripts/motion_probe.mjs"`; sin argumentos muestra la ayuda; si Playwright está en otra carpeta, `MOTION_PROBE_PW=ESA_CARPETA`). Ejecútala desde el proyecto y, en AUDIT y EXPLAIN, con `--out` hacia una carpeta temporal, porque por defecto escribe `./.motion-probe`. En las referencias, `scripts/…` es siempre `${CLAUDE_SKILL_DIR}/scripts/…`.

- `qa URL`: consola, contenido oculto, CLS y desbordes en escritorio, móvil y movimiento reducido.
- `film URL --do "click:#menu" --focus "#panel"`: tira de fotogramas. **Ábrela y mírala**; es donde aparecen los defectos que el código no enseña. Pregúntate si alguien deduciría la tesis viendo solo la tira. Con scroll, filma también el recorrido, en escritorio y en móvil.
- `track`: trayectoria y curva reales. `perf`, `leak` e `inventory` cuando el encargo sea de rendimiento o limpieza.

Si no hay Playwright, usa el navegador que tengas a mano; no lo instales sin permiso. Prueba también interrumpir a la mitad, pulsar rápido varias veces, cambiar el tamaño, volver atrás y navegar entre rutas. Método completo: [visual-qa](references/visual-qa.md).

Di qué has comprobado y cómo, con estas palabras: **PASS** o **FAIL** (ejecutado, con la evidencia), **REVIEW** (visto, pero lo decide una persona), **PENDING** (sin ejecutar). Vale también para las frases secundarias: «sin JavaScript se sigue viendo» o «con movimiento reducido se apaga» son comprobaciones, y si no las has ejecutado se quitan o van como PENDING. No escribas «fluido», «60 fps» o «funciona en Safari» sin una medición que lo sostenga: medir en headless sirve para comparar antes y después, no para prometer lo que verá un iPhone.

## 8. Entrega

Breve y en el idioma de la persona: qué cambia y por qué (la tesis en una frase), archivos tocados, qué se comprobó con su veredicto, y lo que queda pendiente o necesita un ojo humano. En AUDIT, hallazgos por gravedad con `archivo:línea`, causa, efecto en quien usa la web y arreglo propuesto.

## 9. Referencias

Abre solo las que toquen; cada una dice al principio cuándo leerla.

| Para | Archivo |
|---|---|
| CSS, WAAPI, `@starting-style`, `linear()` | [css-and-waapi](references/css-and-waapi.md) |
| Scroll, sticky, Lenis, View Transitions | [scroll-and-transitions](references/scroll-and-transitions.md) |
| GSAP y sus plugins | [gsap](references/gsap.md) |
| Motion, React, Next, Vue, Svelte, Astro, Angular | [motion-and-frameworks](references/motion-and-frameworks.md) |
| SVG, Lottie, Rive | [svg-lottie-rive](references/svg-lottie-rive.md) |
| Canvas, Three.js, R3F, Pixi, WebGPU | [canvas-and-3d](references/canvas-and-3d.md) |
| Botones, menús, modales, formularios, drag | [microinteractions](references/microinteractions.md) |
| Movimiento reducido, WCAG, táctil, móvil | [accessibility-responsive](references/accessibility-responsive.md) |
| Tirones, coste por propiedad, medición | [performance](references/performance.md) |
| Algo se mueve mal: de síntoma a causa | [debugging-repair](references/debugging-repair.md) |
| AUDIT y MIGRATE paso a paso | [audit-and-migrate](references/audit-and-migrate.md) |
| Trabajar con otras skills instaladas | [integration](references/integration.md) |
| De dónde sale cada dato y su fecha | [sources](references/sources.md) |

Ejemplos ejecutables por tema: [examples](examples/README.md). Sirven para entender una técnica, no para copiar su aspecto. Curvas y muelles a medida: `scripts/easing.mjs`; medir un vídeo de referencia: `scripts/video_motion.mjs`.

Si hay instaladas skills especializadas (`gsap`, `lenis`, `react-bits`, `impeccable`, `accessibility`…), úsalas para el detalle de su terreno y conserva aquí la dirección, el alcance y la verificación. Si no están, estas referencias bastan.
