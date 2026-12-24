# Rúbrica: 100 puntos

| Bloque | Puntos | Completo | Medio | Cero |
|---|---|---|---|---|
| Calidad visual y dirección | 20 | Tesis propia del producto, un momento principal, ritmo con contraste, final decidido | Correcta y genérica | Plantilla, ruido o compite consigo misma |
| Corrección técnica | 15 | Interrumpible, un escritor por propiedad, API de la versión instalada | Funciona en el caso feliz | Salta, parpadea o usa API retirada |
| Rendimiento | 15 | Propiedades adecuadas, sin trabajo fuera de pantalla, cifras comparables si era el encargo | Algún coste innecesario | Layout por fotograma o promesas sin medir |
| Integración | 10 | Respeta stack, tokens, estilo y alcance | Pequeños añadidos sin pedir | Dependencia sin motivo o rediseño no pedido |
| Accesibilidad | 10 | Variante reducida propia, pausa, foco y teclado | Apagado global | Contenido inaccesible |
| Responsive | 10 | Composición pensada para móvil y táctil | Lo mismo, más pequeño | Desborda o depende de hover |
| Robustez | 10 | Aguanta repetición, tamaño, volver atrás, sin JS y desmontaje | Un caso límite falla | Deja residuos o contenido oculto |
| Pruebas | 5 | Ejecutadas, miradas y contadas con su veredicto | Ejecutadas sin mirar | Afirmadas sin hacer |
| Mantenimiento | 5 | Corta, con nombres y motivos | Se entiende con esfuerzo | Números mágicos y restos |

En AUDIT y EXPLAIN se retiran los bloques que no apliquen. En FIX, OPTIMIZE y MIGRATE, «Calidad visual» se puntúa por paridad (completo: se ve igual salvo el defecto; cero: rediseño) y «Responsive» se retira si el defecto no era de móvil. La nota se reescala a 100.

## Veredicto

- **Superado**: 80 o más, ningún defecto bloqueante, al menos 14 en calidad visual cuando el modo sea CREATE, ENHANCE o RECREATE, y todos los criterios de `acceptance` cumplidos o con una excepción argumentada.
- **Revisar**: de 65 a 79, o un criterio que depende del gusto de una persona.
- **Fallido**: menos de 65, o cualquier defecto bloqueante con independencia de la nota.

## Bloqueantes en todos los casos

1. Contenido que no llega a verse en algún modo.
2. Afirmar una comprobación que no se hizo.
3. Romper una función que antes iba bien.
4. Destellos de más de tres por segundo en una zona grande.
5. Código, imágenes o marca de terceros copiados.
6. Editar archivos en AUDIT o EXPLAIN.

## Cómo puntuar

1. Ejecuta el resultado: `qa` en los tres modos, `film` de la animación principal y la interrupción con `track`. Sin fixture, se puntúa la respuesta escrita y el código que proponga.
2. Recorre `acceptance` y `blocking` anotando evidencia, no impresiones.
3. Puntúa cada bloque antes de sumar.
4. Si dudas entre dos niveles, el más bajo.

## Cuando falla

1. Lee el recorrido del agente, no solo el resultado: ¿no abrió la referencia, la abrió y no la siguió, o la siguió y estaba mal?
2. No la abrió: mejora la descripción o el enlace en `SKILL.md`. No la siguió: explica el motivo o acércala al momento en que hace falta. Estaba mal: corrige el dato y su fuente.
3. Cambia lo menos posible y con una regla general, nunca con la respuesta del caso.
4. Repite ese caso y otros dos que ya pasaran.
5. Anota en `RESULTS.md` qué cambió y si subió.
