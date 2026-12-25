# Diagnóstico y reparación

Lee esto cuando una animación salte, parpadee, no arranque, se quede a medias, vaya a tirones o funcione solo en tu equipo.

## Método

1. **Reproduce.** Convierte la queja en pasos: qué ancho, qué navegador, qué acción y cuántas veces. «A veces» casi siempre significa interrupción, segunda vez, volver atrás o carga lenta.
2. **Captura el fallo** con la sonda antes de tocar el código. Si no lo ves fallar, no sabrás si lo has arreglado. Si la queja nombra dos síntomas («va lento **y** se dispara donde no toca»), captura los dos: suelen tener causas distintas, y encontrar la primera hace dar por explicada la segunda.
3. **Una hipótesis y una prueba que pueda desmentirla.** Quitar una regla en DevTools, forzar un estado o desactivar un script aísla antes que leer mil líneas.
4. **Nombra la causa** en una frase con archivo y línea. Si la frase dice «probablemente», sigue en el paso 3.
5. **Arreglo mínimo** en la causa. Subir un retraso, añadir `!important` o `z-index: 9999`, envolver en otro `setTimeout` o poner `will-change` para que se quite el parpadeo son síntomas de no haber llegado a ella.
6. **Repite la misma medición**, una por cada síntoma de la queja, también en la primera carga y sin navegar. Después prueba los vecinos: interrumpir, invertir, móvil y movimiento reducido.
7. Si tras tres intentos sigue, para, revierte lo que no ayudó y cuenta qué has descartado.

Ejemplo completo con seis fallos y sus mediciones: [diagnosis](../examples/repair/diagnosis.md).

## De síntoma a causa

### Salta

| Cuándo | Causa probable | Prueba | Arreglo |
|---|---|---|---|
| Al interrumpir o invertir | `@keyframes` o tween que empieza en su `from` y no en la posición actual | `track --do "click:X;wait:120;click:X"` y mira `jumps` | Transición CSS, o partir de `getComputedStyle`, o `overwrite` en GSAP |
| Al terminar | La animación acaba y el estilo base es otro | Inspecciona el estilo tras el final | Pon el estado final en el estilo y anima hacia él |
| Al empezar un `from()` | Dos `from` sobre lo mismo: el segundo toma como destino un valor a medias | Quita uno | `fromTo`, o `immediateRender: false` en los posteriores |
| Al cargar las fuentes | Se midió o partió el texto antes | Recarga con la caché desactivada | Espera a `document.fonts.ready`, o `autoSplit` con `onSplit` |
| Al fijar una sección | `transform` en un ancestro cambia el contenedor de `fixed`; o el pin suma margen | Quita el `transform` del ancestro | `position: sticky`, o fijar fuera de él |
| Al cambiar de tamaño | Distancias calculadas una vez | Redimensiona a mitad | Funciones más `invalidateOnRefresh`, o `ResizeObserver` |
| Un píxel al final | Texto o borde que pasa de capa compuesta a normal | Mira el último fotograma ampliado | Posición final en píxeles enteros; quitar `will-change` permanente |

### Parpadea

| Cuándo | Causa probable | Arreglo |
|---|---|---|
| Un instante visible antes de entrar | El estado oculto llega tarde, con JS diferido | Clase en `<html>` con script en línea, o `@starting-style` |
| Al pasar el ratón por el borde | El elemento se aparta de debajo del cursor. Prueba: `track --do "hover:SEL@x,y"` a 2 o 3 px del borde; la `y` oscila en el CSV | Escucha en un contenedor quieto y mueve un hijo |
| En una transición de página | Nombre de `view-transition` repetido, o contenido que aún carga | Un nombre por elemento visible; espera a los datos |
| En React, al montar | Efecto tras pintar | `useLayoutEffect` o `useGSAP` |

### No arranca

