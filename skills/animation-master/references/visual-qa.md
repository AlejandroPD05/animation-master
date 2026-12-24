# Comprobación visual

Lee esto cuando vayas a comprobar movimiento o a afirmar algo sobre su resultado.

## Qué prueba cada cosa

| Afirmación | Evidencia que la sostiene | Lo que no basta |
|---|---|---|
| «Se ve bien» | Tira de fotogramas mirada por ti, o la persona | Leer el código |
| «Dura 300 ms con esta curva» | `track` o `inventory` | El número escrito en el CSS |
| «No salta al interrumpir» | `track` con la interrupción y `jumps` vacío | Haberla visto terminar una vez |
| «El contenido siempre aparece» | `qa` en los tres modos | Una captura de arriba |
| «Es más ligera que antes» | `perf` antes y después, mismas condiciones | Haber cambiado `left` por `transform` |
| «Va a 60 fps en un móvil medio» | Medición en ese móvil | Headless, emulación o CPU ralentizada |
| «Funciona en Safari» | Safari | WebKit de Playwright, que solo orienta |
| «No deja residuos» | `leak` estable en dos tandas | Que exista una función de limpieza |

## Recorrido estándar

`P` es `node …/scripts/motion_probe.mjs` con la ruta completa que da `SKILL.md`, ejecutado desde el proyecto.

1. `P qa URL` y abre las capturas que deja.
2. `P film URL --load --ms 2500` para la entrada; `P film URL --do "…" --focus "SEL"` para cada interacción importante. **Abre la imagen.** Si la página cuenta algo con el scroll, `P film URL --do "scroll:700;wait:150;scroll:700;wait:150;scroll:700" --frames 16`, y otra vez con `--viewport 390x844`: `--load` no enseña nada de eso y `qa` no detecta una figura que llega tarde.
3. Interrupción: `P track URL --do "click:X;wait:100;click:X" --sel "PANEL"`. `jumps` debe estar vacío y el estado final ser el de la última orden. `toggles` lista cuándo aparece o desaparece la caja (`display`, `popover`, `dialog`): un «desaparece» tras la última apertura es el fallo.
4. La primera vez cuenta aparte: prueba la interacción nada más cargar y otra vez después. Pulsaciones rápidas: `--do "click:X;click:X;click:X;click:X;click:X"`.
5. Móvil: los mismos pasos con `--viewport 390x844`.
6. Movimiento reducido: `--reduced`. Comprueba contenido y estado final, no solo que haya menos movimiento.
7. Si crea objetos o hay rutas: `P leak`.
8. A mano, si hay navegador: teclado, zoom al 200 %, cambiar el tamaño a mitad, volver atrás y pestaña oculta unos segundos.

En un encargo pequeño bastan el 2 y el 3.

La sonda usa el Playwright del proyecto o de uno cercano; con `--pw DIR` o la variable `MOTION_PROBE_PW` se le indica otro. Con sesión iniciada o datos reales, usa el navegador conectado a la sesión de la persona, si lo hay, y no guardes capturas con datos personales.

## Qué mirar en la tira

- ¿Alguien que solo viera la tira deduciría la tesis? Si no, está en el texto y no en el movimiento.
- ¿Hay un punto de atención en cada fotograma, o dos?
- ¿Algún fotograma intermedio es feo por sí solo: texto cortado, capas que asoman, elementos superpuestos?
- Letras con descendente (g, p, q) dentro de máscaras.
- Bordes y huecos durante el parallax.
- El primer fotograma: ¿destello del estado final? El último: ¿coincide con el reposo?
- El estado con movimiento reducido: ¿parece una página terminada?

## Resultado

| Veredicto | Significa |
|---|---|
| PASS | Se ejecutó y cumple. Se adjunta el dato o la imagen |
| FAIL | Se ejecutó y no cumple |
| REVIEW | Se ha visto, pero depende del criterio de una persona |
| PENDING | No se ha ejecutado, y por qué |

Un PENDING honesto vale más que un PASS supuesto. Cierra siempre con lo que falta por ver, normalmente un iPhone, un Android modesto y a alguien que no haya hecho la animación.

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| La captura muestra el final de todo | `toHaveScreenshot` termina las animaciones por defecto | `animations: 'allow'` y pausar con `currentTime` |
| `page.clock` no para el CSS | Solo controla temporizadores, rAF y fechas | Pausa con `document.getAnimations()` |
| WebGL lentísimo en CI | SwiftShader dibuja por CPU | `channel: 'chromium'`, y no cites esos fps |
| Contraste fallido en axe | Se midió a mitad de un fundido | Espera al final |
| axe en verde | No revisa movimiento, salvo `blink` y `marquee` | Compruébalo tú |

## Pruebas que se quedan en el proyecto

Si el proyecto ya tiene Playwright y la animación es crítica, deja una prueba que falle si se rompe: estado final tras interrumpir, contenido visible con `reducedMotion: 'reduce'` y ausencia de elementos invisibles que capturen clics. Las comparaciones de píxeles a mitad de animación son frágiles y rara vez compensan.

## Cómo comprobarlo

Antes de fiarte de una comprobación, rómpela: vuelve a poner el fallo y mira si la detecta.
