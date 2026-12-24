# Auditoría y migración

Lee esto cuando pidan revisar sin tocar (AUDIT) o cambiar de técnica o de versión (MIGRATE).

## AUDIT

No edita. Tampoco «arregla de paso».

1. Acota: qué páginas, qué dispositivos y qué preocupa a quien lo pide.
2. `motion_scan.py` y `motion_probe.mjs qa` en las rutas principales; `film` de los momentos que definen la página. Con `--out` a una carpeta temporal, para no dejar nada en el proyecto.
3. Lee el código de cada indicio. Descarta los falsos positivos y no los cuentes.
4. Puntúa con cinco preguntas: ¿tiene sentido?, ¿es robusta?, ¿va ligera?, ¿la puede usar todo el mundo?, ¿se puede mantener?

| Gravedad | Criterio |
|---|---|
| Bloqueante | Contenido que no aparece, acción imposible, riesgo fotosensible, foco atrapado |
| Alta | Salto o tirón visible en uso normal, movimiento reducido ignorado, fuga que crece |
| Media | Incoherencia de tiempos, móvil descuidado, coste innecesario |
| Baja | Preferencia o mantenimiento |

```
Resumen: 2 o 3 frases y la recomendación principal.
Revisado: N de M vistas, con qué y dónde. Sin revisar: …
[Alta] Título del hallazgo
  Dónde: archivo:línea
  Qué pasa: lo que nota quien usa la web, y cómo reproducirlo
  Causa: …
  Evidencia: medición, tira de fotogramas o lectura de código
  Propuesta: cambio mínimo, y esfuerzo
Lo que está bien y no hay que tocar.
```

Diez hallazgos ordenados sirven más que cuarenta. Si hay un patrón repetido, es un hallazgo con varias ubicaciones.

## MIGRATE

Migrar por moda no es un motivo. Los buenos: librería abandonada, peso medido en la ruta crítica, dos motores solapados, una versión nueva que rompe, o una capacidad que falta.

1. **Inventario de comportamiento**, no de código: qué se mueve, con qué tiempos y curvas, cómo se interrumpe, qué hace en móvil y con movimiento reducido. Guarda `film` y `track` de cada pieza: son la referencia.
2. **Tabla de equivalencias** y lista de lo que no tiene equivalente. Decide esto antes de empezar.
3. Migra una pieza representativa, compárala y enseña el resultado si algo se ve distinto.
4. El resto, por lotes que dejen el proyecto funcionando.
5. Retira la dependencia y busca restos: imports, tipos, clases, CSS y configuración.
6. Compara el peso de la ruta antes y después.

| Cambio | Cuidado con |
|---|---|
| GSAP → CSS o WAAPI | `power3.out` y compañía son curvas conocidas, pero `elastic` y `bounce` necesitan `linear()`. Se pierde `overwrite` |
| ScrollTrigger → `animation-timeline` | `scrub` con inercia no existe; `once` y callbacks, tampoco. El arranque y el final se expresan en rangos |
| jQuery → lo que sea | `slideDown` y colas; animaban altura |
| Framer Motion → `motion` | Cambia el import; revisa versión por versión lo que afecte ([motion-and-frameworks](motion-and-frameworks.md)) |
| `@angular/animations` → nativo | `animate.enter` y `animate.leave`; los `trigger` con estados intermedios se rehacen con clases |
| Lottie → SVG con CSS | Solo si son pocas capas y nadie seguirá editando en After Effects |
| AOS y similares → propio | Suelen ocultar por CSS: el contenido desaparece si falla el script |

La migración termina cuando la librería vieja ya no está. Tener las dos «de momento» es la peor de las tres opciones.

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| Auditoría llena de ruido | Se volcó la salida del escáner | Cada hallazgo, confirmado |
| «Queda igual», pero se nota | Se compararon duraciones y no curvas | `track` contra `track` |
| Migración eterna | Se rediseñó a la vez | Primero paridad, luego mejoras |

## Cómo comprobarlo

En AUDIT, otra persona reproduce cada hallazgo con lo que has escrito. En MIGRATE, las tiras de antes y después coinciden y una búsqueda literal del nombre de la librería, sin `node_modules` (`grep -rniE "aos|data-aos"`), no devuelve nada: imports, `import()`, etiquetas de CDN, clases y configuración. `motion_scan.py` no ve todo eso.
