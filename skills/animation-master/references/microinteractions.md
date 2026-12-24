# Microinteracciones de producto

Lee esto cuando animes controles y componentes de interfaz: botones, menús, modales, avisos, acordeones, formularios, listas o arrastre.

Contenido: [Anatomía](#anatomía) · [Cuándo no animar](#cuándo-no-animar) · [Duraciones](#duraciones-orientativas) · [Botones y estados asíncronos](#botones-y-estados-asíncronos) · [Hover](#hover) · [Menús, tooltips y paneles](#menús-tooltips-y-paneles) · [Modales](#modales) · [Avisos](#avisos-toasts) · [Acordeones](#acordeones) · [Formularios](#formularios-y-errores) · [Listas](#listas) · [Arrastre](#arrastre) · [Contadores y skeletons](#contadores-y-skeletons) · [Trampas](#trampas) · [Cómo comprobarlo](#cómo-comprobarlo)

Referencias ejecutables: [tool-library.html](../examples/microinteractions/tool-library.html) (navegación, botón, menú, modal) y [spring-sheet.html](../examples/javascript/spring-sheet.html) (arrastre). Las recetas de este archivo se probaron en Chromium 161 y Firefox 162; falta Safari. Las duraciones y umbrales son criterio propio salvo que se diga otra cosa, y los tokens del proyecto mandan sobre ellos.

## Anatomía

| Parte | Pregunta | Fallo habitual |
|---|---|---|
| Disparo | ¿Qué hizo la persona, y también con teclado y en táctil? | Solo existe con hover |
| Respuesta | ¿Qué cambia en el fotograma siguiente? | Una entrada suave retrasa la señal y parece que no responde |
| Estado | ¿Qué queda distinto al terminar, y dónde vive ese dato? | La animación es el estado: si se corta, la interfaz miente |
| Salida | ¿Cómo se deshace, y qué pasa si se interrumpe? | Solo se diseñó la ida |

La respuesta es inmediata; la transición viene después. Bajar un botón se pinta con `transition-duration: 0ms` en `:active`, y soltarlo lleva la curva. El estado lógico cambia en el manejador del evento, nunca en `transitionend` ni en un `setTimeout`.

## Cuándo no animar

- Acciones de teclado repetidas: cambiar de pestaña con atajos, moverse por una lista, paleta de comandos, deshacer. El desplazamiento llega tarde respecto a la siguiente pulsación. Cambia al instante y conserva, si acaso, el color.
- Acciones muy frecuentes, de decenas de veces al día. La animación que gusta la primera vez es una espera el resto.
- El valor que se está editando y cualquier dato que deba leerse mientras cambia.

## Duraciones orientativas

| Caso | Rango | Motivo |
|---|---|---|
| Presionar | 0 ms al bajar, 90-120 ms al soltar | La causa está bajo el dedo: cualquier rampa se nota como retraso |
| Color, borde, icono de estado | 120-180 ms | No hay distancia que seguir con la mirada |
| Menú, tooltip, popover | 140-200 ms al entrar, 90-130 ms al salir | Superficie pequeña y uso frecuente |
| Modal, panel lateral, acordeón | 220-320 ms al entrar, 150-200 ms al salir | Más recorrido; hay que entender de dónde viene |
| Reordenar o cerrar un hueco | 180-260 ms | La mirada tiene que seguir varios elementos |
| Soltar un arrastre | La que dé el muelle | Depende de la velocidad del dedo, no de un número fijo |

La salida es más corta porque la persona ya ha decidido. Entrada con curva de salida (`cubic-bezier(.22, 1, .36, 1)`): `ease-in` al entrar deja quietos los primeros fotogramas y parece lentitud. Estos rangos son para interfaz de producto, no para una narrativa con scroll. Ver [motion-direction.md](motion-direction.md) y [motion-systems.md](motion-systems.md).

## Botones y estados asíncronos

El estado sigue a la promesa. El indicador de espera aparece solo si tarda, para que una respuesta rápida no parpadee.

```js
async function runAction(btn, task, texts) {
  if (btn.dataset.state === 'busy') return;          // evita el doble envío
  btn.dataset.state = 'busy'; btn.setAttribute('aria-disabled', 'true');   // disabled haría perder el foco
  const slow = setTimeout(() => btn.classList.add('slow'), 200);
  try { await task(); btn.dataset.state = 'done'; statusEl.textContent = texts.done; }        // role="status"
  catch { btn.dataset.state = 'error'; statusEl.textContent = texts.error; }
  finally { clearTimeout(slow); btn.classList.remove('slow'); btn.removeAttribute('aria-disabled'); }
}
```

- El error tiene su propio estado, con texto y reintento. Con interfaz optimista, diseña también la vuelta atrás: el elemento regresa a su sitio y se explica por qué.
- El ancho no cambia entre estados: apila las etiquetas en la misma celda de grid. No finjas progreso: si no conoces el porcentaje, usa un indicador indeterminado.

## Hover

- Dentro de `@media (hover: hover)`, con señal equivalente en `:focus-visible`. Mueve un hijo, no la superficie que detecta el puntero. Si la tarjeta sube bajo el cursor, el borde inferior entra y sale en bucle.
- Un gesto propio del objeto dice más que elevar todas las tarjetas igual. Si el mismo elemento recibe además una animación por JavaScript, reparte propiedades: `translate` para el hover y `scale` para la confirmación.

## Menús, tooltips y paneles

**Menú.** `transform-origin` apunta al control que lo abrió, también cuando se abre hacia arriba. No animes cada opción en cascada: retrasa la que se busca.

**Tooltip.** Retardo de 300-500 ms al entrar con ratón, 0 al enfocar con teclado, 0 al pasar de un control a su vecino con el tooltip ya abierto. La salida deja un margen corto para llevar el puntero hasta él, y Escape lo cierra. Nada imprescindible puede vivir solo ahí.

**Panel que se abre y se cierra deprisa.** Un solo atributo y transiciones de CSS, que retoman desde el valor visual actual. `visibility` con retardo sustituye al temporizador que ocultaba el panel ya reabierto.

```css
.panel { visibility: hidden; opacity: 0; transform: translateX(24px);
  transition: transform 180ms ease-in, opacity 180ms ease-in, visibility 0s 180ms; }
.panel[data-open] { visibility: visible; opacity: 1; transform: none;
  transition: transform 260ms cubic-bezier(.22, 1, .36, 1), opacity 160ms, visibility 0s; }
@media (prefers-reduced-motion: reduce) { .panel { transform: none; transition-property: opacity, visibility; } }
```

Con cinco pulsaciones separadas por 50 ms, el panel acabó abierto y opaco en los dos motores.

## Modales

La entrada con `@starting-style` funciona en los tres motores. La salida basada en `display`, a diciembre de 2026, solo se ve en Chromium: Firefox no anima `display` y Safari 27 la retiró para `dialog` y popover. Si la salida importa, anima con WAAPI y cierra después:

```js
async function closeWithExit(d, value) {
  if (!d.open || 'closing' in d.dataset) return;
  d.dataset.closing = '';
  const opts = { duration: 150, easing: 'ease-in', fill: 'forwards' };   // sin fill parpadea antes de close()
  const exit = [
    d.animate(calm.matches ? { opacity: 0 } : { opacity: 0, transform: 'translateY(8px)' }, opts),
    d.animate({ opacity: 0 }, { ...opts, pseudoElement: '::backdrop' }),
  ];
  await Promise.race([Promise.allSettled(exit.map((a) => a.finished)), new Promise((r) => setTimeout(r, 400))]);
  d.close(value);
  exit.forEach((a) => a.cancel()); delete d.dataset.closing;             // después de close(), no antes
}
dialog.addEventListener('cancel', (e) => { e.preventDefault(); closeWithExit(dialog); });   // Escape
```

`calm` es `matchMedia('(prefers-reduced-motion: reduce)')`. Un botón dentro de `form method="dialog"` cierra sin pasar por aquí: intercepta `submit` y pasa `e.submitter.value`. `dialog` devuelve el foco al disparador; un panel propio, no.

## Avisos (toasts)

Una animación vacía sirve de reloj que se puede pausar, sin restar tiempos a mano:

```js
const life = toast.animate(null, 5000);              // no pinta nada
for (const e of ['pointerenter', 'focusin']) toast.addEventListener(e, () => life.pause());
for (const e of ['pointerleave', 'focusout']) toast.addEventListener(e, () => life.play());
life.finished
  .then(() => toast.animate({ opacity: 0 }, { duration: 150, fill: 'forwards' }).finished)
  .then(() => toast.remove(), () => {});             // cancel() rechaza la promesa
```

- El contenedor con `role="status"` existe antes del primer aviso. Los errores y los avisos con una acción no caducan solos. Al irse uno, los demás cierran el hueco como en [Listas](#listas).

## Acordeones

`grid-template-rows` de `0fr` a `1fr` anima hasta el alto real en todos los motores. `interpolate-size` solo está en Chromium.

```css
.fold { display: grid; grid-template-rows: 0fr; visibility: hidden;
  transition: grid-template-rows 200ms ease-in, visibility 0s 200ms; }   /* oculto: su contenido no recibe foco */
.fold > div { overflow: clip; min-height: 0; }       /* sin padding vertical: dejaría un resto visible */
[aria-expanded="true"] + .fold { grid-template-rows: 1fr; visibility: visible;
  transition: grid-template-rows 260ms cubic-bezier(.22, 1, .36, 1), visibility 0s; }
```

- Cuesta un layout por fotograma. Es aceptable en paneles normales y malo sobre una tabla de miles de filas: ahí, abre sin animar la altura y funde el contenido. Mantenlo por debajo de 500 ms: pasado ese tiempo, el empujón cuenta como CLS.

## Formularios y errores

- Valida al salir del campo o al enviar, no en cada tecla. El mensaje se corrige en cuanto el valor es válido. Reserva su alto o acepta el salto; no animes la altura de todo el formulario.
- El error es texto, `aria-invalid` y `aria-describedby`. La sacudida es opcional: una vez, 6-8 px, menos de 300 ms, y se elimina con movimiento reducido.
- Al enviar con errores, el foco va al primer campo inválido sin esperar a ninguna animación. Un éxito que cambia de pantalla no se retrasa con una celebración.

## Listas

Al quitar un elemento, los demás cierran el hueco. Se mide la posición visual, incluso a mitad de otra animación, y se compara con la nueva:

```js
function removeItem(li) {
  const rest = [...li.parentElement.children].filter((n) => n !== li);
  const before = new Map(rest.map((n) => [n, n.getBoundingClientRect().top]));
  const next = li.nextElementSibling ?? li.previousElementSibling; li.remove();
  next?.querySelector('button')?.focus();            // si no, el foco vuelve a body
  if (calm.matches) return;
  for (const n of rest) n.getAnimations().forEach((a) => a.id === 'flip' && a.cancel());
  const after = rest.map((n) => n.getBoundingClientRect().top);      // todas las lecturas antes de animar
  rest.forEach((n, i) => {
    const dy = before.get(n) - after[i];
    if (dy) n.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { id: 'flip', duration: 220, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  });
}
```

Con dos borrados separados por 60 ms, `track` no vio saltos en siete de ocho pasadas; en la otra, el aviso coincidió con dos muestras a 3 ms, un fotograma retrasado. La cascada de entrada se limita: 30-50 ms entre elementos y un tope total de unos 300 ms; el elemento 40 no puede esperar dos segundos. No la repitas al filtrar u ordenar. En React, [Pass.tsx](../examples/react/src/Pass.tsx) resuelve salida y reordenación con Motion.

## Arrastre

| Decisión | Valor en el ejemplo | Por qué |
|---|---|---|
| Umbral para distinguir toque de arrastre | 4 px | El dedo nunca está quieto |
| Ventana de velocidad | Últimos 80 ms | Un solo par de eventos da ruido |
| Dedo parado antes de soltar | Más de 60 ms: velocidad 0 | Si no, sale disparado |
| Destino | Posición + velocidad × 0,18 s | Un gesto rápido y corto debe llegar lejos |
| Límites y rebote | Resistencia creciente; rebote solo con velocidad alta | Un tope seco parece un error; el rebote responde a un impulso |

- Una fuente de verdad: posición y velocidad. Volver a agarrar en pleno vuelo cancela el muelle y continúa desde ahí. Con movimiento reducido el arrastre sigue; al soltar, la pieza aparece en su destino con un fundido.
- `setPointerCapture`, `pointercancel` tratado como soltar y `touch-action` en el asa, no en el contenido que hace scroll.
- Alternativa sin arrastre, visible y con un puntero (WCAG 2.5.7): botón para recorrer posiciones, «mover arriba» y «mover abajo», o menú. El teclado se añade, no la sustituye.

## Contadores y skeletons

- Un contador solo se anima si el cambio es la noticia. `font-variant-numeric: tabular-nums`, menos de un segundo, y el valor real en el DOM desde el principio para lectores y buscadores. Nunca partas de 0 en un precio o un saldo.
- El skeleton ocupa lo mismo que el contenido final; si no, solo adelanta el salto. Muéstralo tras unos 200 ms de espera. El brillo se hace desplazando un pseudoelemento con `transform`; mover `background-position` repinta. Con movimiento reducido, bloque estático. El contenido lo sustituye con un fundido corto, sin cascada.

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| El panel reabierto desaparece solo | Un `setTimeout` de la salida anterior sigue vivo | Estado en un atributo y `visibility` con retardo |
| Al invertir a mitad, salta al principio | Keyframes con origen fijo | Transición, o WAAPI desde `getComputedStyle` |
| El hover deja de funcionar tras una animación | `transform` en línea o `fill: forwards` ganan a la hoja | Propiedades separadas y cancelar al terminar |
| Destello del diálogo justo antes de cerrarse | `cancel()` antes de `close()`, o falta `fill` | Orden de la receta |
| La salida solo se ve en Chrome | Depende de transicionar `display` | WAAPI y después cerrar |
| El foco cae en `body` | Se eliminó o deshabilitó el elemento enfocado | Mover el foco en el mismo manejador |

## Cómo comprobarlo

```bash
node scripts/motion_probe.mjs film  <página> --do "click:#open" --focus "#open;#panel" --ms 600
node scripts/motion_probe.mjs track <página> --do "click:#open;wait:80;click:#open;wait:80;click:#open" --sel "#panel" --ms 900
node scripts/motion_probe.mjs leak  <página> --do "click:#open;wait:300;click:#close;wait:300" --repeat 10
```

- Interrumpe hacia el 30 % y el 70 %, y pulsa cinco veces seguidas. Gana la última intención, sin saltos en `jumps`.
- Durante `drag:` los `jumps` pequeños y periódicos vienen del puntero sintético, que avanza a pasos. Juzga los que aparecen después de soltar.
- `film --focus` es obligatorio aquí: a página completa una microinteracción no se ve. Repite con `--reduced`, con teclado y a 390 × 844. Que la hoja se sienta física solo se comprueba con un dedo.
