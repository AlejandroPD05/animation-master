# Scroll y transiciones entre vistas

Lee esto cuando el movimiento dependa del scroll (reveals, progreso, escenas fijas, smooth scroll) o cuando una vista deba transformarse en otra con View Transitions.

Soporte comprobado el 24 de diciembre de 2026 (estables: Chrome 159, Safari 27.3, Firefox 162). «Medido» significa Chromium 161 y Firefox 162 sobre Windows. Safari y teléfonos reales no se han probado.

Índice: [Elegir](#elegir) · [Scroll nativo](#animation-timeline) · [IntersectionObserver](#reveals-con-intersectionobserver) · [Sticky o pin](#sticky-frente-a-pin) · [Lenis](#lenis-y-smooth-scroll) · [View Transitions](#view-transitions-en-el-mismo-documento) · [Entre documentos](#entre-documentos) · [Trampas](#trampas) · [Comprobarlo](#cómo-comprobarlo)

## Elegir
| Necesidad | Técnica |
|---|---|
| El progreso ES el scroll y basta CSS | `animation-timeline`; ver [scroll-violin](../examples/css/scroll-violin.html) |
| Aparecer una vez al llegar | IntersectionObserver y una clase, o `view()` con rango corto |
| Inercia en el scrub, recorrido horizontal, animaciones dentro del recorrido | ScrollTrigger; ver [pinned-exhibition](../examples/gsap/pinned-exhibition.html) y [gsap.md](gsap.md) |
| Fijar una escena | `position: sticky`, conduzca quien conduzca |
| Una vista se convierte en otra | View Transitions; ver [shared-element](../examples/transitions/shared-element.html) |
| Un control que se pulsa muchas veces seguidas | No View Transitions: `transition` o FLIP, que sí se interrumpen |

Criterio propio: si el contenido no es una secuencia, no hay scrub. Atar un texto al dedo sin motivo lo hace más lento de leer.

## animation-timeline
Baseline desde el 27 de octubre de 2026 (Chrome 115, Safari 26, Firefox 159). «Firefox necesita un flag» ya no es cierto. `scroll-timeline-polyfill` está desaconsejado por Google: usa una alternativa legible.

```css
@supports ((animation-timeline: view()) and (animation-range: entry)) {
  @media (prefers-reduced-motion: no-preference) {
    .reveal { animation: rise linear both; animation-timeline: view(); animation-range: entry 0% entry min(100%, 240px); }
    @keyframes rise { from { opacity: 0; translate: 0 24px; } }
  }
}
```

- **Orden.** El shorthand `animation` reinicia timeline y rango: escríbelo antes. Al revés, la animación vuelve a `DocumentTimeline` y se ejecuta una vez al cargar, sin error (medido).
- **Fallback.** El estado oculto vive solo dentro de `@supports` y de `no-preference`. Fuera de ahí el contenido se ve.
- **Rango en píxeles o en porcentaje.** `entry` al 100 % en un elemento más alto que la pantalla exige recorrer una pantalla entera. Con 240 px visibles de un bloque de 2200, `entry` iba por opacidad 0,33 y `entry 0% entry 240px` ya estaba en 1 (medido).
- **Final de página.** Un rango que acaba en `cover 40%` puede no completarse en el último elemento: el pie se quedó en opacidad 0,53 (medido). Para lo último usa `entry` y no pidas más píxeles que su propia altura: `min(100%, 240px)`.
- **Escena fija:** `view-timeline` en la sección alta y `animation-range: contain` en la pieza. Va de 0 a 1 justo mientras el `sticky` está pegado (medido).
- **`timeline-scope`** hace falta solo si quien se anima no desciende de quien declara la timeline. Va en un ancestro común.
- **Rangos dentro de `@keyframes`** (`entry 0% {}`): Firefox estable no los admite. Usa dos animaciones con `animation-range: entry, exit`.
- **Geometría.** La timeline ignora los transforms: mover al padre con `transform` no desplaza el rango. No animes nada que cambie la altura del propio scroller.
- **Contenedor secuestrado.** `overflow: hidden`, también solo en un eje, crea un contenedor de scroll y `view()` se mide contra él. No falla: se queda clavada en un progreso constante, 50 % en la prueba. `overflow: clip` no lo hace.
- **Listas largas en Safari anterior a 27.3:** muchos elementos con el mismo `scroll-timeline` bloquean el hilo principal. Usa `view()` anónima.
- **Fuera del hilo principal** solo con propiedades de compositor (ver [css-and-waapi.md](css-and-waapi.md#qué-llega-al-compositor)); Safari, desde 26.4.
- Lanzar por scroll y dejar correr por tiempo es otra función, `animation-trigger`, solo Chromium: ver [css-and-waapi.md](css-and-waapi.md#animation-trigger-solo-chromium).

## Reveals con IntersectionObserver
```js
const items = [...document.querySelectorAll('[data-reveal]')].filter((el) => el.getBoundingClientRect().top > innerHeight);
const show = (el) => { el.classList.remove('waiting'); io.unobserve(el); };
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) show(e.target);
}, { rootMargin: '0px 0px -12% 0px' });              // umbral 0: vale para cualquier altura
for (const el of items) { el.classList.add('waiting'); io.observe(el); }
const end = document.body.appendChild(Object.assign(document.createElement('div'), { style: 'height:1px' }));
new IntersectionObserver(([e]) => { if (e.isIntersecting) items.forEach(show); }).observe(end);
```

```css
[data-reveal] { transition: opacity 400ms ease-out, translate 400ms cubic-bezier(0.22, 1, 0.36, 1); }
.waiting { opacity: 0; transition: none; }
@media (prefers-reduced-motion: no-preference) { .waiting { translate: 0 24px; } }
@media print { .waiting { opacity: 1; translate: none; } }
```

- La clase que oculta la pone el JS y solo a lo que está bajo la primera pantalla. Sin JS no se pierde nada y el LCP no espera.
- `threshold: 0.6` en un bloque más alto que la pantalla no se cumple nunca. En [repair](../examples/repair/diagnosis.md) dejaba 63 elementos ocultos en móvil.
- El `rootMargin` inferior negativo tiene el mismo peligro al final: un pie de 60 px no apareció jamás en una pantalla de 800. El centinela lo arregla, y de paso destapa lo que alguien se saltó con la tecla Fin o un ancla (medido).
- Un bloque de texto largo no se revela entero: revela su título o nada.

## Sticky frente a pin
Hallazgo propio, medido en Chromium 161: el pin de ScrollTrigger sumó CLS 1,57 al recorrer una sección con rueda sintética; el equivalente con `position: sticky`, 0. El pin cambia el elemento a `fixed` y el navegador lo cuenta como salto de layout; el scroll no se descuenta como interacción. El umbral bueno de CLS es 0,1.

```css
.scene { height: 300svh; }                            /* recorrido: 2 pantallas */
.stage { position: sticky; top: 0; height: 100svh; }  /* svh: no salta con la barra del móvil */
```

- GSAP puede conducir el contenido sin `pin`: `trigger: scene, start: 'top top', end: 'bottom bottom', scrub: true`.
- `pin` sigue siendo la opción cuando un ancestro que no controlas impide sticky o la escena no cabe en su contenedor. Reglas del pin en [gsap.md](gsap.md).
- Sticky no pega: busca un ancestro con `overflow: hidden` y cámbialo a `clip`. En un solo eje, `overflow-x: clip` permite `overflow-y: visible`; con `hidden`, el otro eje pasa a `auto` (medido).
- En móvil acorta el recorrido o quita la fijación. Usa `svh` en escenas fijas; `dvh` cambia mientras se mueve la barra y puede redimensionar a mitad del scroll.
- Con foco de teclado dentro del recorrido, lleva el scroll a la pieza enfocada: el ejemplo de la exposición lo hace en `focusin`.

## Lenis y smooth scroll
Lenis 1.3.32, con GSAP. Dos líneas y su hoja `lenis.css`, que es obligatoria:

```js
const lenis = new Lenis({ autoRaf: true, anchors: true });
lenis.on('scroll', ScrollTrigger.update);
```

- No añadas `gsap.ticker.lagSmoothing(0)`: hace que las demás animaciones de GSAP salten tras un fotograma largo, y sus autores ya no lo recomiendan.
- Alternativa de un solo bucle: `autoRaf: false` con `gsap.ticker.add((t) => lenis.raf(t * 1000))`. Nunca las dos, porque avanzaría dos veces por fotograma.
- Vienen desactivados y suelen hacer falta: `anchors`, `allowNestedScroll` (o `data-lenis-prevent` en modales y paneles), `autoToggle`, `stopInertiaOnNavigate`.
- No admite `scroll-snap` de CSS (usa `lenis/snap`) ni la rueda sobre iframes.
- Respeta reduced motion por defecto: el ancla saltó de una vez al emularlo (medido). Tus animaciones de GSAP no se enteran y necesitan su propia condición.
- Quita `scroll-behavior: smooth` de `html`: falsea las medidas de ScrollTrigger. No lo combines con `normalizeScroll(true)`.
- Al desmontar, `lenis.destroy()` y retira del ticker la misma referencia de función.
- Cuándo no usarlo (criterio propio): paneles, formularios, documentación, tablas, mapas o páginas llenas de zonas con scroll. Cuándo sí: relato continuo, WebGL sincronizado o parallax que se despega con la rueda. Si el proyecto o la persona lo tienen como norma, se usa y se configuran los paneles interiores.
- Sin Lenis, `scroll-behavior: smooth` solo dentro de `no-preference`, y `scroll-padding-top` del alto de la barra fija para que el foco y las anclas no queden tapados (WCAG 2.4.11).

## View Transitions en el mismo documento
Chrome 111, Safari 18, Firefox 144; con `types`, 125, 18.2 y 147.

```js
async function swap(update, types = []) {
  if (!document.startViewTransition || document.hidden) { await update(); return; }
  let t;
  try { t = document.startViewTransition({ update, types }); }
  catch { t = document.startViewTransition(update); }  // navegador sin la forma con objeto
  t.ready.catch(() => {});                             // rechaza si se salta: es normal
  await t.updateCallbackDone;                          // el DOM ya es el nuevo: título, foco, anuncio
}
```

- **La lógica va en el callback.** Se ejecuta siempre, también si la transición se salta. Pero `ready` puede rechazar antes de que haya corrido (medido): para lo que sigue, `updateCallbackDone`; para limpiar nombres, `finished`, y solo si sigue siendo la última transición: al interrumpirla se resuelve antes de que la siguiente capture.
- **Nombres únicos.** Dos elementos renderizados con el mismo `view-transition-name` anulan toda la transición con `InvalidStateError`. Pon el nombre al elemento pulsado justo antes y quítalo al terminar.
- **`match-element`** (Chrome 137, Safari 18.4, Firefox 144) identifica el nodo: sirve para reordenar, no si el framework o `innerHTML` recrean los nodos.
- **Tipos** para la dirección: `html:active-view-transition-type(forward)::view-transition-new(root) { ... }`.
- **Interrupción.** Solo hay una por documento. La segunda manda la primera a su final de golpe; las dos actualizaciones se aplican. No se invierte a mitad.
- **Clics perdidos.** Mientras dura, la página no recibe clics. `::view-transition { pointer-events: none }` bastó en Firefox; en Chromium hizo falta además `:root { view-transition-name: none }` y nombrar solo lo que viaja (medido). Sin raíz capturada tampoco hay fundido general. Mantén la duración por debajo de unos 400 ms.
- **Capas.** Se dibuja sobre todo, incluidos fijos y popovers. Dale nombre a la cabecera fija si debe quedar encima. El árbol es plano: lo capturado pierde el recorte y el radio de su padre; los grupos anidados que lo arreglan solo están en Chromium.
- **Texto:** `width: fit-content` en titulares con nombre o se deforman. Cambiar de tamaño anima `width` y `height` del grupo: pocos nombres.
- **Scroll y foco.** En el callback, tras cambiar el DOM: `scrollTo({ top, behavior: 'instant' })` y `heading.focus({ preventScroll: true })`. La API no mueve el foco si el elemento enfocado desaparece.
- **Gesto atrás:** si `event.hasUAVisualTransition` es `true`, actualiza sin transición o se animará dos veces.
- **Reduced motion:** el DOM cambia igual. Quita el viaje y deja un fundido corto:

```css
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*) { animation: none; }
  ::view-transition-old(*) { animation: fade-out 90ms linear both; }
  ::view-transition-new(*) { animation: fade-in 140ms linear both; }
}
@keyframes fade-out { to { opacity: 0; } } @keyframes fade-in { from { opacity: 0; } }
```

Transiciones acotadas a un elemento (`Element.startViewTransition`, Chromium 147+): el resto sigue vivo. Donde falten, cambia el DOM sin animar. En React, Next o Astro la integración tiene reglas propias: [motion-and-frameworks.md](motion-and-frameworks.md).

## Entre documentos
Baseline desde el 8 de diciembre de 2026 (Chrome 126, Safari 18.2, Firefox 162). Mejora progresiva: sin soporte es una navegación normal. Estos dos fragmentos van en ambas páginas; el script, clásico y en el `<head>`, porque un módulo puede llegar tarde a `pagereveal`.

```css
@view-transition { navigation: auto; }
@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }
```

```js
const ORDER = ['a.html', 'b.html'];                    // orden de tu navegación
const at = (url) => ORDER.indexOf(new URL(url).pathname.split('/').pop());
const mark = (transition, a) => { if (transition && a?.from?.url && a.entry) transition.types.add(at(a.entry.url) < at(a.from.url) ? 'back' : 'forward'); };
addEventListener('pageswap', (e) => mark(e.viewTransition, e.activation));
addEventListener('pagereveal', (e) => mark(e.viewTransition, window.navigation?.activation));
```

- Los tipos no pasan de una página a otra: se marcan en las dos.
- Exige mismo origen sin redirección a otro. Recargar, escribir la URL o usar un marcador no la lanza. Chrome la salta si la navegación tarda más de 4 s.
- `<link rel="expect" blocking="render" href="#hero">` espera al elemento, no a que su imagen se decodifique: precarga la imagen.
- **bfcache.** Al volver, la página revive con su JS y sus estilos en línea tal como quedaron, y `pagereveal` se dispara con transición (medido en Chromium 161: un `viewTransitionName` puesto en `pageswap` seguía ahí). Quita los nombres temporales en `e.viewTransition.finished` o en `pagereveal`, y no dejes una clase de «saliendo» que reaparezca al pulsar Atrás.

## Trampas
| Síntoma | Causa | Arreglo |
|---|---|---|
| La animación de scroll se ejecuta una vez al cargar | `animation` escrita después de la timeline | Shorthand primero |
| `view()` no se mueve o queda a medias | Ancestro con `overflow: hidden`, o scroller sin recorrido | `overflow: clip`; mira `timeline.currentTime` |
| Faltan bloques en móvil o el pie | `threshold` alto o `rootMargin` negativo | Umbral 0 y centinela final |
| CLS alto solo al hacer scroll | `pin` de ScrollTrigger | `position: sticky` |
| La cabecera fija se mueve con la página | Ancestro con `transform`, `filter` o `will-change` que dejó una transición | Quita el resto al terminar |
| La vista cambia sin transición | Nombre duplicado, pestaña oculta o móvil girado a mitad | Lee el error de `ready` |
| Scroll a saltos con GSAP y Lenis | Dos bucles o `scroll-behavior: smooth` | Un solo `raf`, sin `scroll-behavior` |

## Cómo comprobarlo
```bash
node scripts/motion_probe.mjs qa page.html                                                  # contenido oculto, CLS, móvil y reduced
node scripts/motion_probe.mjs perf page.html --do "scrollto:#scene;scroll:1500" --ms 1800   # layoutShift al cruzar la escena
node scripts/motion_probe.mjs inventory page.html                                           # timeline: ViewTimeline, no "tiempo"
node scripts/motion_probe.mjs film page.html --do "click:a.card" --ms 700                   # el elemento viaja, no parpadea
```

Repite `qa` y `film` con `--browser firefox`. A mano: tecla Fin, ancla directa a mitad de página, Atrás y Adelante, y doble clic rápido en el enlace que lanza la transición.
