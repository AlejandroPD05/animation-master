# Motion v15 y animación dentro de cada framework

Lee esto cuando el proyecto use Motion (antes Framer Motion) o cuando una animación deba convivir con el ciclo de vida de React, Next, Vue, Svelte, Astro, Angular o Web Components.

Versiones a diciembre de 2026: motion 15.0.3, React 19.3.1, Next 16.5.3, Vue 3.5.48, Nuxt 4.7.1, Svelte 5.63, SvelteKit 3.7, Astro 7.5.3, Angular 22.3.4. "Medido" significa Chromium 161.

1. [Motion: entradas y consecuencias de v15](#motion-entradas-y-consecuencias-de-v15)
2. [Variantes, presencia y movimiento reducido](#variantes-presencia-y-movimiento-reducido)
3. [Muelles, layout y rendimiento](#muelles-layout-y-rendimiento)
4. [React y Next](#react-y-next)
5. [Otros frameworks](#otros-frameworks)
6. [Limpieza por framework](#limpieza-por-framework)
7. [Trampas](#trampas)
8. [Cómo comprobarlo](#cómo-comprobarlo)

## Motion: entradas y consecuencias de v15

| Import | Para qué |
|---|---|
| `motion/react` | Componentes y hooks |
| `motion/react-client` | Lo mismo en un Server Component (`import * as motion`) |
| `motion/react-m` + `LazyMotion` | Carga por partes (`import * as m`) |
| `motion`, `motion/mini` | JS sin framework; mini es la versión reducida |
| `motion/react-animate-view` | `AnimateView` sobre `<ViewTransition>` |
| `motion/react-sync` | Builds de un solo archivo: layout y drag sin carga diferida |

`framer-motion` se publica a la vez, con la misma versión: migra el import cuando toque, no es urgente. No generes `motion-plus/*` sin confirmar la membresía de pago.

Cambios que rompen supuestos antiguos:
- Layout y drag se cargan bajo demanda. En tests que los usen: `await preloadFeatures()` en la preparación.
- Los valores SVG van a `style`. Una regla CSS de `fill` ya no gana al `fill` animado, y el atributo se queda en el valor inicial (medido): lee `getComputedStyle`.
- La opacidad 0 inicial se pinta como `0.001`: no compares con `0` exacto.
- Lo que sale recibe `inert`: un test no puede pulsarlo ni enfocarlo.
- La regla "las propiedades `x` y `scale` sueltas no se aceleran, escribe `transform`" caducó en 14.2. Se aceleran `opacity`, `clipPath`, `filter` y transforms. Vuelven al hilo principal con `onUpdate`, `transformTemplate`, variables CSS o una animación de layout que interrumpe. Los colores nunca se aceleran.

**Tamaño** (cifras del fabricante): `animate` mini 3,2 kB frente a 22 kB el híbrido; componente `motion` unos 33 kB; `m` unos 5 kB, más 24 de `domAnimation` o 38 de `domMax`. `domDrag` y `domLayout` son paquetes intermedios. LazyMotion solo ahorra si no queda ningún `motion.*` en el árbol: `strict` lanza un error si aparece uno.

```jsx
// features.js:  export { domMax as default } from 'motion/react';
const load = () => import('./features.js').then((r) => r.default);
<LazyMotion features={load} strict><m.p layout animate={{ x: 100 }} /></LazyMotion>
```

## Variantes, presencia y movimiento reducido

**Herencia de variantes.** Un hijo hereda `hidden` y `show` del padre solo si no tiene ninguna prop de estado en forma de etiqueta. Medido con `delayChildren: stagger(0.2)`, primer instante visible de cada hijo:

| Prop del hijo | Aparición (ms) |
|---|---|
| Ninguna, o `exit={{ opacity: 0 }}` | 4, 204, 403 |
| `animate="show"` o `whileHover="big"` | Los tres a la vez: sin cascada |
| `initial="hidden"`, sin `animate` | Nunca: se queda oculto |
| `exit="gone"`, sin `animate` | Los tres a la vez y sin animar la entrada |

No hay aviso. Solución: `exit`, `whileHover` y similares como objeto. Ejemplo completo: [Pass.tsx](../examples/react/src/Pass.tsx).

**AnimatePresence.** Debe quedar fuera de la condición, con claves estables y únicas (nunca el índice).

| Modo | Qué hace | Condición |
|---|---|---|
| `sync` | Entra y sale a la vez; ambos ocupan sitio | Reserva hueco o superpón |
| `wait` | Espera a que acabe la salida | Un solo hijo; suma las dos duraciones |
| `popLayout` | Saca del flujo al que sale | Padre posicionado; un hijo propio debe reenviar `ref` |

El que sale conserva sus props antiguas: pasa datos vivos con `custom` y `usePresenceData`. Un `AnimatePresence` anidado no reproduce la salida de sus hijos sin `propagate`. Ante una salida atascada, actualiza antes de depurar: hubo muchos arreglos entre 12.x y 15.0.x.

**Movimiento reducido.** Motion lo ignora por defecto (`reducedMotion: "never"`). Envuelve la app en `<MotionConfig reducedMotion="user">`: quita transform y layout, y conserva opacidad y color. Ese modo aplica la `y` de la salida **de golpe**: con `popLayout`, el que sale se dibuja encima del siguiente mientras se desvanece (medido: salta de 16 a -24 px en el primer fotograma y sigue al 76 % de opacidad). La salida debe durar 0:

```tsx
const calm = useReducedMotion();
<motion.li layout="position" variants={ticket}
  exit={calm ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -28, transition: { duration: 0.16 } }} />
```

`useReducedMotion()` se lee una vez y no cambia en vivo (medido). En el servidor no se conoce: ramifica valores, nunca el marcado. Criterios de variante en [accessibility-responsive.md](accessibility-responsive.md).

## Muelles, layout y rendimiento

- Para UI que se interrumpe: `{ type: 'spring', visualDuration: 0.35, bounce: 0.2 }`. Hereda la velocidad. Un muelle con `duration` la ignora.
- `stiffness`, `damping` o `mass` anulan `duration` y `bounce`. Elige una de las dos formas.
- Un `transition` más específico sustituye entero al general, salvo `inherit: true`.
- `layout` no actúa en `display: inline` ni en hijos de SVG. Cambia la maqueta con `style` o `className`, nunca con `animate`. Solo reacciona a renders de React: los hermanos que no se renderizan necesitan `LayoutGroup`.
- Deformación: `borderRadius` y `boxShadow` se corrigen solo si vienen de `style` o de props, no de una clase. `border` no se corrige: usa un padre con `padding`. Texto e imágenes: `layout="position"`.
- Contenedores con scroll: `layoutScroll`. Fijos: `layoutRoot`. Si la barra de scroll dispara la animación: `scrollbar-gutter: stable`.
- `useScroll` se acelera si pasas `scrollYProgress` directo a `opacity`, o con `useTransform` a `transform`, `clipPath` o `filter`, sin `offset` propio.
- Layout se interrumpe bien; una view transition se encola. Usa layout para controles y view transitions para páginas.

## React y Next

**GSAP en React** (`@gsap/react` 2.1.2). Ejemplo: [ServiceTape.tsx](../examples/react/src/ServiceTape.tsx).
- `useGSAP(fn, { scope: ref })` limpia solo. Sin dependencias equivale a `[]`, al revés que `useEffect`.
- Con dependencias **no** revierte lo anterior en cada cambio salvo `revertOnUpdate: true`, y tu función de limpieza se aplaza al desmontaje.
- Todo lo que nace en un evento, timer o promesa pasa por `contextSafe`.
- StrictMode monta, limpia y monta. Un `gsap.from({ opacity: 0 })` en `useEffect` sin revertir deja el elemento casi invisible (medido: 0,0975). No desactives StrictMode: limpia.

**Servidor.** `motion` escribe `initial` en el HTML: el contenido es invisible hasta que llega el JS. En el elemento LCP usa `initial={false}` o anima con CSS.

**`<ViewTransition>`** es estable desde React 19.3.0. En Next con App Router no hay que configurar nada: `experimental.viewTransition` desapareció en 16.3; en 15.2 a 16.2 ponlo a `true`.

```jsx
import { ViewTransition, startTransition } from 'react';
<button onClick={() => startTransition(() => setOpen((v) => !v))}>Ver</button>
{open && <ViewTransition enter="sube" exit="baja"><Ficha /></ViewTransition>}
```
```css
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*) { animation: none !important; }
  ::view-transition-old(*) { animation: fade-out 90ms linear both !important; } ::view-transition-new(*) { animation: fade-in 140ms linear both !important; }
}
@keyframes fade-out { to { opacity: 0; } } @keyframes fade-in { from { opacity: 0; } }
```

- Solo actúa con `startTransition`, Suspense o `useDeferredValue`. Con `setState` normal no pasa nada.
- Debe estar por encima de cualquier nodo DOM de lo insertado: un `<div>` envolvente lo desactiva sin aviso (medido).
- `name` compartido: único en toda la app. Con `default="none"`, declara `share` o el morph desaparece.
- No llames tú a `document.startViewTransition`. No respeta movimiento reducido por su cuenta.
- `useEffect` corre después de la animación. Lo que deba estar listo antes va en `useLayoutEffect`.
- Next: direcciones con `<Link transitionTypes={[...]}>` (16.2+), y los envoltorios en `page.tsx`, no en el layout, que persiste. Atrás y adelante no animan: es lo esperado.
- Alternativa sin React: [shared-element.html](../examples/transitions/shared-element.html).

**Activity y rutas ocultas.** Las apps nuevas de Next 16.4+ activan Cache Components, que conserva hasta 3 rutas ocultas con `<Activity>` en vez de desmontarlas. Al ocultar se limpian los efectos y al volver se crean de nuevo:
- La entrada con GSAP se repite al volver (medido). Si molesta, guarda en un `ref` que ya terminó; el estado sobrevive.
- Selectores sin `scope` e ids fijos encuentran también las páginas ocultas.
- Medir dentro de un árbol oculto da ceros: `ScrollTrigger.refresh()` al reaparecer. Detén los `<video>` en la limpieza de un `useLayoutEffect`.

```jsx
const played = useRef(false);
useGSAP(() => {
  if (played.current) return;
  gsap.from('.card', { y: 24, onComplete: () => { played.current = true; } });
}, { scope: root });
```

## Otros frameworks

**Vue y Nuxt.** `motion-v` 2.15 es el port de Motion; la prop es `whilePress`, no `whileTap`. En `<Transition>` con GSAP:

```js
// <Transition :css="false" @enter="enter" @leave="leave" @enter-cancelled="stop" @leave-cancelled="stop">
const enter = (el, done) => {
  const o = +gsap.getProperty(el, 'opacity');
  if (o === 0 || o === 1) gsap.set(el, { autoAlpha: 0, y: 16 });   // a medias (v-show): sigue desde donde está
  gsap.to(el, { autoAlpha: 1, y: 0, duration: 0.3, overwrite: true, onComplete: done });
};
const leave = (el, done) => gsap.to(el, { autoAlpha: 0, y: -8, duration: 0.18, overwrite: true, onComplete: done });
const stop = (el) => gsap.killTweensOf(el);
```

- Sin llamar a `done`, el elemento no sale nunca. Con CSS, Vue escucha el **primer** `transitionend` de la raíz: hijos escalonados piden `:duration`.
- `<TransitionGroup>`: clase `.x-move` y `position: absolute` en los que salen.
- Páginas de Nuxt: una sola raíz, y los comentarios HTML cuentan como elemento. Las view transitions siguen siendo experimentales y se activan con `experimental.viewTransition: true`; apaga `pageTransition` para que no se ejecuten las dos.

**Svelte 5 y SvelteKit 3.** `Spring` y `Tween` sustituyen a los stores `spring` y `tweened`. `prefersReducedMotion.current` es reactivo, pero las transiciones integradas no lo aplican: `transition:fly={{ y: prefersReducedMotion.current ? 0 : 20 }}`. Son locales; añade `|global` si las dispara un bloque padre. `unmount()` omite las salidas salvo `{ outro: true }`. Para view transitions, `onNavigate` en el layout raíz, con comprobación de soporte y de movimiento reducido propias.

**Astro 7.** Prefiere transiciones nativas entre documentos (`@view-transition`) salvo que necesites estado persistente: entonces `<ClientRouter />` (`<ViewTransitions />` ya no existe). Los scripts de módulo se ejecutan **una vez por sesión**:

```js
let ctx;
document.addEventListener('astro:page-load', () => { ctx = gsap.context(() => { /* entradas y triggers */ }); });
document.addEventListener('astro:before-swap', () => ctx?.revert());
```

Medido en cinco cargas de página: ni un ScrollTrigger acumulado. `transition:persist` conserva estado, pero reinicia animaciones CSS e iframes. ClientRouter apaga sus propias animaciones con movimiento reducido, no las tuyas de GSAP.

**Angular 22.** `@angular/animations` está obsoleto desde 20.2: usa `animate.enter` y `animate.leave` con clases; las entradas con transición necesitan `@starting-style`. Con GSAP, `(animate.leave)` recibe un evento y debes llamar a `event.animationComplete()`; si falta, el nodo queda 4 s como un fantasma. Las salidas dentro de la plantilla de un hijo no corren al eliminar al padre. `withViewTransitions()` es estable desde 22.3 y su CSS va en estilos globales.

**Web Components.** `disconnectedCallback` también salta al **mover** el nodo. Define `connectedMoveCallback()` y mueve con `moveBefore()`: la animación sigue (medido); con `append` se reinicia. Pasa `this.shadowRoot` como scope de `gsap.context`: los selectores del documento no entran. `element.animate()` es lo más simple dentro de shadow DOM.

**Sin framework.** `animate` de `motion/mini` no tiene atajos `x` ni `scale`, y el muelle se importa (`type: spring`). `scopeMotion()` agrupa animaciones, gestos y scroll: `stop()` conserva estilos y `cancel()` los restaura. Si solo hay transiciones, CSS o WAAPI: [css-and-waapi.md](css-and-waapi.md).

## Limpieza por framework

| Dónde | Arranque | Limpieza | Trampa |
|---|---|---|---|
| React + GSAP | `useGSAP({ scope })` | Automática | Lo tardío pide `contextSafe` |
| React + Motion | Props | Automática | `AnimatePresence` debe sobrevivir al hijo |
| React + Lenis | Un `<ReactLenis root />` | Automática | Una segunda instancia por ruta |
| Next con Cache Components | Efectos | Al **ocultar** la ruta | Las rutas ocultas siguen en el DOM |
| Vue, Nuxt | `onMounted`, con `root.value` | `onUnmounted(() => ctx.revert())` | Salto si aún corre la salida: revierte en `onAfterLeave` |
| Svelte | `$effect` u `onMount` | Función devuelta | `onMount(async ...)` pierde la limpieza |
| Astro con ClientRouter | `astro:page-load` | `astro:before-swap` | Los módulos corren una vez; `window` y Lenis sobreviven |
| Angular | `afterNextRender` | `inject(DestroyRef).onDestroy` | Falta `animationComplete()` |
| Web Component | `connectedCallback` | `disconnectedCallback` | También salta al mover |

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| La cascada desaparece sin aviso | `animate`, `initial`, `exit` o `whileHover` con etiqueta en el hijo | Quitarla o pasar un objeto |
| Contenido solapado con movimiento reducido | `reducedMotion="user"` y salida con `y` | Salida de duración 0 |
| Invisible solo en desarrollo | `from()` sin revertir en StrictMode | `useGSAP` |
| La entrada se repite al volver a una ruta | Activity recrea los efectos | `ref` de "ya terminó" |
| `<ViewTransition>` no hace nada | `setState` normal, nodo DOM por encima o botón Atrás | `startTransition`; subir el componente |
| Color SVG ignorado tras actualizar Motion | v15 escribe `style` | Animar el color o quitarlo de Motion |

## Cómo comprobarlo

Contra el servidor de desarrollo:

```bash
node scripts/motion_probe.mjs track URL --load --sel "li:nth-child(1);li:nth-child(3)"   # la cascada existe
node scripts/motion_probe.mjs film URL --reduced --do "click:.servir" --focus ".rail"     # solapes al salir
node scripts/motion_probe.mjs leak URL --do "click:#ir;wait:600;click:#volver;wait:600"   # limpieza entre rutas
```

Prueba en desarrollo con StrictMode **y** en el build de producción: el primero revela limpiezas que faltan; el segundo, lo que depende de la carga diferida. Interrumpe cada salida con una entrada nueva. Más en [visual-qa.md](visual-qa.md).
