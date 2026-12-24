# Diagnóstico: la cesta de la huerta

`before.html` parece correcta si abres el panel una vez, en un portátil y con ratón. Las quejas reales eran: «a veces el panel se cierra solo», «en el móvil faltan fincas», «la cesta ya no me sigue» y «va a tirones».

| # | Síntoma | Cómo se reproduce | Causa | Arreglo mínimo | Medido antes → después |
|---|---|---|---|---|---|
| 1 | El panel recién abierto desaparece | Abrir, Escape, volver a abrir a los 200 ms | `setTimeout(500)` del cierre sigue vivo y oculta el panel ya reabierto | El estado vive en una clase y `visibility` se transiciona con retardo; no hay temporizador que cancelar | Oculto a los 1182 ms → sigue abierto |
| 2 | En móvil faltan productos | Recorrer la página a 390 px | `threshold: 0.6` en secciones más altas que la pantalla: nunca se ve el 60 % | Umbral 0 con `rootMargin`; solo se oculta lo que está fuera de la primera pantalla, y desde JS | 63 elementos ocultos → 0 |
| 3 | El resumen no se queda fijo | Bajar 810 px | `overflow-x: hidden` crea un contenedor de scroll y `sticky` se ancla a él | `overflow-x: clip` | y = -828 → y = 24 |
| 4 | El hover deja de funcionar tras añadir | Añadir, salir y volver a entrar | Dos escritores en `transform`: el `scale(1)` en línea gana para siempre a la regla `:hover` | `translate` para el hover y `element.animate({ scale })` para la confirmación | desplazamiento 0 px → 6 px |
| 5 | El panel entra a tirones | Abrir con CPU lenta | `transition: all` sobre `left`: layout en cada fotograma, y `ease-in` hace que parezca que no responde | `transform` con curva de salida, 320 ms al entrar y 200 al salir | propiedad animada `left` (layout) → `transform` |
| 6 | La página se vuelve pesada con el uso | Abrir y cerrar 8 veces | Un `keydown` nuevo en `document` por cada apertura | Un único listener registrado una vez | 18 → 22 → 26 listeners, frente a 17 estable |

Además, `* { transition: none !important }` como única respuesta a movimiento reducido dejaba el panel 500 ms fuera de sitio al cerrar y eliminaba también los fundidos que sí ayudan. Ahora el panel aparece con un fundido de 150 ms sin desplazarse. De paso, el foco entra en el panel y vuelve al botón.

## Qué no se tocó

Diseño, textos, estructura HTML, colores y distancias. No se añadió ninguna librería: ninguno de los seis fallos venía de que faltara una.

## Repetir las mediciones

```bash
node ../../scripts/motion_probe.mjs qa before.html
node ../../scripts/motion_probe.mjs film before.html --do "click:#open;wait:600;key:Escape;wait:200;eval:document.getElementById('open').click()" --ms 900
node ../../scripts/motion_probe.mjs track before.html --do "scroll:900" --sel ".summary"
node ../../scripts/motion_probe.mjs inventory before.html --do "click:#open"
node ../../scripts/motion_probe.mjs leak before.html --do "click:#open;wait:560;click:#close;wait:560" --repeat 4
```

Medido en Chromium 161 sobre Windows 11 (diciembre de 2026). No se ha comprobado en Safari ni en un teléfono real.
