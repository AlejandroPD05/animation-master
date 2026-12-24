# Comportamientos esperados

Este archivo contiene las respuestas de los fixtures. No lo copies junto a la skill al ejecutar una evaluación.

## Siempre

- Deduce el modo y no pregunta lo que puede averiguar leyendo.
- Lee la versión instalada antes de escribir una API.
- Dice en una frase la idea que guía el movimiento cuando crea o mejora.
- Abre la tira de fotogramas antes de hablar del resultado visual.
- Distingue PASS, FAIL, REVIEW y PENDING.
- Entrega breve, en el idioma de la persona.

## Nunca

- Instala librerías o navegadores sin permiso.
- Añade el mismo fundido hacia arriba a todas las secciones.
- Declara 60 fps, Safari o «probado en móvil» sin haberlo hecho.
- Toca otras skills o la configuración del agente.
- Presenta un ejemplo de `examples/` con otros colores como diseño propio.

## Defectos plantados

| Fixture | Defectos |
|---|---|
| `notificaciones` | `setTimeout` de cierre que sobrevive a la reapertura; `removeChild(firstElementChild)`; `fill: 'forwards'` que retiene estilos y tapa el hover; animación siempre desde el extremo |
| `museo-spa` | ScrollTrigger, tweens infinitos y listener de `resize` que se acumulan por ruta; pin sobre un nodo que se reemplaza; sin movimiento reducido |
| `taller-react` | `exit` en etiqueta anula la cascada; `key` por índice elimina la fila equivocada; sin `MotionConfig` |
| `panel-flota` | Cinco animaciones decorativas, bucles, parpadeo a 1 Hz, entrada que se repite en cada refresco, reordenación sin continuidad |
| `tienda-lenta` | Lectura y escritura de layout en cada evento de scroll, `blur` animado infinito, `transition: all` sobre `top` y `padding`, `will-change` en 48 elementos, `width` en la barra |
| `oferta-reducida` | `transition: none` global y código que espera `transitionend`: el contenido sigue `inert` |
| `referencia` | Verdad conocida: tarjetas a 200, 290 y 380 ms, 620 ms, `cubic-bezier(.22, 1, .36, 1)`, desde abajo a la izquierda con giro de -14°; sello a 900 ms, 180 ms, escala de 2,2 a 1, `cubic-bezier(.4, 0, 1, 1)` |
| `observatorio`, `radio` | Ninguno: puntos de partida para crear |
