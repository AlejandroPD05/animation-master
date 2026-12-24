# Sistema de movimiento

Lee esto cuando haya que unificar animaciones dispersas, definir tokens o diseñar el movimiento de un producto completo.

## Empezar por lo que hay

`motion_scan.py` cuenta duraciones y curvas en uso. Diecinueve duraciones distintas no son riqueza: son decisiones sin tomar. Agrúpalas por función, elige un valor por grupo y migra. El sistema sale de ahí, no de una escala teórica.

## Tokens

Nombra por función, no por valor. `--motion-fast` obliga a preguntarse «¿rápido para qué?»; `--motion-respond` lo contesta.

```css
:root {
  /* duración */
  --motion-respond: 120ms;   /* soltar, marcar, hover; al bajar, 0 ms */
  --motion-reveal: 200ms;    /* menús, tooltips, avisos */
  --motion-move: 320ms;      /* paneles, cambios de posición */
  --motion-tell: 800ms;      /* solo narrativa */
  /* curva */
  --ease-arrive: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-leave: cubic-bezier(0.4, 0, 1, 1);
  --ease-travel: cubic-bezier(0.65, 0, 0.35, 1);
  /* espacio y ritmo */
  --motion-near: 8px;
  --motion-far: 24px;
  --motion-step: 35ms;
}
@media (prefers-reduced-motion: reduce) {
  :root { --motion-near: 0px; --motion-far: 0px; --motion-step: 0ms; --motion-move: 150ms; --motion-tell: 200ms; }
}
```

Poner a cero las **distancias** en lugar de las duraciones conserva los fundidos, los eventos `transitionend` y el estado final. No cubre parallax, bucles ni escalas: esos se tratan aparte ([accessibility-responsive](accessibility-responsive.md)).

Las curvas de arriba son un ejemplo de estructura. Elige las del proyecto: una marca seca y precisa no usa la misma llegada que una juguetona.

### Muelles

Defínelos por duración percibida y rebote, que se pueden conversar, y no por rigidez y amortiguación. `node scripts/easing.mjs spring --duration .5 --bounce .2` da el `linear()` para CSS y los parámetros físicos equivalentes para Motion o código propio, de modo que las dos versiones coincidan.

### Compartirlos con JS

Una sola fuente. Lo más simple es leer las variables al iniciar:

```js
const css = getComputedStyle(document.documentElement);
const ms = (name) => parseFloat(css.getPropertyValue(name)) * (css.getPropertyValue(name).trim().endsWith('ms') ? 1 : 1000);
```

El sufijo se comprueba porque algunos minificadores convierten `200ms` en `.2s`. Con build y TypeScript, un módulo que exporta los valores y genera el CSS también vale. Lo que no vale son dos listas a mano.

## Patrones, no solo valores

Un sistema útil responde a preguntas de uso. Documenta de seis a diez, cada uno con disparo, token, versión reducida y ejemplo vivo:

| Patrón | Regla |
|---|---|
| Aparece sobre la página | `reveal` + `arrive` al entrar; `respond` + `leave` al salir; nace de su disparador |
| Cambia de sitio | `move` + `travel`; solo si el recorrido ayuda a seguirlo |
| Entra en una lista | La nueva se distingue; las demás se apartan |
| Se elimina | Se va antes de que el hueco se cierre, o a la vez |
| Espera | Nada antes de 200 ms; después, indicador; progreso real si se conoce |
| Error | Color y texto primero; el movimiento, si lo hay, una vez |
| Momento de marca | Uno por flujo, documentado como excepción |

Y qué **no** se anima en este producto. Es la parte que más discusiones ahorra.

## Implantar en un proyecto existente

1. Censo y agrupación.
2. Tokens nuevos, sin borrar nada.
3. Migrar por componente, empezando por los compartidos. Un cambio de 180 a 200 ms no necesita debate; uno de 600 a 200 se enseña.
4. Regla de lint o búsqueda en CI para duraciones sueltas nuevas.
5. Borrar lo viejo cuando el censo dé cero usos.

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| Nadie usa los tokens | Hay doce y se parecen | Cuatro duraciones, tres curvas |
| `calc(var(--motion-step) * var(--i))` da un retraso enorme al final | La cascada no tiene techo | `min(var(--i), 6)` |
| Un componente ignora el modo reducido | Distancias escritas en JS | Misma fuente de tokens |
| Todo se siente igual | El sistema solo tiene una velocidad | Diferencia por función y deja sitio para el momento de marca |

## Cómo comprobarlo

Vuelve a pasar `motion_scan.py`: el número de duraciones y curvas distintas tiene que bajar. Graba con `film` tres componentes distintos y comprueba que parecen de la misma casa.
