# Plano y recreación de referencias

Lee esto cuando haya un vídeo, GIF, URL o captura que recrear, o cuando la secuencia tenga más de tres piezas y convenga fijarla antes de programar.

## Plano

```
Objetivo:      qué debe entenderse
Elementos:     quién se mueve y quién no
Disparo:       carga | scroll | acción | cambio de dato
Secuencia:     t inicio, duración, propiedad, de, a, curva, solape
Estados:       reposo, en curso, final, invertido, error
Interrupción:  qué pasa si se repite, invierte o abandona a la mitad
Móvil:         qué cambia (no «lo mismo más pequeño»)
Reducido:      qué se quita, qué se sustituye
Tecnología:    y por qué no la más simple
Aceptación:    3 a 5 comprobaciones observables
```

Una buena comprobación se puede ejecutar: «al cerrar a los 120 ms el panel vuelve desde donde estaba, sin salto mayor de 20 px». «Que quede fluido» no es una comprobación.

## Recrear una referencia

### 1. Conseguir la mejor fuente

De más a menos precisa: página viva, vídeo a 60 fps, GIF, varias capturas, una captura. Con una sola imagen no se conoce el movimiento: se propone y se dice que es una propuesta.

- **Página viva**: léela, no la filmes. `motion_probe.mjs inventory URL --load` lista animaciones con keyframes, duración y curva exactas; `track --sel` mide las que mueve una librería. GSAP, Lottie, Rive y canvas no aparecen en `inventory`: usa `track` o `film`.
- **Vídeo o GIF**: `node scripts/video_motion.mjs sheet ref.mp4` para verlo entero, `energy` para localizar tiempos y pausas, `track --box x,y,w,h` para la trayectoria de un elemento. Trabaja con marcas de tiempo reales; muchas grabaciones tienen fotogramas de duración variable.

### 2. Analizar

Recorre la referencia en este orden y anota solo lo que cambie la réplica:

1. Qué comunica y en qué momento de la página ocurre.
2. Elementos que se mueven, y los que están quietos a propósito.
3. Disparo.
4. Orden y solapes.
5. Duración de cada pieza, en ms.
6. Curva de cada pieza.
7. Distancia recorrida, en proporción al elemento o a la pantalla.
8. Origen de las transformaciones.
9. Opacidad, máscara o recorte: cómo aparece de verdad.
10. Profundidad: capas y velocidades relativas.
11. Respuesta al puntero, al scroll y a la inercia.
12. Bucles y pausas.
13. Salida e interrupción.
14. Qué hace en móvil.
15. Tecnología probable, como hipótesis.
16. Qué la hace especial: normalmente una sola cosa, y es la que hay que acertar.

### 3. Medir con honestidad

- Un ajuste de curva da un rango, no una verdad. Varias curvas distintas en números son iguales a la vista: redondea al token o a la curva con nombre más cercana.
- Una transición de 200 ms a 30 fps tiene seis fotogramas. Di «unos 200 ms con salida suave» y no des decimales.
- Si rebota o se pasa de largo, ajusta un muelle, no un Bézier: `node scripts/easing.mjs fit muestras.csv`.
- Distingue en el plano lo **medido**, lo **deducido** y lo **inventado**.

### 4. Trasladar, no copiar

Se conservan los principios: orden, ritmo, peso, relación entre capas. Se cambian contenido, forma, color, tipografía y recursos, que son los del proyecto. No se copian código, imágenes, fuentes ni marca de la referencia. Si la persona pide una copia exacta de algo ajeno, recrea el comportamiento con recursos propios y dilo.

Si un gesto lo hace una pieza que el proyecto no tiene (un sello, una mancha de color), dáselo a algo que ya esté en la página: el borde, el fondo, un dato. Añadir una pieza que se queda para siempre es diseño nuevo: proponlo en la entrega y no lo dejes puesto.

Si la referencia hace algo mal (secuestra el scroll, marea, no se lee en móvil), la réplica lo corrige y la entrega lo menciona.

### 5. Comparar

Tira de fotogramas de la referencia y de la réplica en los mismos instantes: 0, 25, 50, 75 y 100 %. Compara `track` con `track`. Anota las diferencias que quedan y si son a propósito.

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| La réplica es correcta y se siente lenta | La cola de la curva se tomó por parte de la duración | Ajusta inicio y duración a la vez (`easing.mjs fit` lo hace) |
| Los tiempos no cuadran con el vídeo | Fotogramas de duración variable leídos como 60 fps | `video_motion.mjs`, que usa marcas de tiempo |
| Se parece pero no emociona | Se copió la forma y no el contraste de ritmo | Vuelve al punto 16 |
| `inventory` sale vacío en una página que se mueve | La mueve una librería por rAF, o ya terminó | `--load`, `track` o `film` |

## Cómo comprobarlo

`film` de ambas y las dos hojas a la vista. El ajuste numérico acompaña, pero la decisión se toma mirando.
