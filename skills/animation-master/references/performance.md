# Rendimiento de la animación

Lee esto cuando algo vaya a tirones, cuando haya que justificar que una animación es fluida o cuando vayas a elegir entre dos técnicas por su coste.

Contenido: [Orden de diagnóstico](#orden-de-diagnóstico) · [Qué demuestra cada instrumento](#qué-demuestra-cada-instrumento) · [Presupuesto](#presupuesto-por-fotograma) · [Coste por propiedad](#coste-real-por-propiedad) · [Capas y will-change](#capas-y-will-change) · [Layout thrashing](#layout-thrashing) · [Medir antes y después](#medir-antes-y-después) · [INP](#inp-y-animaciones) · [Safari e iOS](#safari-e-ios) · [Trampas](#trampas) · [Cómo comprobarlo](#cómo-comprobarlo)

Regla que manda sobre el resto: no prometas 60 ni 120 FPS sin haberlos medido en ese dispositivo, con ese modo de energía y con el build de producción. Lo que sí puedes afirmar es lo que viste: «en Chromium 161 de escritorio con CPU ×4, el panel pasa de unos 28 layouts durante la apertura a 0».

## Orden de diagnóstico

Cambia una sola cosa por vuelta y repite la misma medición.

1. Reproduce la queja con la acción exacta, en el navegador y el tamaño donde ocurre. Un servidor de desarrollo infla los fotogramas largos (comunidad): mide el build de producción.
2. Descarta que sea un defecto lógico con aspecto de tirón: dos escritores sobre la misma propiedad, una `transition` de CSS sobre algo que mueve GSAP, dos bucles moviendo Lenis, un retardo heredado. Se ve en `track` como salto o como cola larga. Ver [debugging-repair.md](debugging-repair.md).
3. `inventory`: qué se anima de verdad y cuánto no hacía falta (bucles fuera de pantalla, `transition: all`).
4. `perf`: ¿hay `layouts` proporcionales al número de fotogramas? Animas geometría o hay lecturas forzadas. ¿Hay long animation frames con script? Es JavaScript. ¿Ni lo uno ni lo otro, pero se ve mal? Es pintura, raster, GPU o compositor, y `perf` no lo ve: pasa a una traza.
5. DevTools Performance: motivos de no composición, tiempo de paint y raster, memoria de capas.
6. Dispositivo real. Obligatorio para blur, canvas, WebGL y cualquier cosa en iOS.
7. Antes de optimizar, prueba a quitar: menos elementos a la vez, menos superficie, menos duración. Suele ser el arreglo más barato.

## Qué demuestra cada instrumento

| Instrumento | Demuestra | No demuestra |
|---|---|---|
| Intervalos de `requestAnimationFrame` | Que el hilo principal llega a tiempo | Fotogramas presentados. El compositor puede ir fluido con rAF parado, y al revés. El propio sondeo añade carga |
| Long Animation Frames (Chrome 123+) | Qué script bloqueó y cuánto layout forzó. `blockingDuration` habla de respuesta; `duration`, de fluidez | Tirones de 17 a 50 ms: solo informa por encima de 50 ms. Un registro limpio no equivale a fluido |
| `layout-shift` / CLS (solo Chromium) | Que algo empujó contenido sin interacción | Fluidez. Mover con `transform` no cuenta; con `top` o `left` sí, aunque tenga capa propia |
| `Performance.getMetrics` (lo usa `perf`) | Número y duración de layouts y recálculos de estilo | Paint, raster y GPU |
| Traza de DevTools | Paint, raster, composición y su motivo de fallo, en esa máquina | Lo que hará otra GPU |
| Grabación de pantalla | Coreografía, orden, saltos visibles | Fluidez: el screencast de Playwright va a 25 fps por defecto |
| WebKit de Playwright | Corrección aproximada | Fluidez de Safari: es WebKit `main` parcheado, y en Windows no usa Core Animation |
| Teléfono real | Lo que nota la persona | El resto de teléfonos: anota modelo, versión, Hz y modo de energía |

A diciembre de 2026, ni LoAF ni Layout Instability existen en Safari o Firefox. Event Timing (la base de INP) sí está en los tres motores: en Safari desde 26.2 y con `interactionId` en Firefox desde 144.

Ejemplo de lo que `perf` no ve (medido en Chromium 161, 200 cajas, CPU ×4, 2 s): animar `box-shadow` o `filter: blur()` da 0 o 1 layouts y ningún aviso, igual que `transform`. El coste está en pintar, y ahí hay que abrir una traza.

## Presupuesto por fotograma

- A 60 Hz hay 16,7 ms, de los que web.dev deja unos 10 ms para tu trabajo. A 120 Hz hay 8,3 ms y no existe cifra oficial: apunta a 3-4 ms de JavaScript (criterio propio).
- El avance se calcula con el tiempo, no con el número de fotogramas. Usa el argumento de rAF, limita el delta a 0,1-0,25 s al volver de una pestaña oculta y sustituye `lerp(a, b, 0.1)` por `1 - Math.exp(-k * dt)`.
- Informa con percentiles y cuenta de fotogramas perdidos, nunca con una media.

## Coste real por propiedad

«Puede ir al compositor» y «es barato de rasterizar» son dos preguntas distintas. La primera, según el código de cada motor a diciembre de 2026 (rama principal en Chromium y Firefox, 27.3 en WebKit):

| Propiedad | Chromium | Safari 27.3 | Firefox | Nota |
|---|---|---|---|---|
| `transform`, `translate`, `rotate`, `scale`, `opacity` | sí | sí | sí | La opción por defecto |
| `filter` | sí, salvo `blur` y `drop-shadow` | sí | no | En Firefox es hilo principal |
| `backdrop-filter` | sí, salvo filtros SVG | sí | no | Coste de GPU por píxel cubierto |
| `clip-path` | condicional: formas simples | no consta | no | En el laboratorio, el raster más alto de su grupo: 373 ms en 2 s |
| `background-color` | condicional | no consta | sí | Aceptable en superficies pequeñas |
| `offset-*` | no consta | sí, desde 27.3 | sí | |
| `width`, `height`, `top`, `left`, `margin`, `grid-template-rows` | no | no | no | Layout en cada fotograma |
| `box-shadow` | no | no | no | Paint: anima la opacidad de un pseudoelemento que ya tiene la sombra |
| Propiedades personalizadas | solo con CSS Paint | no consta | no | `@property` interpola, pero en el hilo principal |

Qué saca a una animación del compositor en Chromium sin avisar: `composite` distinto de `replace`, `iterationComposite`, un `!important` sobre la propiedad animada (también en Firefox) y las propiedades de transform independientes en SVG. En Safari estable, los muelles hechos con `linear()` van por el hilo principal, y antes de 27.3 también `offset`, `playbackRate` distinto de 1 y las animaciones compuestas.

**Blur.** El coste crece con el radio y con los píxeles cubiertos. No animes el radio: superpón una copia ya desenfocada y cruza su `opacity`. Safari 27 corrigió cargas muy lentas en iPhone por radios grandes; si das soporte a versiones previas, usa radios pequeños.

**Máscaras y trazos SVG.** Una `<mask>` con contenido animado, `stroke-dashoffset` y la interpolación de `d` repintan en cada fotograma (medido en Chromium 161: 60-82 ms de raster en 2 s con 60 trazos). Pocos, cortos y nunca a la vez que una tarea larga. En cambio, `transform` en un `<g>` sí se compone en Chromium; no lo generalices a Safari.

**Layout a propósito.** Un acordeón de 260 ms con `grid-template-rows` cuesta un layout por fotograma y puede ser correcto en una página pequeña. Mídelo ahí, no en una demo vacía: 200 cajas animando `width` gastaron entre 270 y 408 ms de layout en 2 s con CPU ×4.

## Capas y will-change

- Actívalo justo antes de animar y quítalo al terminar. Cada capa ocupa memoria, y MDN lo trata como último recurso. Fijo en CSS solo se justifica en un elemento que se mueve casi siempre, como la hoja de [spring-sheet.html](../examples/javascript/spring-sheet.html).
- `will-change: transform` crea ya el contexto de apilamiento y el bloque contenedor: los hijos `position: fixed` pasan a ser relativos a él.
- `will-change: opacity` puede formar una raíz de fondo, y el `backdrop-filter` de un hijo deja de ver lo que hay detrás. Lo mismo hace la `opacity` menor que 1 de un ancestro: el cristal pierde el blur durante el fundido. Funde el propio cristal, o mueve el padre con `transform`, que no forma raíz.

## Layout thrashing

Leer geometría después de escribir estilos obliga a recalcular en ese instante. Con 1500 elementos (medido en Chromium 161), alternar lectura y escritura produjo un fotograma de 643 ms, 618 de ellos de layout forzado. Agrupar dejó el máximo en 16,8 ms.

```js
const widths = items.map((el) => el.offsetWidth);              // primero todas las lecturas
items.forEach((el, i) => { el.style.width = `${widths[i] / 2}px`; });   // después todas las escrituras
```

Fuerzan layout, entre otras, `offset*`, `client*`, `scrollTop`, `getBoundingClientRect()` y `getComputedStyle()` al leer un valor. `commitStyles()` también vacía estilos. En `perf` aparece como «layout forzado N ms» dentro de `longAnimationFrames`.

## Medir antes y después

```bash
node scripts/motion_probe.mjs perf antes.html   --do "click:#open" --ms 900 --cpu 4
node scripts/motion_probe.mjs perf despues.html --do "click:#open" --ms 900 --cpu 4
```

Los conteos se repiten; los intervalos no. En tres pasadas de [before.html](../examples/repair/before.html), el p95 fue 116,7, 33,2 y 16,7 ms, mientras los layouts se mantuvieron entre 19 y 31. En [after.html](../examples/repair/after.html) hubo siempre 0 layouts. Por eso:

- Haz al menos tres pasadas por variante, compara medianas y apóyate en `layouts`, `layoutMs` y scripts largos antes que en el p95.
- `--cpu 4` ralentiza solo la CPU. Un shader o un blur caros siguen pareciendo baratos.
- El headless por defecto dibuja WebGL con SwiftShader, es decir, con la CPU. Sirve para comparar píxeles, no para hablar de FPS. Para usar la GPU real, lanza Playwright con `channel: 'chromium'` y confirma el renderer:

```js
const gl = document.createElement('canvas').getContext('webgl2');
const info = gl?.getExtension('WEBGL_debug_renderer_info');
info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);          // si dice SwiftShader, no cites FPS
```

En un teléfono sin herramientas, pega esto en la página y lanza la animación. Hereda el límite de rAF: mide el hilo principal.

```js
const sampleFrames = (ms = 3000) => new Promise((done) => {
  const d = []; let last; const end = performance.now() + ms;
  requestAnimationFrame(function f(t) {
    if (last !== undefined) d.push(t - last);
    last = t;
    if (performance.now() < end) return requestAnimationFrame(f);
    d.sort((a, b) => a - b);
    const q = (p) => +d[Math.min(d.length - 1, Math.floor(d.length * p))].toFixed(1);
    done({ frames: d.length, p50: q(0.5), p95: q(0.95), max: q(1), late: d.filter((x) => x > q(0.5) * 1.6).length });
  });
});
```

Para fugas, `leak` repite un ciclo completo y solo acusa lo que crece en dos tandas seguidas.

## INP y animaciones

- Umbrales: bueno hasta 200 ms, malo por encima de 500 ms, en el percentil 75. Hover y scroll no cuentan.
- INP no castiga que una transición dure; castiga que el primer fotograma de respuesta tarde. Pinta la señal y deja el trabajo pesado para después. Con 300 ms de cálculo en el `click`, el evento duró 304 ms al bloquear y 16 ms al ceder (medido en Chromium 161):

```js
const afterPaint = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
button.onclick = async () => { button.dataset.state = 'busy'; await afterPaint(); doHeavyWork(); };
```

- Ceder arregla la respuesta, no la fluidez: el bloqueo posterior sigue ahí. Divide el trabajo o llévalo a un worker.
- Durante una view transition de documento, la capa superpuesta se queda con los clics. Mantenla corta. Ver [scroll-and-transitions.md](scroll-and-transitions.md).

## Safari e iOS

- Por defecto Safari pinta cerca de 60 fps también en pantallas ProMotion; los 120 Hz son una opción que activa la persona. No los prometas en iOS.
- El modo de bajo consumo baja a 30 fps. También lo hacen una temperatura alta y los iframes de otro origen con los que nadie ha interactuado.
- En bajo consumo no hay autoplay ni para vídeo sin sonido: pon `poster` y captura el rechazo de `play()`.
- Las animaciones ligadas al scroll salen del hilo principal desde 26.4, y las de tiempo usan el mismo modelo desde 27.3.
- Escalar por encima de 1 amplía el raster original y emborrona el texto. Maqueta al tamaño final y anima de menos de 1 a 1.

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| Fluido en Chrome, a tirones en Firefox | Se anima `filter`, `backdrop-filter` o `clip-path` | `opacity` y `transform`, con capas ya filtradas |
| `perf` sale limpio y aun así se ve mal | El coste es paint, raster o GPU | Traza de DevTools y dispositivo real |
| Una animación de `transform` no se compone | `!important`, `composite: 'add'` o `linear()` en Safari | Quitar el bloqueo y mirar el motivo en DevTools |
| Tirón solo la primera vez | Decodificación de imagen, fuente tardía o compilación de shaders | Preparar antes de revelar; `compileAsync` en three |
| La página se vuelve pesada con el uso | Listeners, triggers o bucles que no se liberan | `leak` con el ciclo abrir y cerrar |
| CLS alto en una animación ligada al scroll | Mueve `top` o alturas; el scroll no cuenta como interacción | `transform`, o reservar el espacio |
| Un acordeón añade CLS | Dura más de los 500 ms que cubre `hadRecentInput` | Acortarlo |
| Gasta batería sin verse | rAF no se detiene con un canvas fuera de pantalla | `IntersectionObserver` que pare el bucle |

## Cómo comprobarlo

1. `inventory --do "<acción>"`: ninguna fila `LAYOUT` que no hayas decidido a conciencia. El asterisco de `compositor*` significa candidato, no confirmado.
2. `perf --cpu 4`, tres pasadas antes y tres después, con la misma acción y duración.
3. `leak --do "click:#open;wait:300;click:#close;wait:300" --repeat 10`: veredicto estable.
4. Si hay blur, máscaras, canvas o WebGL, traza con GPU real y prueba en un teléfono.
5. En el informe, separa lo medido de lo pendiente. «Pendiente en iPhone» es una respuesta válida; «va a 60 fps» sin dispositivo, no. Formato en [visual-qa.md](visual-qa.md).
