# GSAP: núcleo, ScrollTrigger, SplitText, Flip y Lenis

Lee esto cuando vayas a escribir, revisar o reparar una animación con GSAP, o cuando dudes si GSAP hace falta.

Si la skill `gsap` está instalada, tiene la API completa: úsala para firmas y opciones, y este archivo para decidir y evitar trampas. Las mediciones marcadas "medido" son de Chromium 161 con gsap 3.15.1, diciembre de 2026.

1. [Cuándo sí y cuándo no](#cuándo-sí-y-cuándo-no)
2. [Licencia, versión y plugins](#licencia-versión-y-plugins)
3. [Tweens y timelines](#tweens-y-timelines)
4. [matchMedia, contexto y limpieza](#matchmedia-contexto-y-limpieza)
5. [SplitText](#splittext)
6. [ScrollTrigger](#scrolltrigger)
7. [Flip](#flip)
8. [Lenis](#lenis)
9. [Trampas](#trampas)
10. [Cómo comprobarlo](#cómo-comprobarlo)

## Cuándo sí y cuándo no

GSAP compensa cuando hay secuencias con solapes que se controlan desde fuera (pausar, invertir, relanzar), scroll con pin y animaciones internas, texto partido que se rehace, morph de SVG o Flip entre contenedores.

No lo añadas para:
- Hover, entradas simples y secuencias lineales de dos o tres tiempos: CSS basta. Ver [hero-tide.html](../examples/css/hero-tide.html) y [css-and-waapi.md](css-and-waapi.md).
- Revelados o parallax sencillos ligados al scroll: `animation-timeline` con alternativa legible. Ver [scroll-violin.html](../examples/css/scroll-violin.html).
- Presencia y reordenación con estado de React: Motion lo resuelve mejor. Ver [motion-and-frameworks.md](motion-and-frameworks.md).
- Un proyecto que ya anima con otra librería, salvo que falte algo concreto. La elección del proyecto manda; el resto de criterios está en [technology-selection.md](technology-selection.md).

## Licencia, versión y plugins

- Fija `gsap@3.15.1` o posterior (publicada en noviembre de 2026).
  - Desde 3.14 hasta 3.15.0, la página salta arriba al cruzar un breakpoint de `matchMedia` con ScrollTrigger. Además, antes de 3.15.1 los listeners de `matchMedia` sobrevivían a `revert()`.
  - 3.15.0: un `ease` dentro de `stagger` sustituye al `ease` del tween.
  - 3.14.0 y 3.14.1: SplitText añade saltos de línea y caracteres vacíos.
- Todos los plugins están en el paquete público `gsap` desde 3.13, incluidos SplitText, MorphSVG, DrawSVG, Flip, ScrollSmoother, Inertia, Draggable, MotionPath, ScrambleText, CustomEase y GSDevTools. No hay registro privado. `gsap-trial` está obsoleto: elimínalo.
- La licencia es "Standard no charge", gratuita para uso comercial, pero no es MIT ni OSI. Prohíbe usar GSAP dentro de herramientas que permitan crear animaciones visuales sin código y compitan con el editor de Webflow. Avisa si el producto es un creador de sitios, y anótala como licencia propia en auditorías de dependencias.
- `easeReverse` (3.15) define la curva al invertir, como `true` o como otro ease. `yoyoEase` queda obsoleto y se redirige a él.

## Tweens y timelines

Pon `duration` y `ease` en `defaults` y coloca con el position parameter; no encadenes `delay`.

| Posición | Empieza |
|---|---|
| `'<'`, `'<0.2'` | al inicio del tween anterior, o 0,2 s después |
| `'>-0.1'` | 0,1 s antes de que acabe el anterior |
| `'-=0.3'` | 0,3 s antes del final de toda la timeline, no del tween anterior |
| `'<25%'` | al 25 % de la duración del tween **anterior** |
| `'-=25%'` | solapa el 25 % de la duración del tween **que insertas** |

**`overwrite`** es `false` por defecto: dos tweens sobre la misma propiedad conviven y gana el que acaba después. Medido: un `to` corto lanzado sobre uno largo terminó en el valor del largo (300 en vez de 0). En todo lo que se interrumpe, usa `overwrite: 'auto'`.

**`immediateRender`** es `true` en `from()`, `fromTo()` y en cualquier tween con `scrollTrigger`. El valor de llegada de un `from()` es el que lea al crearse. Dos consecuencias medidas en una timeline con la misma propiedad:

```js
// Mal: el segundo from() lee como destino el -100 que acaba de pintar el primero. Termina en -100, no en 0.
tl.from(el, { x: -100 }).from(el, { x: 200 });
// Bien
tl.from(el, { x: -100 }).from(el, { x: 200, immediateRender: false });
```

Pasa lo mismo con `to()` seguido de `from()`, y con dos tweens con scrub sobre la misma propiedad: el segundo guarda su inicio al crearse y salta (medido: de 200 a 2,5 al cruzar). Soluciones, por orden: una timeline con un único trigger, `fromTo()`, o `immediateRender: false`. Esta última deja el elemento en su estado natural hasta que le toca: si parte de opacidad 0, se verá antes de tiempo.

**`from()` en un clic** se corrompe con pulsaciones rápidas, porque toma como destino el valor intermedio (medido: desplazado 72 px para siempre). Usa `fromTo()`, o una timeline en pausa con `restart()`. Con `repeatRefresh`, también `fromTo()`.

**`quickTo`** es para valores que cambian con cada `pointermove`. Solo acepta números y propiedades simples (`x`, no `translateX`). Medido: pasarle `'50vw'` deja `NaNpx`, sin aviso.

```js
const x = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
addEventListener('pointermove', (e) => x(e.clientX));
```

**Transforms iniciales:** ponlos con `gsap.set({ xPercent: -50 })`. GSAP reconoce `translate(-50%)` desde CSS, pero otros porcentajes llegan como píxeles fijos y dejan de ser adaptables (medido con -150 %).

**Sin parpadeo inicial:** oculta con `visibility: hidden` solo si hay JS, revela con `autoAlpha` y no olvides revelar también en la rama de movimiento reducido.

## matchMedia, contexto y limpieza

```js
const mm = gsap.matchMedia();
mm.add({
  wide: '(min-width: 800px)', narrow: '(max-width: 799.98px)', calm: '(prefers-reduced-motion: reduce)',
}, (ctx) => {
  const { wide, calm } = ctx.conditions;
  if (calm) { gsap.set('.lead', { autoAlpha: 1 }); return; }
  gsap.fromTo('.lead', { autoAlpha: 0, y: wide ? 24 : 12 }, { autoAlpha: 1, y: 0, duration: 0.6 });
  return () => { /* solo lo que GSAP no conoce: listeners, clases, observers */ };
}, root); // scope opcional para los selectores
// al desmontar: mm.revert();
```

- El manejador corre si se cumple **alguna** condición y se rehace cuando cambia cualquiera. Si ninguna se cumple, no corre nunca: haz los rangos exhaustivos.
- `matchMedia` crea su propio contexto. No anides `gsap.context()` ni llames a `ctx.revert()` en su limpieza.
- Lo creado más tarde (evento, timer, promesa) queda fuera del contexto: envuélvelo con `contextSafe`. El listener lo quitas tú.
- Para un interruptor de movimiento dentro de la página, `gsap.matchMediaRefresh()` vuelve a ejecutar los manejadores.
- En React usa `useGSAP`; el resto de frameworks está en [motion-and-frameworks.md](motion-and-frameworks.md#limpieza-por-framework).

## SplitText

```js
SplitText.create('h1', {
  type: 'lines', mask: 'lines', linesClass: 'line', autoSplit: true,
  onSplit: (self) => gsap.from(self.lines, { yPercent: 120, duration: 0.9, ease: 'expo.out', stagger: 0.08 }),
});
```
```css
.line-mask { padding-bottom: .18em; margin-bottom: -.18em; }
```

- `autoSplit` vuelve a partir cuando cargan las fuentes y, solo si hay líneas, cuando cambia el ancho. Crea la animación en `onSplit` y **devuélvela**: GSAP la revierte y conserva el progreso. Medido: al estrechar a mitad de entrada pasó de 4 a 7 líneas sin reiniciarse. Si no la devuelves, quedan tweens sobre nodos muertos.
- Con `line-height: 1`, la máscara corta g, j, p y q. El CSS de arriba lo arregla sin mover la maqueta. La clase `line-mask` solo existe si pasas `linesClass: 'line'`; sin ella la máscara no lleva clase y la regla no se aplica.
- Con ese relleno la máscara mide 1,18 veces la línea: `yPercent: 105` deja asomar puntos y ascendentes al inicio (medido). Usa 120.
- `mask` admite un solo tipo. `type: 'chars'` sin `words` parte palabras a final de línea: añade `words` o `smartWrap: true`.
- `aria: 'auto'` pone `aria-label` en el padre y `aria-hidden` en las piezas, lo que anula los enlaces internos. Con enlaces: `aria: 'hidden'` y un duplicado oculto visualmente. En `p`, `div` o `span`, `aria-label` no se anuncia de forma fiable: parte encabezados o prueba con lector.
- `revert()` restaura el HTML; `kill()` solo detiene el autoSplit. Si el texto no necesita seguir partido, revierte en `onComplete`.
- Desde 3.15 no hay aviso por partir antes de que carguen las fuentes: que la consola esté limpia no prueba nada.

## ScrollTrigger

**Orden.** Crea los triggers en el orden de la página. Un pin creado después no desplaza a los que ya se midieron. Si no puedes (secciones diferidas), da un número **más alto** a los que van antes. Medido con dos pins de 500 px creados al revés:

| Configuración | Inicio del segundo |
|---|---|
| Orden correcto | 2420 |
| Al revés, sin nada | 1920 (mal) |
| Al revés, primero con `refreshPriority: 1` | 2420 |
| Al revés, primero con `refreshPriority: -1` | 1920 (mal) |
| Al revés, con `ScrollTrigger.sort()` antes de `refresh()` | 2420 |

La skill oficial de GSAP (`greensock/gsap-skills`) lo documenta al contrario ("menor primero"); la web y el código dicen "mayor primero", y la medición lo confirma. En cuanto un trigger declara prioridad, se ordenan todos.

**Medidas que cambian.** `start` y `end` como función se recalculan en cada refresh; los **valores del tween** como función necesitan además `invalidateOnRefresh: true`. Medido al pasar de 1200 a 600 px: sin él conservó el recorrido antiguo. Tras cambiar el DOM en un clic, llama a `ScrollTrigger.refresh(true)`, que espera al fotograma. Un `refresh()` durante el scroll se aplaza hasta que este termina.

**Pin.** Anima un hijo, nunca el elemento fijado. No anides pins. Un ancestro con `transform` o `will-change: transform` rompe `position: fixed` y el elemento se va con el scroll (medido); corrige el ancestro antes de recurrir a `pinReparent`. En un contenedor `display: flex`, `pinSpacing` pasa a `false`. Si `position: sticky` sirve, evita el pin y el salto de layout que registra el navegador.

**Recorrido horizontal.** El tween contenedor lleva `ease: 'none'` y los triggers internos usan `containerAnimation`, sin pin ni snap, y sin mover en horizontal su propio `trigger`. Ejemplo completo con sticky, teclado y versión móvil: [pinned-exhibition.html](../examples/gsap/pinned-exhibition.html).

**Parallax dentro de un marco.** El plano necesita `scale` mayor que 1 + 2 × recorrido, con el recorrido como fracción del plano hacia cada lado. Medido con `xPercent` de -8 a 8: 1,10 deja 12 px vacíos en 400 px, 1,16 queda justo a cero y 1,18 cubre.

**Otros ajustes.**
- `clamp(top bottom)` en `start` y `end` evita que un scrub visible al cargar empiece a medias (medido: 0,18 frente a 0).
- Con `scrub`, la duración no marca velocidad: alarga `end`. Usa `ignoreMobileResize` y unidades `svh` antes que `normalizeScroll(true)`, que lleva el scroll al hilo principal.
- `onToggle` no se dispara si un scroll rápido cruza ambos bordes en un tick; `onEnter` y `onLeave` sí (medido). Si el estado final importa, usa estos dos.
- `once: true` elimina el trigger, no la animación. No pongas ScrollTriggers en tweens que viven dentro de una timeline.

Más sobre narrativa y view transitions en [scroll-and-transitions.md](scroll-and-transitions.md).

## Flip

```js
const state = Flip.getState('.item');   // antes de tocar el DOM
grid.classList.toggle('big');
Flip.from(state, { duration: 0.45, ease: 'power2.inOut', absolute: true, scale: true });
```

- `absolute: true` en flex o grid; `nested: true` si se mueven padre e hijo; `data-flip-id` para emparejar elementos distintos. `scale: true` evita animar ancho y alto, pero deforma el texto mientras cambia la proporción.
- `getState()` fuerza a su final los flips en curso. Medido: si capturas, cambias el DOM y llamas a `Flip.from` en la **misma tarea**, continúa desde la posición visual; si hay un fotograma entre medias, se ve el salto. En React captura justo antes de `setState` y ejecuta `Flip.from` en `useGSAP` con dependencias.
- Con movimiento reducido, `duration: 0`.

## Lenis

```js
const lenis = new Lenis({ autoRaf: true });       // y el CSS: lenis/dist/lenis.css
lenis.on('scroll', ScrollTrigger.update);
```

- Es la sincronización que recomiendan sus autores a diciembre de 2026 (1.3.32). La alternativa es `autoRaf: false` con `gsap.ticker.add((t) => lenis.raf(t * 1000))`. Una u otra, nunca ambas.
- No añadas `gsap.ticker.lagSmoothing(0)`: hace que todas las demás animaciones salten tras un fotograma largo. Muchas recetas, y alguna skill de GSAP, lo siguen poniendo.
- Respeta movimiento reducido por defecto. Vienen apagados `anchors`, `allowNestedScroll`, `autoToggle` y `stopInertiaOnNavigate`: actívalos si hay anclas, paneles con scroll propio, modales o navegación de cliente.
- No funciona con scroll-snap de CSS (usa `lenis/snap`) ni con `normalizeScroll`. Limpieza: `lenis.destroy()` y retirar del ticker la misma referencia de función.
- Criterio propio: en herramientas, formularios y documentación larga, el scroll nativo suele ser mejor. Si la persona lo pide por defecto, se pone.

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| El movimiento va gomoso y llega tarde | `transition: all` o `transform` en el elemento que anima GSAP (medido: casi 200 px de retraso en un recorrido de 300) | Quitar la transición o animar un envoltorio |
| Al interrumpir gana el tween viejo | `overwrite: false` | `overwrite: 'auto'` |
| Elemento invisible solo en desarrollo | StrictMode y `from()` sin revertir | `useGSAP` o `ctx.revert()` |
| Triggers posteriores desfasados justo lo que dura un pin | Creados fuera de orden | Orden de página, `sort()` o prioridad más alta arriba |
| Posiciones de scroll erróneas en toda la página | `scroll-behavior: smooth` en `html` (Bootstrap 5 lo trae) o imágenes sin dimensiones | Quitarlo; reservar espacio |
| El pin salta un fotograma al entrar | El scroll va en otro hilo | `sticky`, o `anticipatePin: 1` |
| Asoma el fondo en el parallax | `scale` corto | 1 + 2 × recorrido, y algo más |
| Letras cortadas por abajo tras partir el texto | Máscara con interlineado 1 | Relleno y margen negativo en `.line-mask` |
| Pin despegado | Ancestro con `transform` | Mover el `transform` a otro nodo |

## Cómo comprobarlo

Desde la carpeta de la skill:

```bash
node scripts/motion_probe.mjs qa pagina.html                       # consola, contenido oculto, CLS, reduced
node scripts/motion_probe.mjs film pagina.html --load --focus "h1"  # descendentes y primer fotograma del texto
node scripts/motion_probe.mjs track pagina.html --sel ".item" --do "click:#tog;wait:200;click:#tog"   # saltos al interrumpir
node scripts/motion_probe.mjs leak URL --do "click:#abrir;wait:400;click:#cerrar;wait:400"
```

- `inventory` solo ve los tweens si `window.gsap` existe. Con módulos, expónlo en desarrollo o usa `track`.
- `document.getAnimations()` no lista GSAP. Para congelar un instante: `gsap.globalTimeline.pause(t)`.
- Comprueba triggers con `ScrollTrigger.getAll().map((s) => [s.start, s.end])` tras cargar, tras redimensionar y tras volver a una ruta: el número no debe crecer.
- Prueba siempre: dos clics a mitad de animación, redimensionar cruzando el breakpoint, recargar a mitad de página y movimiento reducido. Método completo en [debugging-repair.md](debugging-repair.md) y [visual-qa.md](visual-qa.md).
