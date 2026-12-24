# SVG, Lottie y Rive

Lee esto cuando vayas a dibujar, transformar o interpolar un SVG, o cuando tengas que decidir entre código, Lottie, Rive y vídeo.

Datos a diciembre de 2026. «Medido» significa Chromium 161 y Firefox 162 en un solo equipo con Windows 11; WebKit no se ha medido.

Índice: [Elegir formato](#elegir-formato) · [Dibujar trazos](#dibujar-trazos) · [Morph](#morph) · [Transformaciones](#transformaciones) · [SMIL](#smil) · [Coste por técnica](#coste-por-técnica) · [Lottie](#lottie) · [Rive](#rive) · [Trampas](#trampas) · [Cómo comprobarlo](#cómo-comprobarlo)

## Elegir formato

Criterio propio. Los pesos son la transferencia brotli medida de JS más WASM, sin contar el archivo de animación.

| Necesidad | Elección | Runtime |
|---|---|---|
| Icono, logo o trazo de unos 10 elementos que hereda color del CSS | SVG con CSS, WAAPI o GSAP | 0 kB si no hay librería |
| Debe moverse dentro de `<img>`, sin JS | SVG con SMIL, o vídeo | 0 kB |
| Material de After Effects, lineal, pocos archivos | `lottie-web` light | 40 kB |
| Muchos archivos Lottie, temas o render en worker | `@lottiefiles/dotlottie-web` | ~497 kB |
| Personaje o control con muchos estados que responden a datos o puntero | `@rive-app/webgl2` | ~1,08 MB |
| Lo mismo sin texto, layout, audio, scripting ni feathering | `@rive-app/canvas-lite` | ~410 kB |
| Escena larga, fotográfica o cargada de filtros, sin interacción | Vídeo | 0 kB |

Dos desempates. Si nadie del equipo mantiene el archivo en la herramienta de origen, descarta Lottie y Rive: un JSON opaco o un binario no se corrigen a mano. Si la pieza está en la primera pantalla, pinta antes un póster SVG o AVIF y carga el runtime después, para que el LCP no espere al WASM. La comparación con otras librerías está en [technology-selection.md](technology-selection.md).

## Dibujar trazos

`pathLength="1"` como atributo normaliza la longitud en `path`, `circle`, `rect`, `line` y `polyline`. La propiedad CSS `path-length` solo existe tras un flag en Chrome 149+, así que no la uses.

```html
<svg viewBox="0 0 300 60"><path class="draw" pathLength="1" d="M10 50 L290 50"/></svg>
<style>
.draw { fill: none; stroke: currentColor; stroke-width: 6; stroke-linecap: round; stroke-dasharray: 1; }
@media (prefers-reduced-motion: no-preference) {
  .draw { animation: draw 900ms cubic-bezier(.65,0,.35,1) 200ms both, ink 40ms linear 200ms both; }
}
@keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes ink { from { opacity: 0; } to { opacity: 1; } }
</style>
```

- **Punto del linecap.** Con `round` o `square`, un guion de longitud cero pinta un punto completo. Con offset exactamente 1 no aparece, pero con 0,9999 sale entero (medido). El defecto visible es ese punto que surge de golpe en el primer fotograma. Lo resuelve la animación `ink` de arriba o usar `butt` mientras se dibuja. Si el trazo imita un bolígrafo, el punto inicial puede ser correcto.
- **Overshoot.** Una curva `back`, `elastic` o un muelle lleva el offset por debajo de 0 y abre un hueco al principio: con -0,1 desaparece el primer 10 % del trazo (medido). Usa una curva sin rebote o limita el valor a 0. El rebote ponlo en la escala o en otro elemento.
- **Safari 26 o anterior.** Evita offset negativo con listas de guiones impares, `pathLength="0"` e interpolar `dasharray` de distinta longitud. Safari 27 corrigió los tres casos.

**`vector-effect: non-scaling-stroke` rompe la normalización.** El guion pasa a contarse en píxeles de pantalla mientras `pathLength` se calcula en unidades del `viewBox`. En un SVG ampliado al doble, `dasharray: 1; dashoffset: .5` pinta dos tramos en vez de uno (medido en ambos motores). Hay dos salidas:

- Si el trazo avanza en una dirección, revélalo con `clip-path` en el `<svg>` y no uses guion. Los márgenes negativos evitan recortar el grosor y los extremos:
  ```css
  @keyframes reveal { from { clip-path: inset(-10% 100% -10% -10%); } to { clip-path: inset(-10%); } }
  ```
- Si el trazo gira sobre sí mismo, quita `pathLength` y mide en píxeles. Repítelo al cambiar el tamaño. Solo vale para escala uniforme, no para `preserveAspectRatio="none"`:
  ```js
  const m = path.getScreenCTM();
  const length = path.getTotalLength() * Math.hypot(m.a, m.b);
  path.style.strokeDasharray = length;
  path.style.strokeDashoffset = length;   // anima hasta 0
  ```

Ejemplo completo con pausa, recorrido a mano y un marcador que sigue el mismo trazado: [route-profile.html](../examples/svg/route-profile.html).

## Morph

La interpolación del navegador exige el mismo número de comandos y del mismo tipo. `l` y `L` son compatibles porque se normalizan. `H` contra `L`, o `C` contra `L`, no interpola: salta a la forma final en el 50 % sin ningún error (medido). Exporta ambas formas solo con `C`. SVGO puede romper una pareja válida al convertir `L` en `H` o `V`: desactiva `convertPathData` en esos archivos.

| Técnica | Soporte | Úsala si |
|---|---|---|
| CSS `d: path()` | Chrome 52, Firefox 97. En Safari estable (27.3) no tiene efecto; activa en Technology Preview 259 | Es una mejora prescindible |
| SMIL `<animate attributeName="d">` | Todos los motores | Las formas son compatibles y no hay que orquestar |
| JS que escribe el atributo `d` (GSAP MorphSVG, flubber) | Todos | Las formas no son compatibles |
| `clip-path: shape()` | Chrome 135, Safari 18.4, Firefox 148 | Recortas HTML con curvas que se adaptan al tamaño |

No detectes la primera con `CSS.supports('d', ...)`: según los datos de compatibilidad de MDN, Safari la interpreta aunque no la aplique. flubber (0.4.2, sin mantenimiento) solo usa la primera forma exterior de un trazado compuesto y pierde los huecos, salvo que uses sus funciones de separar y combinar.

`shape()` sigue la misma regla de comandos y acepta porcentajes, así que sirve para telones curvos sin SVG:
```css
.panel { clip-path: shape(from 0% 0%, line to 100% 0%, line to 100% 100%, curve to 0% 100% with 50% 100%, close); transition: clip-path 400ms ease; }
.panel.lifted { clip-path: shape(from 0% 0%, line to 100% 0%, line to 100% 60%, curve to 0% 60% with 50% 110%, close); }
```

## Transformaciones

Los elementos SVG usan `transform-box: view-box` por defecto. Con `transform-origin: center` giran alrededor del centro del dibujo completo y parecen salir disparados. Escribe siempre la pareja `transform-box: fill-box; transform-origin: center`. `fill-box` funciona en Chrome 64, Firefox 55 y Safari 11. `stroke-box` y `content-box` piden Chrome 118 y Firefox 125.

## SMIL

No está obsoleto en los datos de compatibilidad, funciona en todos los motores y Safari sigue corrigiéndolo. Sirve para SVG cargado con `<img>` o como fondo. Es mala base para coordinar: no aparece en `document.getAnimations()`, Playwright no lo detiene con `animations: 'disabled'` y `page.clock` no lo controla.

- SVG en línea: `svg.pauseAnimations()` y `svg.setCurrentTime(segundos)`. Con movimiento reducido, pausa y sitúa el tiempo en el fotograma que mejor cuente la idea.
- SVG en `<img>`: SMIL ignora `prefers-reduced-motion`, pero el CSS interno del SVG sí la recibe. Incluye dos grupos y alterna con `@media (prefers-reduced-motion: reduce) { .moving { display: none } .still { display: inline } }` (medido en ambos motores).
- La emulación de Playwright con `reducedMotion` no llega a ese SVG interno: usa la preferencia del sistema o del navegador (medido). Para probarlo, arranca Chromium con `--force-prefers-reduced-motion` o `--force-prefers-no-reduced-motion`, y Firefox con la preferencia `ui.prefersReducedMotion`.

## Coste por técnica

Traza de 2 s con 60 trazos a 1200 × 700 en Chromium con GPU (medido).

| Se anima | Estilo y pintura en cada fotograma | Nota |
|---|---|---|
| `transform` en un `<div>` o en un `<g>` interno | No | Chromium compone los `<g>` desde la versión 89 |
| `clip-path: inset()` en un `<div>` | No en el hilo principal | El raster más caro: 373 ms |
| `filter: blur()` en un `<div>` | Commit sin pintura | Crece con el radio y con los píxeles cubiertos |
| `stroke-dashoffset` | Sí | 82 ms de raster |
| Morph de `d` | Sí | 82 ms de raster |
| `<mask>` con contenido animado | Sí | 61 ms de raster |

Las tres últimas comparten hilo con tu JS: que sean pocas, cortas y lejos de tareas largas. En vez de animar el radio de un blur, cambia la opacidad de una copia ya desenfocada. No extiendas la composición de los `<g>` a Safari sin probarla en un dispositivo. En Safari 27.3 el motion path con `offset` ya va acelerado, pero un muelle hecho con `linear()` corre en el hilo principal. Más en [performance.md](performance.md).

## Lottie

`lottie-web` (5.13.0, mayo de 2025, poca actividad) genera un SVG que el CSS puede alterar. La compilación completa evalúa expresiones con `eval`, así que falla con una CSP sin `unsafe-eval`; la `light` no lo usa. `dotlottie-web` (0.85.0) pinta en canvas con ThorVG en WASM y añade `.lottie`, temas, slots, máquinas de estado y worker. Para uno o dos iconos, `light` pesa unas diez veces menos.

```js
import lottie from 'lottie-web/build/player/lottie_light';

export function mountLottie(el, { animationData, stillFrame, loop = false }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const anim = lottie.loadAnimation({ container: el, renderer: 'svg', loop, autoplay: false, animationData });
  let visible = false, ready = false;
  const sync = () => {
    if (!ready) return;
    if (reduce.matches) anim.goToAndStop(stillFrame ?? anim.totalFrames - 1, true);
    else if (visible && !document.hidden) anim.play();
    else anim.pause();
  };
  const io = new IntersectionObserver((es) => { visible = es.at(-1).isIntersecting; sync(); });
  anim.addEventListener('DOMLoaded', () => { ready = true; io.observe(el); sync(); });
  reduce.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  return () => {
    io.disconnect();
    reduce.removeEventListener('change', sync);
    document.removeEventListener('visibilitychange', sync);
    anim.destroy();
  };
}
```

- **Accesibilidad.** La documentación consultada de ambos runtimes no la cubre. Pon `role="img"` y `aria-label` en el contenedor, o `aria-hidden="true"` si decora. Elige `stillFrame` a mano: suele servir el último fotograma, no el 0. Un bucle automático de más de 5 s necesita pausa visible (ver [accessibility-responsive.md](accessibility-responsive.md)).
- **No soportado en `lottie-web`.** Merge paths, desvanecido de máscaras y sus modos intersect, lighten, darken y difference. La expansión de máscara también falla en SVG. ThorVG declara cerca del 75 % de la API de expresiones; faltan, entre otras, `posterizeTime`, `smooth`, `marker.*` y `sampleImage`.
- **Encargo al diseñador.** Expresiones convertidas a keyframes, sin merge paths y revisión en el runtime de destino, no en la vista previa de After Effects.
- **`dotlottie-web` en producción.** Es solo ESM desde 0.84 y cambia en versiones menores: fija la versión exacta. Descarga el WASM de jsDelivr salvo que llames a `DotLottie.setWasmUrl()`; esa llamada también anula el respaldo, y una ruta mala acaba en `loadError`. Hay un binario SIMD y otro sin SIMD: usa `DotLottie.preload()`, no un `<link>` que puede traer el equivocado. `DotLottieWorker` necesita `worker-src blob:` o `setWorkerUrl()`. Al desmontar, `destroy()`.

## Rive

**Licencia antes que técnica.** El runtime es MIT, pero los archivos exportados con el plan gratuito muestran una pantalla de Rive. Quitarla exige un plan de pago (desde 9 $ en su página de precios, a diciembre de 2026). Acláralo antes de comprometerlo con un cliente.

```js
import { Rive, Layout, Fit, RuntimeLoader } from '@rive-app/webgl2';   // 2.61.0
RuntimeLoader.setWasmUrl('/vendor/rive.wasm');                          // copia de la misma versión

export function mountRive(canvas, { src, stateMachine }) {
  let loaded = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => { const f = r.viewModelInstance?.boolean('reducedMotion'); if (f) f.value = reduce.matches; };   // propiedad creada en el editor
  const r = new Rive({
    canvas, src, stateMachine, autoplay: true, autoBind: true, enableSettling: true,
    layout: new Layout({ fit: Fit.Contain }),
    onLoad: () => {
      loaded = true;
      r.resizeDrawingSurfaceToCanvas();
      calm(); reduce.addEventListener('change', calm);
    },
    onLoadError: () => canvas.dispatchEvent(new CustomEvent('rive-fallback')),   // deja el póster
  });
  const ro = new ResizeObserver(() => { if (loaded) r.resizeDrawingSurfaceToCanvas(); });
  ro.observe(canvas);
  return () => { ro.disconnect(); reduce.removeEventListener('change', calm); r.cleanup(); r.deleteRiveRenderer(); };
}
```

- **Data binding.** Sustituye a los inputs. Desde 2.41 están obsoletos `stateMachines` en plural, `animations`, `onStateChange`, `onLoop`, los Rive Events y `stateMachineInputs()`. Sin `stateMachine`, la v2 reproduce la primera animación lineal.
- **Reposo.** `enableSettling` viene apagado en v2: sin él, la instancia pide fotogramas aunque nada se mueva.
- **Paquete.** `webgl2` es el recomendado. `canvas` no consume contexto WebGL, pero no tiene máscaras de capa ni caché de bitmap. `canvas-lite` omite en silencio lo que no soporta. `@rive-app/webgl` está obsoleto. Con varias instancias en `webgl2`, `useOffscreenRenderer: true` comparte un contexto; es incompatible con `enableInkbleed`.
- **Accesibilidad.** `semanticsMode: SemanticMode.Enabled` crea una capa ARIA experimental, solo con la semántica definida en el editor. El movimiento reducido no es automático.

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| Aparece un punto de golpe al empezar el trazo | `linecap` redondo con un guion casi nulo | Fundido de 40 ms o `butt` durante el dibujo |
| El trazo se pinta a tramos o termina antes | `non-scaling-stroke` junto a `pathLength` | `clip-path`, o medir en píxeles sin `pathLength` |
| Falta el inicio del trazo a mitad de animación | Curva con rebote y offset negativo | Curva sin overshoot |
| El morph salta en el 50 % | Comandos distintos, a veces por culpa de SVGO | Todo a `C` y `convertPathData` desactivado |
| El morph funciona en Chrome y no en Safari | CSS `d` | SMIL o atributo `d` desde JS |
| La pieza gira alrededor de otro punto | `transform-box: view-box` | `fill-box` con `transform-origin: center` |
| Lottie se ve en After Effects y no en la web | Función no soportada o expresión bloqueada por la CSP | Convertir a keyframes; compilación `light` |
| Partes de un `.riv` no aparecen, sin error | `canvas-lite` | Paquete `canvas` o `webgl2` |
| Rive gasta batería en reposo | `enableSettling` apagado | Activarlo |

## Cómo comprobarlo

```bash
node scripts/motion_probe.mjs film <url> --load --ms 1200 --frames 12 --focus "svg.logo"
node scripts/motion_probe.mjs inventory <url> --load     # pintura por propiedad
node scripts/motion_probe.mjs leak <url> --do "click:#open; wait:400; click:#close; wait:400" --repeat 10
```

- En la tira, mira el primer fotograma con tinta (punto), el inicio del trazo (hueco) y el tramo central del morph (salto). Repite con dos anchos de ventana si hay `non-scaling-stroke`.
- `inventory` se apoya en las animaciones del navegador: no ve SMIL ni lo que ocurre dentro de Lottie o Rive. Usa `film`. Tras desmontar un Lottie, `lottie.getRegisteredAnimations().length` debe volver al valor inicial.
- Comprueba el movimiento reducido con `--reduced` en la página, y con el flag del navegador si el SVG va en `<img>`.
- Prueba Safari aparte: ninguna medida de este archivo lo cubre. El método visual completo está en [visual-qa.md](visual-qa.md).
