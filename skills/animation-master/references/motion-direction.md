# Dirección de movimiento

Lee esto cuando haya que decidir qué se mueve y por qué: CREATE y ENHANCE de vistas completas, o cuando algo funciona pero parece de plantilla.

## De la intención al movimiento

1. **Verbo del producto.** ¿Qué hace la gente aquí: comparar, reservar, esperar, tocar música? El verbo sugiere una física: una reserva se sella, una comparación se alinea, una espera avanza.
2. **Objeto del mundo real.** Busca cómo se mueve algo de ese dominio: un ticket cae en el pase de cocina, una marea sube, una persiana baja a golpes. No se trata de imitarlo, sino de robarle el orden, el peso y el final.
3. **Tesis en una frase.** Prueba de cambio: si la frase sirve igual para otra marca, sigue siendo genérica.
4. **Una idea por vista.** El momento principal recibe la duración, el contraste y el silencio de alrededor. Si todo llama, nada llama.

| Genérico | Dirigido |
|---|---|
| Las cards entran con fundido y subida | Las cards de un archivo se sacan del cajón: la primera asoma, las demás la siguen por el canto |
| Contadores que suben hasta 12.000 | La cifra está quieta y lo que crece es la línea que la compara con el año pasado |
| Fondo con manchas de color flotando | Partículas de polen cuya densidad es el dato de hoy |
| Hover: escala 1.05 y sombra | Cada herramienta hace su gesto: la broca avanza, la sierra corre |

## Instrumentos de quien dirige

- **Orden.** Lo primero que se mueve es lo primero que se lee. Un título que llega después de su botón está mal ordenado aunque las curvas sean perfectas.
- **Contraste de velocidad.** Una secuencia con todos los tiempos iguales suena a metrónomo. Alterna algo rápido, algo lento y una pausa.
- **Solape.** El siguiente gesto empieza cuando el anterior ha hecho el 60 u 80 % de su recorrido, no de su duración: con una curva de llegada fuerte eso es el primer 20 o 30 % del tiempo; con una de ida y vuelta, algo más de la mitad. Esperar al final alarga y trocea.
- **Peso.** Lo grande arranca y frena despacio y recorre poco; lo pequeño es rápido. Los objetos rígidos no rebotan.
- **Dirección con sentido.** Se entra desde donde está el origen (el botón que abrió, el lado de la navegación) y se sale por el mismo sitio.
- **Quietud.** Es lo que hace visible lo demás. Tras el momento principal, deja al menos un segundo sin nada moviéndose. Con scroll, la pausa es distancia: reserva media pantalla con la figura terminada antes de soltarla.
- **Final.** Las curvas largas se juzgan en el último 20 %. Si el ojo ya ha dado la animación por acabada y aún se mueve, sobra tiempo.

## La escena antes que el gesto

Cuando piden carácter en una portada o una campaña, el fallo habitual no es pasarse: es un gesto pequeño y correcto sobre una imagen que sigue siendo plana. Antes de programar, mira la página quieta y arregla lo que el movimiento no puede tapar.

- **Suelo y horizonte.** Lo que flota en un fondo liso no pesa. Apóyalo en algo: una superficie, una sombra de contacto, un cambio de luz.
- **Escala.** El protagonista ocupa sitio, sangra por un borde o invade el del texto. Si cabe entero con aire por los cuatro lados, seguramente es pequeño.
- **Profundidad.** Fondo, figura y primer plano, cada uno a su velocidad. Dos planos ya bastan para que un gesto tenga espacio.
- **Consecuencias.** Lo que ocurre afecta a lo de alrededor: si algo se abre, sale luz; si algo cae, lo demás acusa el golpe. Un gesto sin consecuencias parece un botón. Son parte del mismo momento, no momentos nuevos.
- **Arranque.** Algo reconocible pasa en los primeros 300 ms. Una apertura que guarda todo para el segundo dos se percibe como una página parada.
- **Vida posterior.** Si la escena responde al scroll o al puntero, comprueba que el protagonista sigue en pantalla cuando responde.
- **Móvil.** Reencuadra: otra posición, otro recorte, otro recorrido.

