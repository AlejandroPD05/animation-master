# Evaluaciones

Veinte casos de resultado (`cases.jsonl`), veinte consultas de activación (`triggers.json`), nueve proyectos pequeños con defectos plantados (`fixtures/`) y una rúbrica de 100 puntos.

Escribir un caso no es superarlo. Cada caso tiene uno de estos estados, y se anota en [RESULTS.md](RESULTS.md):

- **Definido**: está escrito.
- **Ejecutado**: un agente limpio lo ha intentado y se ha guardado el resultado.
- **Superado** o **fallido**: alguien distinto de quien lo ejecutó lo ha puntuado con evidencia.
- **Pendiente**: falta ejecutarlo o puntuarlo.

## Ejecutar un caso

1. Copia el `fixture` a una carpeta temporal con un nombre neutro (`web-1`): el original delata el defecto. No trabajes nunca sobre el original.
2. Instala una copia de la skill **sin `evals/`**: aquí están las respuestas.
3. Abre un agente sin contexto previo, dale solo el campo `prompt` y la carpeta, y deja que termine.
4. Repite sin la skill, con el mismo modelo. Sin esa comparación no se sabe si la skill aporta algo.
5. Puntúa con [quality-rubric.md](quality-rubric.md). Quien puntúa ejecuta la página y no se fía del informe del agente.

Los casos sin `fixture` son de criterio: el campo `context` se añade al mensaje.

Las consultas de activación usan el formato de skill-creator (`query`, `should_trigger`) y se pueden pasar a su `run_eval.py`. La mitad son casos cercanos que **no** deben activar la skill.

## Campos de `cases.jsonl`

`id`, `mode`, `area`, `fixture`, `prompt`, `context`, `expected`, `acceptance` (se cumple o no, uno a uno) y `blocking` (uno solo suspende el caso).

## Añadir un caso

Que salga de un fallo real. Planta el defecto sin comentarios que lo delaten, comprueba con la sonda que falla de verdad y escribe criterios que otra persona pueda decidir mirando el resultado. Si el agente sin skill lo resuelve siempre, el caso no mide nada: endurécelo o bórralo.