| Señal | Causa probable | Arreglo |
|---|---|---|
| De `display: none` a visible sin transición | No hay valor de partida | `@starting-style`, o forzar un estilo calculado entre los dos |
| La clase se pone y se quita en el mismo turno | El navegador agrupa los cambios | Lee `getComputedStyle(el).opacity` (o la propiedad que animes) entre los dos cambios, encadena dos `requestAnimationFrame` (uno solo no basta) o usa WAAPI |
| Solo falla la primera transición tras cargar, y las siguientes van bien | Fuente con `<link rel="preload">` ya lista en el primer pintado. Medido en Chromium 161 con una página mínima; en Firefox 162 no ocurre | Quita el `preload` y mira si vuelve. Si lo necesitas: `el.style.transition = 'none'; el.offsetWidth; el.style.transition = ''` antes del primer cambio, o WAAPI. Leer el estilo sin cambiar nada no basta |
| `animation-timeline` no hace nada | El atajo `animation` va después y lo reinicia | `animation-timeline` siempre al final |
| `view()` no avanza | Un ancestro con `overflow: hidden` es ahora el contenedor | `overflow: clip` |
| Un reveal no aparece en móvil | `threshold` mayor de lo que cabe en pantalla | Umbral 0 y `rootMargin` |
| Motion ignora el stagger | El hijo declara `animate` o `exit` como etiqueta | Ver [motion-and-frameworks](motion-and-frameworks.md) |
| Funciona en desarrollo y no en producción | Clase generada, purga de CSS, import sin registrar | Compara el CSS final |

### Se queda a medias

| Señal | Causa probable | Arreglo |
|---|---|---|
| Se cierra sola tras reabrir | Temporizador de cierre que sobrevivió | Estado en la clase, o cancelar al reabrir |
| Espera para siempre | `transitionend` que no llega: movimiento reducido, pestaña oculta, valor sin cambio | No dependas del evento: `Promise.race([Promise.allSettled(el.getAnimations().map((a) => a.finished)), new Promise((r) => setTimeout(r, 600))])`, con un tope algo mayor que la duración |
| Invisible y bloquea clics | Opacidad 0 sin `visibility` ni `inert` | Oculta de verdad al terminar |
| El hover ya no responde | Un estilo en línea ganó a la hoja | Un escritor por propiedad |
| Vacía al volver atrás | La página vuelve de bfcache en su estado de salida | Restablece en `pageshow` con `event.persisted` |

### Va a tirones

Empieza por [performance](performance.md). Atajo: `inventory` muestra si anima layout; `perf --cpu 4`, si hay tareas largas; si ambos salen limpios, sospecha de blur, sombras grandes, capas enormes o imágenes sin decodificar.

### Solo falla al navegar

| Señal | Causa probable | Arreglo |
|---|---|---|
| Se anima el doble en la segunda visita | Quedó viva la instancia anterior | Limpieza al desmontar; comprueba con `leak --do "click:a[href='/b'];wait:400;click:a[href='/a'];wait:400"`. No uses `goto:`: recarga la página y borra la fuga |
| Los disparos de scroll están desplazados | Se calcularon con la altura anterior, o hay un pin más arriba creado **después** del disparador: salta antes de tiempo justo lo que dura el pin | Compara `ScrollTrigger.getAll().map((t) => [t.trigger.className, t.start, t.trigger.getBoundingClientRect().top + scrollY])` arriba del todo: `start` debe caer a la distancia que pide su texto (`top 80%` son 0,8 pantallas antes). Crea en orden de página o usa `refreshPriority`; `refresh()` solo arregla la altura, no el orden |
| Todo ocurre dos veces solo en desarrollo | StrictMode monta dos veces y deja ver que falta limpieza | Arregla la limpieza; no quites StrictMode |

### Solo falla en Safari

Compruébalo allí o di que no lo has hecho. Candidatos habituales: `backdrop-filter` con transiciones, `overflow` redondeado con hijos transformados, `d` en CSS sin efecto, `linear()` en el hilo principal, `100vh` con la barra del navegador, y transiciones de `display` en `popover` y `dialog`.

## Al entregar

Causa, prueba de que era esa, qué cambió y la misma medición antes y después. Si algo sigue sin explicación, dilo.

## Cómo comprobarlo

Deshaz el arreglo: el fallo tiene que volver. Rehazlo: tiene que irse. Si no puedes provocar las dos cosas, has arreglado otra cosa o nada.
