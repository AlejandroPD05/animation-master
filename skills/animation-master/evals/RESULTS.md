# Resultados

Diciembre de 2026. Se cuenta lo que se ejecutó, también donde la skill no gana.

## Resumen

| | Casos |
|---|---|
| Definidos | 20 |
| Ejecutados | 8 |
| Superados con la skill | 5 (2 a revisar, 1 fallido) |
| Pendientes | 12 |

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

## Ronda 2: skill corregida

Los dos primeros casos repiten el encargo con un agente nuevo y se comparan otra vez con la entrega de control de la ronda 1.

| Caso | Modelo | Sin skill | Con skill | Preferida | Por qué |
|---|---|---|---|---|---|
| `hero-observatorio` | Opus 5.6 | 78 | 81 | Con | La nota de dirección visual pasa de 16 a 18 y supera al control. Rehace más ilustración de la pedida |
| `recrear-reparto` | Opus 5.6 | 83 | 89 | Con | Traslada el remate sin copiar el sello; variantes reducida y móvil propias |
| `gsap-spa-fuga` | Haiku 5.5 | **86** | 69 | **Sin** | Con la skill midió mejor, pero cambió una coreografía que nadie pidió tocar |
| `panel-flota-calma` | Haiku 5.5 | 53 | 63 | Con | Fallan las dos: la de control deja un bucle; la otra afirma algo falso sobre el modo sin JavaScript |

Al leer los registros apareció la causa de fondo: **el modelo pequeño solo abría `SKILL.md`**, nunca las guías ni la sonda. Lo imprescindible se pasó a `SKILL.md`: guía obligatoria por modo, hacer fallar el original antes de reparar y las reglas de calma para producto.

## Ronda 3: modelo pequeño (Haiku 5.5), skill corregida otra vez

| Caso | Modo | Sin skill | Con skill | Veredicto con skill | Por qué |
|---|---|---|---|---|---|
| `gsap-spa-fuga` | FIX | 86,7 | 85,6 | Superado | Empate: el código es equivalente. **Preferida la de control**, por una frase confusa en el informe |
| `panel-flota-calma` | ENHANCE | 59 | 67 | Revisar | Sin bucles ni contadores y con filas que se deslizan al ordenar; salta unos 40 px si se interrumpe |
| `piscina-reducida` | FIX | 74,4 | 83,3 | Revisar | Las dos arreglan el fallo; ninguna da una variante reducida propia |
| `sin-dependencias` | CREATE | 44 | 53 | **Fallido** | Reconoce que CSS bastaba y aun así carga la librería que le pidieron |

`piscina-reducida` se hizo con la versión anterior a la última corrección. Ni siquiera con la guía obligatoria el modelo pequeño abrió las referencias.

## Conjunto

Tomando la última ejecución de cada caso: **78,7 con la skill y 73,7 sin ella**, y preferida en 7 de 8. Es una ventaja modesta, y optimista: cinco de esos ocho casos sirvieron para corregir la skill.

- Donde más aporta: movimiento reducido, móvil, no pasarse de coste y contar lo que no se ha probado.
- Donde no aporta: reparaciones que el modelo ya resuelve solo.
- Lo que cuesta: en la ronda 1, un 25 % más de tokens (538.000 frente a 429.000 en los cuatro casos).

Un defecto que nadie encontró en `gsap-spa-fuga`, ni con la skill ni sin ella: el disparador de las salas se crea antes que la sección fijada y salta 900 px antes de tiempo (medido: 332 en vez de 1232). Ahora está en [debugging-repair](../references/debugging-repair.md).

## Activación

| Prueba | Resultado |
|---|---|
| Preguntar a un agente qué skills cargaría en las 20 consultas de `triggers.json` | 20 de 20 correctas |
| Encargos reales sin nombrar la skill (Sonnet 5.6), primera descripción | **0 de 2** |
| Encargos reales sin nombrar la skill (Sonnet 5.6), descripción nueva | 3 de 3 |

Las dos últimas filas no son comparables. En el equipo de prueba había 230 skills y Claude Code recortaba la descripción de las que no se habían usado a unos 23 caracteres. En la segunda prueba los agentes recibieron además la descripción entera, porque la skill acababa de cambiar. **Con muchas skills instaladas y una sesión nueva, la activación automática no está comprobada**: llámala con `/animation-master` o cítala en tu `CLAUDE.md`.

## Pendiente

- Doce casos sin ejecutar: `acordeon-radio`, `motion-lista-taller`, `safari-popover`, `scroll-explicativo`, `responsive-galeria`, `svg-firma`, `rive-o-lottie`, `canvas-lluvia`, `migrar-aos`, `auditoria-tienda`, `convivencia-skills`, `sistema-tokens`.
- Repetir cada caso varias veces para conocer la dispersión.
- Safari, teléfonos reales y lectores de pantalla: ninguna prueba los incluye.
- Otros agentes compatibles con Agent Skills: solo se ha probado en Claude Code.
