# CSS y Web Animations API

Lee esto cuando vayas a animar con la plataforma, sin librería, o cuando una transición, un `@starting-style` o un `element.animate()` no se comporte como esperabas.

Soporte comprobado el 24 de diciembre de 2026 (estables: Chrome 159, Safari 27.3, Firefox 162). «Medido» significa Chromium 161 y Firefox 162 sobre Windows. Safari no se ha ejecutado: lo que se dice de él sale de sus notas y de su código.

Índice: [Elegir](#elegir-mecanismo) · [Soporte](#soporte-que-cambia-decisiones) · [Interrupción](#interrupción) · [Entrada y salida](#entrada-y-salida) · [Tamaño](#tamaño-automático) · [Propiedades](#propiedades-que-no-se-pisan) · [Muelles](#linear-y-muelles) · [WAAPI](#waapi) · [Animation triggers](#animation-trigger-solo-chromium) · [Compositor](#qué-llega-al-compositor) · [Trampas](#trampas) · [Comprobarlo](#cómo-comprobarlo)

## Elegir mecanismo
| Situación | Mecanismo | Motivo |
|---|---|---|
| Dos estados que la persona puede invertir a mitad | `transition` | Parte del valor visible |
| Secuencia fija que nadie interrumpe | `@keyframes` | Varios tiempos en un sitio; ver [hero-tide](../examples/css/hero-tide.html) |
| El destino se calcula en ejecución, hay que esperar, pausar o arrastrar | WAAPI | Control y promesas; ver [route-profile](../examples/svg/route-profile.html) |
| El gesto suelta con velocidad | Muelle en JS | Ni CSS ni `linear()` heredan velocidad; ver [spring-sheet](../examples/javascript/spring-sheet.html) |
| El progreso es el scroll | `animation-timeline` | Ver [scroll-and-transitions.md](scroll-and-transitions.md) |

Entre plataforma y librería: [technology-selection.md](technology-selection.md).

## Soporte que cambia decisiones
| Función | Chrome | Safari | Firefox | Uso a diciembre de 2026 |
|---|---|---|---|---|
| `@starting-style` | 117 | 17.5 | 129 | Sin reservas |
| Transición de `display` | 117 | 18; retirada para popover y dialog en 27 | no | Solo como mejora |
| `@property`; `linear()`; `translate`, `rotate`, `scale` | 85; 113; 104 | 16.4; 17.2; 14.1 | 128; 112; 72 | Sin reservas |
| `interpolate-size` (`calc-size()`, ni en preview) | 129 | preview | no | Mejora; usa la rejilla |
| `sibling-index()` | 138 | 26.2 | 154 | Reciente: añade retardo de reserva |
| `animation-trigger` | 146 | no | no | Mejora |
| `commitStyles()` sin `fill` | 144 | 26.2 | 142 | No se puede detectar: añade `fill` |
| CSS `d: path()` | 52 | no | 97 | No; usa `clip-path: shape()` o [svg-lottie-rive.md](svg-lottie-rive.md) |

`sibling-index()` empieza en 1: resta 1 o el primer elemento también espera.

## Interrupción
Invertido a los 100 ms de un recorrido de 400, el elemento con `transition` siguió desde donde estaba y la vuelta duró solo lo recorrido (unos 110-130 ms). Con un `@keyframes` de ida y otro de vuelta saltó de 58 a 192 px. Medido.

- Un estado que se conmuta va con `transition`. Dos `@keyframes` opuestos saltan siempre que se invierten a mitad.
- La duración de la transición se lee de la regla de destino. Eso da entrada y salida asimétricas sin JS: salida en la regla base, entrada en la regla del estado abierto.
- Una transición con `linear()` de muelle también se invierte desde la posición visible, pero arranca sin inercia. Para conservar la velocidad hace falta un muelle en JS.

## Entrada y salida
```css
.toast { transition: opacity 200ms ease-out, translate 200ms ease-out, display 200ms; transition-behavior: allow-discrete; }
.toast[hidden] { display: none; opacity: 0; translate: 0 8px; }
@starting-style { .toast { opacity: 0; translate: 0 8px; } }   /* DESPUÉS de la regla visible: no suma especificidad */
```

`transition-behavior` va en su propia declaración: metido en el shorthand, un navegador antiguo descarta la línea entera.

- Chromium: funciona, y con `overlay` (solo existe ahí) también en la top layer.
- Firefox 162: entiende la sintaxis pero no anima `display`. La entrada sí; la salida desaparece de golpe. `CSS.supports('transition-behavior', 'allow-discrete')` devuelve `true`: es un falso positivo.
- Safari 27: retiró a propósito la transición de `display` en popover y `<dialog>`. En otros elementos sigue.

Si necesitas saberlo en ejecución, pruébalo de verdad (medido: `true` en Chromium, `false` en Firefox):

```js
function canTransitionDisplay() {
  const p = document.createElement('div');
  p.style.cssText = 'position:fixed;display:block;transition:display 1s allow-discrete';
  document.body.append(p);
  getComputedStyle(p).display; p.style.display = 'none';      // la lectura fija el estado de partida
  const ok = getComputedStyle(p).display !== 'none';
  p.remove(); return ok;                                      // no dice nada de popover y dialog en Safari 27
}
```

Criterio propio: la salida de popover y dialog en CSS es una mejora que se verá en Chromium, y así está en [tool-library](../examples/microinteractions/tool-library.html). Si la salida importa en todos, anima primero y cierra después:

```js
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let leaving;
function openModal(dialog) { leaving?.cancel(); if (!dialog.open) dialog.showModal(); }
async function closeModal(dialog) {
  if (leaving) return;
  const to = reduce.matches ? { opacity: 0 } : { opacity: 0, translate: '0 14px' };
  const run = leaving = dialog.animate(to, { duration: 150, easing: 'ease-in', fill: 'forwards' });
  try { await run.finished; dialog.close(); } catch { /* reabierto a mitad: sigue abierto */ }
  finally { run.cancel(); if (leaving === run) leaving = undefined; }
}
modal.addEventListener('cancel', (e) => { e.preventDefault(); closeModal(modal); });
```

Reabrir a mitad deja el modal abierto y opaco. Un segundo Escape durante la salida cierra el `dialog` al instante aunque hagas `preventDefault()` en el primero: el estado final es correcto, solo se corta la animación. Medido en ambos.

## Tamaño automático
La opción para todos es la rejilla `0fr` a `1fr`:

```css
.fold { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 260ms cubic-bezier(0.22, 1, 0.36, 1); }
.fold > .inner { min-height: 0; overflow: hidden; visibility: hidden; transition: visibility 260ms; }
.fold.open { grid-template-rows: 1fr; }
.fold.open > .inner { visibility: visible; }
```

- `min-height: 0` y `overflow` van en el hijo. El `padding` va un nivel más adentro: en `.inner` impide llegar a cero.
- `visibility` saca del tabulador los enlaces plegados.
- `interpolate-size: allow-keywords` se hereda, así que va en `:root`. Uno de los extremos debe ser longitud o porcentaje: de `auto` a `min-content` no interpola. Donde no existe, la altura cambia de golpe y el contenido se lee igual.
- Las dos formas hacen layout en cada fotograma. Valen para un panel, no para veinte filas a la vez.
- Un acordeón que dura más de 500 ms puede sumar CLS: pasado ese tiempo el desplazamiento ya no cuenta como respuesta al clic.

## Propiedades que no se pisan
- Reparte escritores: hover en `translate`, confirmación en `scale`, giro en `rotate`. Una animación de `scale` y un hover con `translate` convivieron sin tocarse (medido). Con un solo `transform`, el último escritor borra a los demás; caso real en [diagnosis.md](../examples/repair/diagnosis.md), fallo 4.
- `animation-composition: add` también suma, pero en Chromium saca la animación del compositor. Prefiere las propiedades individuales.
- `@property --angle { syntax: '<angle>'; inherits: false; initial-value: 0deg; }` hace interpolable la variable. Sin registrar, dentro de `@keyframes` la variable cambia de golpe al 50 %; en una `transition` cambia al empezar. Medido.
- Animar una variable registrada es trabajo de hilo principal. Úsala para un degradado o un ángulo pequeño, no para mover capas.
- En `@keyframes`, `!important` se ignora. Y una regla normal con `!important` gana a la animación, que parece no ejecutarse.

## linear() y muelles
```bash
node ../scripts/easing.mjs spring --duration 0.5 --bounce 0.2   # imprime --spring-duration y --spring-ease
```

- Usa la duración que imprime, no la perceptual: ese muelle de 0,5 s tarda 642 ms en asentarse. Recortarla deja un salto al final.
- Con rebote, solo en transforms. En `opacity` la curva supera 1 y parpadea: dale a la opacidad una duración corta y una curva normal.
- Para sacar la curva de una referencia grabada, `easing.mjs fit`; ver [blueprint-and-recreation.md](blueprint-and-recreation.md).

## WAAPI
Patrón base, interrumpible y sin residuo:

```js
const live = new WeakMap();
function moveTo(el, to, options) {
  const from = getComputedStyle(el).translate;       // posición visual, no la teórica; léela antes de cancelar
  live.get(el)?.cancel();
  el.style.translate = to;                           // el estado final vive en el estilo
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve(true);
  const run = el.animate({ translate: [from, to] }, options);
  live.set(el, run);
  return run.finished.then(() => true, () => false); // false: otra orden la sustituyó
}
```

- El elemento no debe tener además `transition` sobre esa propiedad: escribir el estilo lanzaría una segunda animación.
- **Estado final.** `fill: 'forwards'` queda por encima del estilo: tras él, `el.style.opacity = '1'` no hizo nada (medido). Orden de preferencia (criterio propio): destino en el estilo; si no se conoce, `fill: 'forwards'`, `await finished`, `commitStyles()`, `cancel()`; `persist()` solo si necesitas la animación viva.
- **`commitStyles()`** escribe valores calculados: congela `em`, variables y porcentajes. Lanza error en pseudoelementos y si el elemento no se renderiza.
- **`finished`** rechaza con `AbortError` al cancelar. Ignorar la promesa es silencioso, pero un `await` o un `.then` derivado sí rechaza. Tras `cancel()` o al reproducir de nuevo hay una promesa nueva: no la guardes.
- **Velocidad:** `updatePlaybackRate(2)` cambia sin salto; asignar `playbackRate` puede saltar.
- **Limpieza:** no dependas solo de `animationend` o `transitionend`. Si reduced motion quita la animación, no llegan nunca. Combina `getAnimations()`, `Promise.allSettled` sobre `finished` y un tope de tiempo.
- **Barra de progreso:** `animation.overallProgress`; `getComputedTiming().progress` es `null` fuera de efecto y se reinicia en cada vuelta.
- Si una animación de un solo keyframe falla en iOS, escribe los dos extremos: Safari 26.5 corrigió una regresión con las transformaciones individuales.

## animation-trigger, solo Chromium
El scroll la lanza y después corre por tiempo. Chrome 146+; en WebKit hay código, pero no está en 27.3.

```css
@supports (animation-trigger: --t play) {
  @media (prefers-reduced-motion: no-preference) {
    .card { animation: rise 300ms cubic-bezier(0.22, 1, 0.36, 1) both;
      timeline-trigger: --see view() entry 40% exit 0% / cover;   /* se activa / sigue activa mientras */
      animation-trigger: --see play-forwards play-backwards; trigger-scope: --see; }
    @keyframes rise { from { opacity: 0; translate: 0 24px; } }
  }
}
```

- El segundo rango debe contener al primero: da histéresis y evita que parpadee en el borde.
- Sin `trigger-scope`, todos los elementos de la regla comparten un único disparador.
- Desde Chrome 151, `play` y sus variantes no rebobinan al terminar. Para repetir desde el principio, `replay`.
- Sin soporte, esta regla no se aplica y la tarjeta se ve. Mientras no exista en más motores, el reveal general se hace con `view()` o IntersectionObserver.

## Qué llega al compositor
Leído en el código de cada motor (`main`, diciembre de 2026; Chromium y Firefox pueden ir por delante de la versión estable).

| Propiedad | Chromium | Safari 27.3 | Firefox |
|---|---|---|---|
| `transform`, `translate`, `rotate`, `scale`, `opacity` | sí | sí | sí |
| `filter` | sí, salvo `blur` y `drop-shadow` | sí | no |
| `backdrop-filter` | sí, salvo filtros SVG | sí | no |
| `background-color` | condicional | no consta | sí |
| `clip-path` | condicional: formas simples | no consta | no |
| `offset-*` | no consta | desde 27.3 | sí |
| Variables CSS | solo con Paint worklet | no consta | no |
| `width`, `height`, `top`, `box-shadow` | no | no | no |

- Regla segura: transform y opacidad. Para desenfocar, funde dos capas ya desenfocadas con `opacity`.
- Chromium también renuncia con `composite` distinto de `replace` o con `!important` en la propiedad. Safari anterior a 27.3, con `playbackRate` distinto de 1.
- `will-change: transform` crea contexto de apilamiento y bloque contenedor desde ese momento: descoloca los `position: fixed` interiores. Ponlo justo antes y quítalo después. Más en [performance.md](performance.md).

## Trampas
| Síntoma | Causa | Arreglo |
|---|---|---|
| La entrada no anima, sin error | `@starting-style` escrito antes de la regla visible | Ponlo después o anidado en ella |
| La salida se ve en Chrome y no en Firefox, o dejó de verse en Safari 27 | Transición de `display` | Anima y cierra después, o acéptalo como mejora |
| El elemento salta al invertir rápido | Dos `@keyframes` opuestos | `transition`, o WAAPI desde la posición visible |
| Cambias el estilo y no pasa nada | `fill: 'forwards'` vivo | Destino en el estilo o `commitStyles()` y `cancel()` |
| `Uncaught (in promise) AbortError` | `await finished` de algo cancelado | `try/catch` o `.then(ok, ko)` |
| La animación CSS no avanza y su `finished` no llega | Está en un subárbol de `content-visibility` omitido. WAAPI sí terminó (medido) | Observa la visibilidad o usa un tope de tiempo |
| Blur fluido en Safari y a tirones en Chrome y Firefox | `filter: blur()` animado en el hilo principal | Dos capas y `opacity` |
| Texto borroso al crecer en Safari | Escala el raster original | Maqueta al tamaño final y anima desde `scale` menor que 1 hasta 1 |

## Cómo comprobarlo
```bash
node ../scripts/motion_probe.mjs inventory page.html --do "click:#open"      # propiedades vivas y cuáles hacen layout
node ../scripts/motion_probe.mjs track page.html --do "click:#t;wait:120;click:#t" --sel "#panel" --ms 900   # jumps debe salir vacío
node ../scripts/motion_probe.mjs film page.html --do "click:#open;wait:400;key:Escape" --focus "dialog"
node ../scripts/motion_probe.mjs film page.html --browser firefox --do "click:#close" --focus "#panel"       # aquí se ve si la salida existe
```

En `track`, el salto de dos `@keyframes` opuestos aparece como «x salta 92 en 17 ms»; con `moveTo` no aparece ninguno. El «compositor*» de `inventory` significa candidato: confírmalo en Chrome con las razones de no composición del panel Performance, y en Firefox con el panel Animations. `qa` cuenta como contenido oculto un panel `0fr` cerrado y una tarjeta con `play-backwards` ya pasada: ahí es lo esperado.
