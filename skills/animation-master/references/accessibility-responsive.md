# Accesibilidad y adaptación del movimiento

Lee esto cuando escribas la variante de movimiento reducido, cuando algo se mueva solo, parpadee o se arrastre, y cuando una animación pensada en escritorio tenga que funcionar en un teléfono.

Contenido: [Qué se quita, se sustituye y se conserva](#movimiento-reducido-qué-se-quita-se-sustituye-y-se-conserva) · [Por qué no el reset global](#por-qué-no-el-reset-global) · [Receta](#receta) · [Cambio en vivo](#cambio-en-vivo-de-la-preferencia) · [WCAG](#criterios-wcag-que-afectan-al-movimiento) · [Foco](#foco) · [Texto partido](#texto-partido-y-lectores-de-pantalla) · [Responsive](#recomponer-no-solo-reducir) · [Trampas](#trampas) · [Cómo comprobarlo](#cómo-comprobarlo)

## Movimiento reducido: qué se quita, se sustituye y se conserva

La preferencia pide menos movimiento no esencial, no una interfaz muda. Decide por tipo:

| Tipo de movimiento | Con `reduce` | Sustituto |
|---|---|---|
| Parallax, capas a distinta velocidad, zoom, giros, planos 3D | Se quita | Composición fija que ya se entienda |
| Movimiento en la periferia: fondos, partículas, deriva | Se quita | Un fotograma representativo, no el primero por costumbre |
| Desplazamiento de entrada o salida | Se sustituye | Fundido de 100-200 ms en el sitio |
| Escena fijada con recorrido por scroll | Se sustituye | Los mismos contenidos en flujo normal |
| Elemento compartido entre vistas | Se sustituye | Fundido breve; el DOM se actualiza igual |
| Bucles y marquesinas | Se quitan | Contenido estático y completo |
| Smooth scroll y scroll programado | Se quita | Salto directo al destino |
| Cambio de color, opacidad corta, subrayado, estado ocupado | Se conserva | Es información |
| Arrastre directo | Se conserva | El dedo manda; se quita el muelle posterior |
| Movimiento esencial, el que explica algo | Se conserva bajo control | Botón para reproducirlo, sin arranque automático |

El estado final siempre es visible. Un elemento que se queda en `opacity: 0` porque se apagó su animación es un fallo peor que el movimiento.

Qué hacen las librerías por defecto, a diciembre de 2026: Lenis, Astro ClientRouter, las view transitions de Nuxt y AutoAnimate respetan la preferencia. Motion no (`reducedMotion: "never"`; se activa con `MotionConfig reducedMotion="user"`), y tampoco GSAP, React ni SvelteKit. Lottie y Rive necesitan que lo gestiones tú.

## Por qué no el reset global

Comportamiento medido en Chromium 161 con la preferencia activa:

| Reset con `*` y `!important` | Qué pasa |
|---|---|
| `transition: none` | `transitionend` no llega nunca. Todo lo que cierra, limpia o devuelve el foco en ese evento se queda colgado |
| `transition-duration: 0.01ms` | El evento llega, pero el fundido útil desaparece. Los retardos siguen intactos: con 400 ms de `transition-delay`, nada cambia hasta entonces |
| `animation-duration: 0.01ms` sin limitar iteraciones | Un bucle da una vuelta por fotograma y dispara un `animationiteration` en cada uno: puede parpadear y consume |
| Cualquiera de los dos | No alcanza `::view-transition-*` (siguió en 250 ms), ni WAAPI, ni GSAP, ni canvas |

Además, el `!important` del reset anula la variante suavizada que escribas después sin `!important`, así que el fundido previsto nunca se ve. Google también desaconseja el reset porque puede hacer más brusca alguna animación. Si heredas uno, sustitúyelo caso por caso. El ejemplo reparado está en [diagnosis.md](../examples/repair/diagnosis.md).

La limpieza no debe depender de un evento de animación. Espera a las animaciones reales, con un límite de tiempo:

```js
const settled = (el, max = 600) => Promise.race([
  Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished)),   // vacío: resuelve ya
  new Promise((r) => setTimeout(r, max)),
]);
```

No la uses con bucles infinitos dentro del elemento: agotará siempre el límite.

## Receta

Separa la distancia de la opacidad con variables. El desplazamiento se anula y el fundido sobrevive, sin duplicar keyframes ni pelear por especificidad.

```css
:root { --rise: clamp(12px, 3vh, 32px); --dur: 500ms; }
.reveal { animation: in var(--dur) cubic-bezier(.22, 1, .36, 1) both; animation-delay: calc(var(--i, 0) * 70ms); }
@keyframes in { from { opacity: 0; transform: translateY(var(--rise)); } }

@media (prefers-reduced-motion: reduce) {
  :root { --rise: 0px; --dur: 200ms; }
  .reveal { animation-delay: 0ms; }            /* la cascada también es espera */
  .orbit { animation: none; }                  /* bucle: su estado base debe ser presentable */
  ::view-transition-group(*) { animation: none; }
  ::view-transition-old(*), ::view-transition-new(*) { animation-duration: 120ms; }
}
```

Para escenas complejas invierte el orden: el CSS base es la versión quieta y todo el montaje vive dentro de `@media (prefers-reduced-motion: no-preference)`. Así lo hacen [hero-tide.html](../examples/css/hero-tide.html) y [scroll-violin.html](../examples/css/scroll-violin.html), y un navegador sin soporte también recibe contenido legible.

`prefers-reduced-transparency` solo existe en Chromium: el fondo sólido de un panel de cristal no puede depender de ella.

## Cambio en vivo de la preferencia

El CSS reacciona solo. El JavaScript, no: canvas, WebGL, smooth scroll y WAAPI deben escuchar `change`. Cada arranque devuelve su limpieza.

```js
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let stop = () => {};
function apply() {
  stop();                                      // deja el contenido en su estado final, no a medias
  stop = calm.matches ? (drawStill(), () => {}) : startScene();
}
calm.addEventListener('change', apply);
apply();
```

- `gsap.matchMedia()` ya hace esto y revierte por su cuenta. Las condiciones deben cubrir todos los casos: si ninguna coincide, el manejador no se ejecuta.
- `useReducedMotion()` de Motion lee una vez y no se actualiza en vivo.
- En el servidor la preferencia se desconoce. Cambia valores, no el marcado, o habrá error de hidratación.

## Criterios WCAG que afectan al movimiento

| Criterio | Nivel | Qué obliga |
|---|---|---|
| 2.2.2 Pausar, detener, ocultar | A | Lo que empieza solo, dura más de 5 s y convive con otro contenido necesita pausa, parada u ocultación. El contenido que se actualiza solo no tiene ese margen de 5 s |
| 2.3.1 Tres destellos | A | Nunca más de tres destellos por segundo, salvo área muy pequeña (unos 21 800 px² en un bloque de 341 × 256). La preferencia reducida no lo excusa |
| 2.3.3 Animación por interacción | AAA | Lo que se mueve por una interacción debe poder desactivarse si no es esencial. El scroll es esencial; el parallax añadido, no |
| 2.4.11 Foco no oculto | AA | Una barra fija no puede tapar por completo el elemento enfocado. Usa `scroll-padding` |
| 2.5.1 Gestos | A | Un deslizamiento o un gesto de varios dedos necesita alternativa de un toque |
| 2.5.7 Arrastre | AA | Todo arrastre necesita alternativa con un puntero y sin arrastrar. El teclado por sí solo no lo cumple. El scroll nativo está exento |

- Respetar `prefers-reduced-motion` no cumple 2.2.2: quien no tiene la preferencia también necesita el botón de pausa. Debe verse, y pausar todo el conjunto. Ejemplo en [marquee.html](../examples/javascript/marquee.html).
- 2.3.3 es AAA, así que ignorar la preferencia no es por sí solo un fallo AA. Trátalo igualmente como obligatorio: las reacciones vestibulares pueden ser graves.
- La alternativa al arrastre puede ser un botón que recorra las posiciones, como en [spring-sheet.html](../examples/javascript/spring-sheet.html).
- axe-core solo tiene `blink` y `marquee` como reglas de movimiento. Un informe en verde no dice nada de pausas, destellos ni preferencia. Pásalo cuando acaben las entradas: el texto a medio fundir da falsos fallos de contraste.

## Foco

- El foco se mueve cuando cambia el estado, sin esperar a que acabe la animación. Al cerrar, vuelve al disparador.
- Si el elemento enfocado desaparece, llévalo tú al siguiente sitio lógico. Las view transitions no lo hacen.
- Lo que se está yendo no recibe foco ni clics: `inert` o `visibility: hidden` al final del recorrido. Con solo `opacity: 0` sigue siendo tabulable.
- `clip-path` y `mask` recortan el anillo de foco del propio elemento. Dibújalo en el padre.
- `overflow: hidden` permite que el foco desplace el interior de una máscara. `overflow: clip` lo impide.

## Texto partido y lectores de pantalla

Partir en trozos `inline-block` rompe el nombre accesible: «Hola» partido en letras se expuso como «H o la» (medido en el árbol de Chromium 161, no con un lector real). Dos soluciones:

```html
<h1 aria-label="Aceite nuevo"><span aria-hidden="true">…</span></h1>          <!-- encabezados sin enlaces -->
<p><span class="sr-only">Aceite nuevo</span><span aria-hidden="true">…</span></p>   <!-- el resto -->
```

`aria-label` en un `p`, `div` o `span` no es fiable: en la misma prueba, el párrafo quedó vacío. SplitText usa `aria-label` por defecto y destruye la semántica de los enlaces internos; con enlaces, `aria: "hidden"` y una copia oculta a la vista. Un contador o un texto que se escribe letra a letra no va en una región viva: anuncia solo el valor final.

## Recomponer, no solo reducir

En móvil cambia la composición: qué se fija, cuántas capas hay, en qué eje se avanza. Encoger el plano de escritorio deja recorridos cortos y elementos ilegibles.

| Decisión | Criterio |
|---|---|
| Recorridos | Proporcionales al contenedor (`cqi`) o a la altura (`svh`), con `clamp()`. Un desplazamiento de 300 px es discreto en un monitor y casi todo el ancho de un teléfono |
| Escena fijada horizontal | Lista o carrusel con scroll nativo por debajo del corte. [pinned-exhibition.html](../examples/gsap/pinned-exhibition.html) usa `(min-width: 900px) and (hover: hover)` |
| Hover | Dentro de `@media (hover: hover)`, con la misma señal en `:focus-visible`. En táctil la información debe estar visible o a un toque |
| Presión | `:active` en todos los dispositivos: en táctil es la única respuesta inmediata |
| Arrastre | `touch-action` limitado al eje que gestionas. `touch-action: none` sobre toda una sección bloquea el scroll |
| Gama baja | Menos partículas y capas, DPR limitado a 2, sin blur grande. Decide por medición en marcha, no por el nombre del dispositivo |

**Altura.** `svh` para heros y escenas fijadas, `lvh` para fondos que deben cubrir siempre, `dvh` solo para cosas ancladas al borde visible, como una hoja inferior. `dvh` cambia mientras la barra del navegador se mueve, y provoca redimensionado durante el scroll.

**Orientación y rotación.** Rotar cancela una view transition en curso y deja obsoletas las distancias en píxeles. Guarda el estado lógico (abierta, paso 3), no los píxeles, y recalcula en `resize`. Un móvil en horizontal tiene muy poca altura: revisa las escenas fijadas con `(max-height: 500px)`.

**Teclado virtual.** No des por hecho que `svh` o `dvh` se encogen al abrirse. Un campo dentro de una hoja animada se prueba en un teléfono; mientras haya un campo enfocado, no lances animaciones de posición por `resize`.

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| El panel no se cierra con movimiento reducido | El cierre espera un `transitionend` que no llega | `settled()` o un estado que no dependa de eventos |
| Falta contenido con movimiento reducido | La animación apagada era la que lo hacía visible | Estado base visible; ocultar solo dentro de `no-preference` |
| El fundido suave no se ve | Reset global con `!important` | Quitar el reset y tratar cada caso |
| La preferencia cambia y el canvas sigue | Se leyó `matchMedia` una sola vez | Escuchar `change` |
| Hover pegado en táctil | Regla `:hover` sin `@media (hover: hover)` | Limitarla |
| El hero salta al bajar en móvil | Altura en `dvh` | `svh` |
| Cabecera fija que se mueve con la página | Un ancestro conserva `transform`, `filter` o `will-change` | Quitar el transform residual al terminar |
| Falta contenido al imprimir | Safari anterior a 27 ignora las animaciones al imprimir | Hoja de impresión con todo visible |

## Cómo comprobarlo

1. `node scripts/motion_probe.mjs qa <página>` compara escritorio, móvil y reducido: contenido que sigue oculto, bucles que continúan y desplazamiento espacial que apenas baja.
2. `film --reduced --do "<acción>"`: mira que quede señal de cambio, no solo que nada se mueva.
3. Para el cambio en vivo, `page.emulateMedia({ reducedMotion: 'reduce' })` a mitad de la animación y de vuelta: sin contenido oculto y sin bucles duplicados.
4. `qa` no prueba el móvil en horizontal. Repite con `film --viewport 844x390`.
5. Recorre la página solo con teclado mientras se mueve. El foco debe verse siempre.
6. Lo que ninguna herramienta de aquí demuestra: lector de pantalla real, teclado virtual, rotación física y comodidad vestibular. Decláralo pendiente.