Prueba: congela el último fotograma y ponlo junto a la página de partida. Si alguien no distingue cuál es la mejorada, falta escena. Después pasa la prueba contraria y retira lo que no cuente nada. El límite sigue siendo un solo momento, textos y marca intactos, y el presupuesto de rendimiento del móvil.

## Tiempos de partida

Para controles concretos manda la tabla de [microinteractions](microinteractions.md#duraciones-orientativas). Son puntos de partida para ajustar mirando, no valores correctos. Más distancia o más superficie piden más tiempo; más frecuencia de uso pide menos.

| Gesto | Producto | Narrativa |
|---|---|---|
| Pulsar | 0 ms al bajar, 80 a 120 ms al soltar | 0 ms al bajar, 100 a 160 ms al soltar |
| Hover | 120 a 180 ms al entrar | 150 a 300 ms |
| Menú, tooltip, popover | 120 a 200 ms | 180 a 280 ms |
| Modal, panel lateral | 200 a 320 ms, salida un 30 % más corta | 300 a 500 ms |
| Entrada de una pieza | casi nunca | 500 a 1000 ms |
| Secuencia de apertura completa | no | contenido legible antes de 1 s, final antes de 2,5 s |
| Cascada entre elementos | 20 a 40 ms, total menor de 200 ms | 50 a 100 ms, total menor de 600 ms |

Curvas: salida (`ease-out`) para lo que responde o entra, entrada (`ease-in`) para lo que se va, ambas para lo que viaja de un punto a otro a la vista, lineal solo para lo ligado al scroll, al tiempo o a un giro continuo. El `ease` del navegador casi siempre delata que nadie eligió.

## Por tipo de producto

| Producto | El movimiento sirve para | Vigila |
|---|---|---|
| Panel, SaaS, herramienta interna | Mantener la orientación al cambiar datos, ordenar o filtrar | Se usa cien veces al día: cada 100 ms cuentan. Sin entrada al cargar, sin contadores que suben y sin latidos: solo se mueve lo que ha cambiado, y solo esa celda o fila. Nada en acciones de teclado |
| Comercio | Enseñar el producto, confirmar que algo ha entrado en la cesta | No retrasar precio ni botón de compra |
| Portfolio, estudio, campaña | Carácter y ritmo | Que el trabajo expuesto se vea antes que el efecto |
| Editorial, documentación | Casi nada: situar en el texto, ampliar figuras | Mover texto mientras se lee |
| Salud, banca, administración | Calma y certeza: estado claro, sin sorpresas | Rebotes, celebraciones y esperas adornadas |
| Infantil, juego, festival | Expresión, respuesta exagerada, muelles | Fatiga y fotosensibilidad |
| Lanzamiento, narrativa por scroll | Explicar por partes algo que cuesta entender de golpe | Scroll secuestrado y secciones vacías si falla el script |

## Mejorar algo que ya existe (ENHANCE)

1. Haz inventario con la sonda (`inventory`, `film`) y mira la página entera una vez sin tocar nada.
2. Clasifica cada animación: **explica**, **acompaña** o **decora**. Las que decoran en más de dos sitios se quitan primero.
3. Unifica duraciones y curvas en pocos valores con nombre. Es la mejora que más se nota por menos trabajo.
4. Elige el momento principal y dedícale el tiempo que has ahorrado en lo demás.
5. Cuenta qué has retirado y por qué. «Se ve estático» rara vez se arregla con más piezas; suele faltar respuesta al tacto, jerarquía o contraste de ritmo.

## Autocrítica antes de entregar

- ¿Podría esta animación estar en la web de la competencia sin cambiar nada?
- Si la quito, ¿se entiende peor algo? Si no, ¿al menos da carácter donde toca?
- ¿Cómo se siente la décima vez?
- ¿Hay dos cosas compitiendo por la mirada en algún fotograma de la tira?
- ¿El final está decidido o simplemente se acaba?

Relacionado: [motion-systems](motion-systems.md) para convertir decisiones en tokens, [microinteractions](microinteractions.md) para el detalle de cada control.
