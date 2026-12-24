# Resultados

Diciembre de 2026. Se cuenta lo que se ejecutó, también donde la skill no gana.

## Resumen

| | Casos |
|---|---|
| Definidos | 20 |
| Ejecutados | {{EJECUTADOS}} |
| Superados con la skill | {{SUPERADOS}} |
| Pendientes | {{PENDIENTES}} |

## Cómo se hizo

- Cada encargo se dio dos veces a agentes limpios, con el mismo mensaje y la misma carpeta de partida: uno sin la skill y otro con ella (sin la carpeta `evals/`, para que no viera los criterios).
- Otro agente puntuó las dos entregas con [la rúbrica](quality-rubric.md), sin saber cuál era cuál y ejecutando las páginas.
- Una sola ejecución por caso y versión. Con tan pocas muestras, una diferencia de dos o tres puntos no significa nada.
- El anonimato es imperfecto: la skill hace escribir PASS y PENDING en la respuesta, y un evaluador atento podría deducirlo.
- Los agentes de control tenían las instrucciones globales y las otras skills del equipo donde se probó. No se comparó con un agente sin nada.

## Ronda 1: modelo grande (Opus 5.6)

| Caso | Modo | Sin skill | Con skill | Preferida | Por qué |
|---|---|---|---|---|---|
| `avisos-interrupcion` | FIX | 83,3 | 84,4 | Con, por muy poco | Mismo arreglo; informe más comprobable |
| `hero-observatorio` | CREATE | 78 | 82 | Con, por solidez | La versión sin skill era **más bonita** (19 frente a 16 en dirección visual), pero perdía fotogramas y no atendía el cambio a movimiento reducido |
| `recrear-reparto` | RECREATE | 80 | 85 | Con | Recreó también el remate y dio variante reducida y móvil; a cambio añadió un dibujo que nadie pidió |
| `tienda-rendimiento` | OPTIMIZE | 81 | 86 | Con, por poco | Menos trabajo por fotograma y cifras que se reproducen mejor |
| **Media** | | **80,6** | **84,4** | | |

Lectura: un modelo grande ya resuelve bien estos encargos. La skill suma en accesibilidad, coste y pruebas, y en esta ronda restaba ambición visual.

### Qué se cambió después

- La regla de «un momento principal» se leía como «un gesto pequeño». Ahora dice que la contención va en el número de gestos y no en la escena, y [motion-direction](../references/motion-direction.md) enseña a componer antes de animar.
- En RECREATE, un elemento de la referencia que el proyecto no tiene se propone; no se deja puesto.

{{RONDA2}}
