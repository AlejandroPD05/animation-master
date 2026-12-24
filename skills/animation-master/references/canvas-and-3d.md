# Canvas 2D, WebGL, WebGPU y 3D

Lee esto cuando el movimiento se dibuje en un `<canvas>`: partículas, fondos, escenas de Three.js, React Three Fiber o PixiJS.

Datos a diciembre de 2026. «Medido» significa Chromium 161 en un solo equipo con Windows 11, salvo que se indique otra cosa; WebKit no se ha medido.

Índice: [Antes de elegir canvas](#antes-de-elegir-canvas) · [Canvas 2D](#canvas-2d) · [Three.js r188](#threejs-r188) · [WebGPU](#webgpu) · [React Three Fiber v9](#react-three-fiber-v9) · [PixiJS v8](#pixijs-v8) · [Carga](#carga) · [Accesibilidad](#accesibilidad) · [Presupuestos](#presupuestos) · [Trampas](#trampas) · [Cómo comprobarlo](#cómo-comprobarlo)

## Antes de elegir canvas

Criterio propio. Usa DOM o SVG si los elementos se leen, se enfocan o se pulsan. Usa Canvas 2D para cientos de marcas sin semántica y PixiJS cuando haya muchos sprites con lotes y texturas. Usa 3D solo si rodear, abrir o iluminar el objeto aporta información; si bastan una foto o un vídeo, úsalos. La comparación general está en [technology-selection.md](technology-selection.md).

## Canvas 2D

Ejemplo completo con paso fijo, calidad adaptable, pausa y fotograma fijo para movimiento reducido: [pollen-field.html](../examples/canvas/pollen-field.html).

### Tamaño y DPR

Multiplicar el ancho CSS por `devicePixelRatio` produce moaré con escalas de 125 % o 150 % y con zoom. `device-pixel-content-box` da los píxeles exactos en Chrome 84 y Firefox 108. En Safari no existe y `observe()` lanza una excepción.

```js
export function observePixelSize(canvas, onSize, maxDpr = 2) {
  let w = 0, h = 0, mq;
  const ro = new ResizeObserver(([e]) => {
    const dpr = devicePixelRatio, css = e.contentBoxSize[0], box = e.devicePixelContentBoxSize?.[0];
    const exact = box && Math.abs(box.inlineSize - css.inlineSize * dpr) < 2;   // falso con DPR emulado
    const k = Math.min(1, maxDpr / dpr);
    const nw = Math.max(1, Math.round((exact ? box.inlineSize : css.inlineSize * dpr) * k));
    const nh = Math.max(1, Math.round((exact ? box.blockSize : css.blockSize * dpr) * k));
    if (nw !== w || nh !== h) onSize((w = nw), (h = nh), dpr * k);
  });
  const rearm = () => {   // un cambio solo de DPR no dispara la caja de respaldo
    ro.unobserve(canvas);
    try { ro.observe(canvas, { box: 'device-pixel-content-box' }); } catch { ro.observe(canvas); }
    mq?.removeEventListener('change', rearm);
    mq = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
    mq.addEventListener('change', rearm);
  };
  rearm();
  return () => { ro.disconnect(); mq.removeEventListener('change', rearm); };
}
```
- Guarda el tamaño en `onSize` y aplícalo al empezar el siguiente fotograma. El observer se ejecuta después de rAF y asignar `width` borra el canvas, así que hacerlo dentro produce un parpadeo.
- Cambiar el tamaño reinicia todo el contexto: vuelve a llamar a `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` y a fijar los estilos.
- Con el DPR emulado de Playwright (`deviceScaleFactor`), la caja exacta devuelve píxeles CSS sin escalar, en Chromium y en Firefox (medido). De ahí la comprobación `exact`. Con `--force-device-scale-factor` Chromium da el valor correcto.

### Bucle

```js
export function createLoop({ update, render, root, step = 1 / 120, maxDelta = 0.1 }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, once = 0, last = 0, acc = 0, visible = false;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);   // primero: así stop() también vale desde dentro
    acc += Math.min(maxDelta, last ? (now - last) / 1000 : 0); last = now;
    while (acc >= step) { update(step); acc -= step; }
    render(acc / step);   // mezcla el estado anterior y el actual con esta fracción
  };
  const invalidate = () => { if (!raf && !once) once = requestAnimationFrame(() => { once = 0; if (!raf) render(1); }); };
  const sync = () => {
    const go = visible && !document.hidden && !reduce.matches;
    if (go && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!go) { cancelAnimationFrame(raf); raf = 0; invalidate(); }
  };
  const io = new IntersectionObserver((es) => { visible = es.at(-1).isIntersecting; sync(); });
  io.observe(root); document.addEventListener('visibilitychange', sync); reduce.addEventListener('change', sync);
  const stop = () => {
    io.disconnect(); cancelAnimationFrame(raf); cancelAnimationFrame(once); raf = once = 0;
    document.removeEventListener('visibilitychange', sync); reduce.removeEventListener('change', sync);
  };
  return { invalidate, stop };   // llama a invalidate() también desde onSize
}
```
- `maxDelta` evita el salto al volver a la pestaña y la espiral de actualizaciones atrasadas.
- `lerp(a, b, 0.1)` por fotograma va el doble de rápido a 120 Hz. Usa `a += (b - a) * (1 - Math.exp(-k * dt))`.
- Usa el argumento de rAF: es igual para todos los callbacks del fotograma y `performance.now()` no lo es. Además, rAF se detiene en pestañas ocultas, pero no cuando el canvas sale de la pantalla. Por eso hace falta `IntersectionObserver`.

### OffscreenCanvas

Compensa cuando el hilo principal está ocupado con otra cosa; no abarata la GPU. El contexto 2D en worker funciona en Chrome 69, Firefox 105 y Safari 16.4; WebGL en worker pide Safari 17, que además no emite `contextlost` ahí. Tras `transferControlToOffscreen()`, pedir un contexto o transferir otra vez lanza `InvalidStateError` (medido). El doble montaje de React StrictMode lo provoca con un `<canvas>` en JSX: crea el canvas dentro del efecto y, en la limpieza, termina el worker y elimina el canvas (comprobado con React 19).

## Three.js r188

Fija la versión exacta y renueva las capturas de referencia al subirla: r187 cambió PMREM y r188 cambió la luz ambiente y hemisférica. Sube de diez en diez versiones, que es lo que duran los avisos. El paquete 0.188 ya no incluye `*.min.js`: un import map a `three.module.min.js` da 404 y el código debe pasar por un bundler.

| Código copiado | Ahora | Desde |
|---|---|---|
| `Clock` | `Timer`, en el núcleo: `update(timestamp)` una vez por fotograma y `connect(document)` para pestañas ocultas | r179, r183 |
| `PostProcessing` | `RenderPipeline` | r183 |
| `LightProbe` | `Scene.environment` o `LightProbeGrid`; ya no ilumina | r188 |
| `PCFSoftShadowMap` con WebGPU | `PCFShadowMap` | r186 |
| `SSAOPass`, `SAOPass`, `GTAOPass`, `SSRPass`, `TAARenderPass`, `Water2`, `Refractor` | Eliminados; la vía nueva son los nodos TSL | r188 |
| `GammaCorrectionShader` | Eliminado; `OutputPass` | r188 |

**Render bajo demanda.** Un visor en reposo debe costar cero fotogramas. La escena completa con arrastre, inercia, botones y limpieza está en [lathe-vase.html](../examples/threejs/lathe-vase.html) (fijada a three 0.187). Lo que suele faltar al copiar el patrón:

```js
const invalidate = () => { if (visible && !raf) raf = requestAnimationFrame(frame); };
// dentro de frame(now): raf = 0; dt = last ? Math.min((now - last) / 1000, 0.05) : 1 / 60;  y al final last = settled ? 0 : now
controls.addEventListener('change', invalidate);                              // el damping se mantiene vivo solo
renderer.domElement.addEventListener('webglcontextrestored', invalidate);     // si no, vuelve en negro
await renderer.compileAsync(scene, camera);                                   // con luces y environment ya puestos
stage.append(renderer.domElement);                                            // después, observers de tamaño y visibilidad
```
- **Color.** `colorSpace = SRGBColorSpace` en mapas de color; `NoColorSpace` en normales y roughness. Un `ShaderMaterial` convierte su salida con `colorspace_fragment`. Con `EffectComposer`, `OutputPass` va al final: si falta queda oscuro y si se repite, lavado.
- **Tone mapping.** Three usa `NoToneMapping` y R3F `ACESFilmicToneMapping`; por eso la misma escena difiere. Para colores de marca, `NeutralToneMapping` o `toneMapped = false` en ese material.
- **Instancing.** Una geometría y un material: `InstancedMesh`. Varias geometrías con un material: `BatchedMesh`, que descarta y oculta por objeto.
- **Dispose.** Quitar de la escena no libera nada. Libera geometría, material, cada textura por separado, render targets, esqueletos, controles y pases; cierra los `ImageBitmap`. `Object3D.dispose()` (r186) no es recursivo. No reutilices un renderer ni unos controles liberados.
- **Contextos.** Chromium mantiene 16 y pierde los más antiguos (medido). `renderer.dispose()` no suelta el contexto: añade `renderer.forceContextLoss()` y elimina el canvas. Three restaura solo tras una pérdida, pero bajo demanda hay que pedir un fotograma, como arriba.

## WebGPU

| Navegador | Estado estable |
|---|---|
| Chrome y Edge | 113 en Windows, macOS y ChromeOS; 121 en Android 12+; en Linux, 144 (Intel Gen12+) y 147 (NVIDIA con Wayland) |
| Safari | 26 en macOS, iOS, iPadOS y visionOS |
| Firefox | 141 en Windows; 145 en Apple silicon con macOS 26 y 147 en el resto de Apple silicon. Ausente en Linux, Mac Intel y Android |

`WebGPURenderer` (`three/webgpu`) cae a WebGL 2 por sí mismo, pero ese respaldo no recupera GLSL: `ShaderMaterial`, `RawShaderMaterial`, `onBeforeCompile` y `EffectComposer` no funcionan y hay que pasar a TSL. El manual aún lo llama experimental y recomienda `WebGLRenderer` si solo necesitas WebGL 2. Elígelo por una función concreta que solo llegue a ese renderer, no por novedad.

- Espera `await renderer.init()` o usa `setAnimationLoop()`. `render()` antes de iniciar lanza un error. Las variantes `renderAsync()` están obsoletas desde r181.
- Prueba el respaldo con `new WebGPURenderer({ forceWebGL: true })`; no lo des por bueno. Sustituye `renderer.onDeviceLost`: por defecto solo registra el fallo y se para. No mezcles clases de copias distintas de `three` y `three/webgpu`.

## React Three Fiber v9

Para producción, `@react-three/fiber` 9.8.2 con `drei` 10.7.9. La v10 es beta: usa WebGPU por defecto, mueve GLSL a `/legacy` y `drei` 11 sigue en alfa. Actualiza a 9.8.2 antes de buscar fugas, porque 9.8.1 y 9.8.2 corrigieron dos.

```jsx
function Turntable({ angle, reduce }) {
  const ref = useRef(null), moving = useRef(false);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => { invalidate(); }, [angle, invalidate]);
  useFrame((_, delta) => {
    const r = ref.current.rotation, dt = moving.current ? Math.min(delta, 0.05) : 1 / 60;
    r.y = reduce ? angle : MathUtils.damp(r.y, angle, 6, dt);
    moving.current = Math.abs(angle - r.y) > 5e-4;
    if (moving.current) invalidate(); else r.y = angle;
  });
  return <mesh ref={ref}><boxGeometry /><meshStandardMaterial color="#2f5d62" /></mesh>;
}
// <Canvas frameloop="demand" dpr={[1, 2]} flat> … </Canvas>
```
- En modo `demand`, el primer `delta` tras el reposo incluye el tiempo parado y produce un salto. La marca `moving` lo evita.
- Nada de `setState` en `useFrame`, intervalos o `onPointerMove`: muta refs. R3F libera lo declarativo, pero no `<primitive>`. Usa `dispose={null}` en recursos compartidos por `useGLTF`. Si pasas tu propio renderer, liberarlo es cosa tuya.
- Oculta con `visible={false}` los subárboles pesados: volver a montarlos recompila shaders. El aviso de `THREE.Clock` obsoleto viene de R3F 9, no de tu código.
- `PerformanceMonitor` con `flipflops` y `onFallback` ajusta la calidad sin oscilar. Controla el DPR con la prop o con `setDpr`, no con ambos.

## PixiJS v8

`await app.init({ preference: 'webgl', resizeTo: stage, autoDensity: true, resolution: Math.min(devicePixelRatio, 2) })`: WebGL es el renderer recomendado y WebGPU sigue marcado como experimental. Para la salida, `app.destroy({ removeView: true }, { children: true, texture: true, textureSource: true })`; sin las dos últimas opciones, las texturas se quedan. No las liberes si otra escena las comparte.

- `ticker.deltaTime` cuenta fotogramas a 60 fps, no milisegundos. Para velocidades por segundo usa `ticker.deltaMS / 1000`.
- Máscaras, de barata a cara: rectángulo alineado, `Graphics`, `Sprite`. Un `Text` que cambia en cada fotograma sube una textura cada vez: usa `BitmapText`.
- Alternar sprites, gráficos o modos de mezcla rompe los lotes. Agrúpalos por tipo. Detén el bucle fuera de pantalla con `app.stop()` y `app.start()`. Lee «Behavior Change» en cada versión menor.

## Carga

1. El póster (AVIF o SVG con el mismo encuadre) va en el HTML con tamaño reservado. Es el LCP y también el respaldo sin WebGL, sin red o tras un error. Chrome está retirando el paso automático a SwiftShader, así que sin GPU el contexto puede ser `null`.
2. Importa la librería con `import()` al acercarse a la vista o tras la carga, nunca bloqueando el titular.
3. Compila con `compileAsync`, pinta un fotograma y solo entonces oculta el póster. Si algo falla, el póster se queda.
4. Con movimiento reducido, muestra la escena en su pose final. Descárgala solo si explorarla sigue siendo útil.

## Accesibilidad

- El canvas no expone nada. Si decora, `aria-hidden="true"`. Si informa, `role="img"` con un `aria-label` que diga lo que se ve, y los datos en texto de la página.
- Todo lo que se hace arrastrando necesita un botón o un control nativo equivalente: girar, acercar, cambiar de variante. Los puntos calientes son `<button>` en el DOM situados sobre el canvas, con foco visible.
- `touch-action: pan-y` en el visor deja pasar el scroll vertical. No captures la rueda para el zoom sin un gesto explícito.
- Un movimiento automático de más de 5 s lleva pausa visible. Los cambios de variante se anuncian con el propio control, no solo en la escena. Más en [accessibility-responsive.md](accessibility-responsive.md).

## Presupuestos

- Trabajo propio por fotograma: 10 ms a 60 Hz según RAIL. A 120 Hz hay 8,3 ms en total; apunta a 3 o 4 ms de JS (criterio propio).
- Página comercial con 3D: menos de 100 a 200 draw calls, DPR máximo de 2, un solo canvas y bucle parado fuera de vista (criterio propio). La guía de R3F sitúa el máximo absoluto cerca de 1000.
- Para bajar calidad: primero DPR, después posprocesado y sombras, después densidad. Hazlo con histéresis para que no oscile (criterio propio). Más en [performance.md](performance.md).

## Trampas

| Síntoma | Causa | Arreglo |
|---|---|---|
| Líneas borrosas o moaré con Windows al 125 % | Tamaño calculado con CSS × DPR | `device-pixel-content-box` |
| Parpadeo al redimensionar | Tamaño aplicado dentro del observer | Aplicarlo al inicio del fotograma |
| Va más rápido en pantallas de 120 Hz | `lerp` con factor fijo por fotograma | Suavizado exponencial con `dt` |
| Colores de marca lavados en R3F | ACES por defecto | `flat` o `toneMapped={false}` |
| Tirón al mostrar la escena | Compilación en el primer fotograma | `compileAsync` antes de revelar |
| Un visor antiguo se queda en negro al navegar | Límite de contextos agotado | `forceContextLoss()` al desmontar |
| Escena vacía tras recuperar el contexto | Bajo demanda, nadie pide fotograma | `invalidate` en `webglcontextrestored` |
| Shaders propios que no salen con WebGPU | GLSL no admitido, tampoco en el respaldo | TSL o `WebGLRenderer` |

## Cómo comprobarlo

```bash
node scripts/motion_probe.mjs qa <url>
node scripts/motion_probe.mjs perf <url> --cpu 4 --ms 3000 --do "drag:#stage,200,0"
node scripts/motion_probe.mjs leak <url> --do "click:#abrir-visor; wait:600; click:#cerrar-visor; wait:300" --repeat 10
```

- `perf` mide el hilo principal, no la GPU ni un móvil real. El headless por defecto ejecuta WebGL en CPU con SwiftShader (medido): compara antes y después, no lo tomes como FPS. `inventory` y `track` no ven lo que hay dentro del canvas: usa `film --focus "canvas"`.
- Reposo: guarda un contador de renders en `stage.dataset.frames` y confirma que no crece durante un segundo sin tocar, ni con el canvas fuera de vista.
- Memoria: `renderer.info.memory` debe volver al valor base tras N montajes. No tiene por qué ser cero: con `MeshStandardMaterial` queda una textura interna (medido en r188). Con WebGPU, `memory.total` da bytes.
- Fallos: fuerza `renderer.forceContextLoss()` y `renderer.forceContextRestore()` y mira que la escena vuelva. Repite con WebGL desactivado o la CDN bloqueada: deben quedar el póster, el texto y los controles útiles. El resto del método está en [visual-qa.md](visual-qa.md).
