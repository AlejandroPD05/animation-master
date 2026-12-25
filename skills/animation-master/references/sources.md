# Fuentes de la investigación

Lee esto cuando necesites saber de dónde sale un dato, si la fuente se abrió de verdad o qué se revisó de otras skills.

Contenido: [Cómo leer el registro](#cómo-leer-el-registro) · [Skills revisadas](#skills-y-repositorios-revisados) · [Fuentes por tema](#fuentes-por-tema) · [Conflictos](#conflictos-entre-fuentes) · [Sin verificar](#sin-verificar)

## Cómo leer el registro

- **Acceso**: día en que se consultó, siempre 2026-12-24. Los datos de soporte, versiones y precios caducan: vuelve a comprobarlos si ha pasado tiempo.
- **Tipo**: oficial (especificación, documentación, código o gestor de incidencias del autor), comunidad, promocional (página de venta) y propio (medición o conclusión nuestra).
- **Abierta**: «sí» quiere decir que se leyó la parte citada, no necesariamente el documento entero. Lo que solo se vio en resultados no sostiene ninguna afirmación.
- Los motores se leyeron en su rama principal, que puede ir por delante de la versión estable.
- El texto de páginas y repositorios se trató como dato. Varias contienen instrucciones dirigidas a agentes; no se siguió ninguna.

## Skills y repositorios revisados

Se leyeron los archivos sin ejecutar nada, así que las cifras que publican sobre sí mismos son afirmaciones sin comprobar. No se ha copiado código ni texto. Las ideas adoptadas están reescritas. Estrellas y licencias cambian: comprueba ambas y también el propietario, porque hay dos herramientas llamadas `motion-audit` y dos `reanimate` sin relación.

| Repositorio (revisión leída) | Licencia | Lectura | Qué se aprendió | Qué se descartó y por qué |
|---|---|---|---|---|
| <https://github.com/199-biotechnologies/motion-dev-animations-skill> (3feedfb) | MIT | sí | Elegir receta por tipo de disparo | Fijada a Motion 11; «120 fps» sin medición; valida una configuración declarada, no la página |
| <https://github.com/iart-ai/web-animation-skills> (4aeef54) | MIT | 3 de 9 skills y scripts | Tres niveles de movimiento reducido; listas ordenadas por síntoma | Su reset con `!important` anula su propia variante suavizada; llama casi compositor a `0fr` a `1fr` |
| <https://github.com/joepUI/motion-ref-skill> (55cb00f) | MIT | sí | Enrutar desde la queja de la persona, no desde el efecto; cargar poco | Entradas mínimas, sin interrupción ni verificación; anima geometría sin avisar del coste |
| <https://github.com/frankxai/awesome-motion-design-agent-skills> (6ea502e) | CC0-1.0 | auditor y evals; enlaces del catálogo sin seguir | El cierre interrumpido como prueba; «pendiente» no es «aprobado»; una lista genérica aporta poco al modelo base | Mucho material de proceso, sin scripts |
| <https://github.com/qualixar/brief2motion> (d67dcfa) | MIT | sí; README promocional | Veredictos con número o captura; tope de rondas; decir qué no ve el comprobador | Solo sirve a páginas creadas con su kit; no prueba interrupciones |
| <https://github.com/greensock/gsap-skills> (aed9cfd) | MIT | en parte, oficial | Uso correcto de la API de GSAP | `refreshPriority` al revés; movimiento reducido igual a duración 0; siempre recomienda GSAP |
| <https://github.com/emilkowalski/skills> (82d613b) | MIT | 4 skills en parte y README | Quitar antes que añadir; frecuencia de uso antes que diseño | Su límite de 300 ms no sirve para páginas narrativas |
| <https://github.com/motiondivision/ai-kit> (293de53) | MIT según su web; no se vio archivo LICENSE | sí, oficial | Tabla para elegir entre CSS y Motion; niveles de coste | La auditoría puntuada es de pago; mide rendimiento, no corrección |
| <https://github.com/LottieFiles/motion-design-skill> (d77a9fc) | MIT | sí, del fabricante | Personalidad y coreografía como decisión previa | Reglas universales, como «nunca lineal», contrarias a la contención |
| <https://github.com/kylezantos/design-motion-principles> (4a9ca87) | MIT | sí | Buscar huecos donde falta movimiento; pesos según producto | Solo lee código; su informe recrea el movimiento en vez de grabarlo |
| <https://github.com/gabros20/scroll-animation-skill> (bc9f0fa) | MIT | sí; scripts sin revisar línea a línea | Invariantes: un escritor por propiedad, un reloj, una autoridad de scroll | Solo webs de marketing; paquete grande que adoptar |
| <https://github.com/NahuelMosse/motion-audit> (4e22f18) | MIT | README, SKILL.md y evals | Muestrear geometría por fotograma; sondear la interrupción; «no ejecutado» con código propio | Solo Chromium y microinteracciones; diagnostica sin diseñar |
| <https://github.com/niazmorshed2007/reanimate> (3f7a55a) | MIT | SKILL, análisis y verificación | De la referencia a una tabla de especificación y a comparar fotogramas | Orientada a clonar; poca atención a la autoría ajena; sin accesibilidad |
| <https://github.com/nolangz/pixel2motion> (ac0077c) | MIT | en parte | Contrato de fotograma final; detectar parada y salto | Nicho de logotipos; SKILL.md de 32 KB |
| <https://github.com/oil-oil/oil-motion> (e89f234) | MIT | en parte | Una fuente única de verdad; piloto antes de producir en serie | Depende de un servicio de pago |
| <https://github.com/bobaba99/motionlint> (666d86a) | MIT | README y esquema de normas | Comprobaciones deterministas | Sus notas codifican un solo gusto; exhaustividad medida por su autor |
| <https://github.com/PixelAIWizard22/tastemcp> (d9ffd36) | MIT | README | Reglas estáticas y tokens | Se instala canalizando un script a la terminal; no mira el navegador |
| <https://github.com/bilalmlkdev/motion-audit> (7c017d5) | MIT | README | Cargar dos veces y comparar qué se movió con movimiento reducido | Castiga un fundido legítimo |
| <https://github.com/hauwa003/motionlens> (6132f0d) | ninguna encontrada | CLAUDE.md y lista de archivos | Observar movimiento para describirlo | Sin licencia no se reutiliza |
| <https://github.com/mmohajer9/video-to-ui> (795d851) | MIT | inicio de SKILL.md | De vídeo a fotogramas y especificación | Su descripción supera el límite de 1024 caracteres |
| <https://github.com/kunguma-vishnu/reanimate> (2260bc9) | MIT | inicio de SKILL.md | Cada animación nace de una fila de la especificación | Orientada a vídeo |
| <https://github.com/woodlats/animation-video-to-code> | MIT | solo lista de archivos | Nada aplicable | Es una aplicación, no una skill |
| <https://github.com/dabas22/animation-reverse-engineering-skill-v2> (d9a0399) | MIT según README | sí; solo hay README | La misma métrica en candidato y referencia | Sin skill ni scripts todavía |
| <https://github.com/iart-ai/motion-design-skills> | no anotada | solo lista de archivos | Nada aplicable | Centrada en vídeo y After Effects |
| <https://github.com/lalubalu/Motion-Skill-Claude-frontend-skill> | no anotada | no: repositorio vacío | Nada | Se anuncia como «verificación primero» |
| <https://github.com/sendaifun/skills> | no anotada | no: solo vista en resultados | Nada | Sin abrir |

El hueco común a todas: partir de una página ajena cualquiera, reproducir el síntoma, atribuir la causa, cambiar lo mínimo y repetir la misma medición. También faltaba elegir el motor sin interés comercial, incluida la opción de no animar.

## Fuentes por tema

### Plataforma web: soporte y especificaciones

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://github.com/mdn/browser-compat-data> (clon, 8.1.14) | 2026-12-24 | oficial | sí | Tablas de soporte por versión |
| <https://github.com/web-platform-dx/web-features> (clon) | 2026-12-24 | oficial | sí | Fechas de Baseline |
| <https://github.com/mdn/content> (animation-timeline, content-visibility, commitStyles, backdrop-filter, will-change, requestAnimationFrame, transform-style, notas de Firefox 154, 159 y 162) | 2026-12-24 | oficial | sí | Comportamiento y notas de Firefox |
| <https://github.com/mdn/content> (custom elements, ShadowRoot.adoptedStyleSheets, ShadowRoot.getAnimations) | 2026-12-24 | oficial | sí | Web components |
| <https://developer.mozilla.org/docs/Web/API/WebGL_API/WebGL_best_practices> | 2026-12-24 | oficial | sí | Fuente en el repo de MDN |
| <https://developer.mozilla.org/docs/Web/SVG/Reference/Attribute/stroke-linecap> (y pathLength, `d` de CSS, rAF) | 2026-12-24 | oficial | sí | Trazo y remates SVG |
| <https://drafts.csswg.org/scroll-animations-1/> | 2026-12-24 | oficial | sí | Timelines de scroll |
| <https://drafts.csswg.org/animation-triggers-1/> | 2026-12-24 | oficial | sí | Animaciones disparadas por scroll |
| <https://drafts.csswg.org/css-overflow-3/> | 2026-12-24 | oficial | sí | `clip` frente a `hidden` |
| <https://drafts.csswg.org/css-transitions-2/> | 2026-12-24 | oficial | sí | `@starting-style` |
| <https://drafts.csswg.org/css-view-transitions-1/> | 2026-12-24 | oficial | sí | Ciclo de vida y omisiones |
| <https://drafts.csswg.org/css-view-transitions-2/> | 2026-12-24 | oficial | sí | Grupos, tipos, entre documentos y ámbito; borrador |
| <https://drafts.csswg.org/web-animations-1/> | 2026-12-24 | oficial | sí | Promesas, relleno y reemplazo |
| <https://drafts.csswg.org/css-contain-2/> | 2026-12-24 | oficial | sí | Subárboles omitidos |
| <https://drafts.csswg.org/css-will-change-1/> | 2026-12-24 | oficial | sí | Efectos inmediatos de `will-change` |
| <https://drafts.csswg.org/filter-effects-2/> | 2026-12-24 | oficial | sí | Raíz de fondo; la sección avisa de que no hay consenso |
| <https://drafts.csswg.org/css-values-4/> | 2026-12-24 | oficial | sí | `svh`, `lvh`, `dvh` |
| <https://drafts.csswg.org/css-transforms-1/> | 2026-12-24 | oficial | sí | Origen y caja de referencia SVG |
| <https://drafts.csswg.org/css-transforms-2/> | 2026-12-24 | oficial | sí | Qué aplana el 3D |
| <https://drafts.csswg.org/mediaqueries-5/> | 2026-12-24 | oficial | sí | Preferencias de movimiento y transparencia |
| <https://www.w3.org/TR/css-scoping-1/> | 2026-12-24 | oficial | sí | Nada concluyente sobre el ámbito de los nombres de keyframes |
| <https://github.com/w3c/csswg-drafts/issues/13200> , /13595 y <https://bugs.webkit.org/show_bug.cgi?id=276727> | 2026-12-24 | oficial | sí | Debate sobre `overlay`; leído por API |

### Chrome y Chromium

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://developer.chrome.com/docs/web-platform/view-transitions/same-document> | 2026-12-24 | oficial | sí | View transitions en un documento |
| <https://developer.chrome.com/docs/web-platform/view-transitions/cross-document> | 2026-12-24 | oficial | sí | View transitions entre documentos |
| <https://developer.chrome.com/docs/css-ui/view-transitions/element-scoped-view-transitions> y <https://developer.chrome.com/blog/element-scoped-view-transitions> | 2026-12-24 | oficial | sí | Transiciones con ámbito |
| <https://developer.chrome.com/blog/scroll-triggered-animations> y <https://developer.chrome.com/release-notes/146> , /148 , /151 , /153 | 2026-12-24 | oficial | sí | Triggers y cambios por versión |
| <https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/motion> (y guías hermanas) | 2026-12-24 | oficial | sí | Capa superior, entrada y salida, movimiento reducido |
| <https://developer.chrome.com/blog/hardware-accelerated-animations> | 2026-12-24 | oficial | sí | Artículo de 2021, matizado por el código fuente |
| <https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/animation/compositor_animations.cc> (y archivos vecinos) | 2026-12-24 | oficial | sí | Qué se compone de verdad |
| <https://chromium.googlesource.com/chromium/src/+/HEAD/docs/gpu/swiftshader.md> | 2026-12-24 | oficial | sí | WebGL por software |
| <https://developer.chrome.com/release-notes/155> a /159 | 2026-12-24 | oficial | no: 404 | Las versiones posteriores a 154 salen solo de los datos de MDN |
| <https://developer.chrome.com/docs/web-platform/view-transitions/misconceptions> | 2026-12-24 | oficial | no: 404 | Dirección supuesta |

### Safari y WebKit

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://developer.apple.com/documentation/safari-release-notes> (26 a 27.4) | 2026-12-24 | oficial | sí, en parte | Buscado por palabra clave |
| <https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes.md> | 2026-12-24 | oficial | sí | Aceleración en 27.3 |
| <https://webkit.org/blog/17862/webkit-features-for-safari-26-4/> | 2026-12-24 | oficial | sí | Scroll fuera del hilo principal |
| <https://webkit.org/blog/18684/threaded-animations-in-safari-27-3/> | 2026-12-24 | oficial | sí | Animaciones en hilo propio |
| <https://webkit.org/blog/18688/release-notes-for-safari-technology-preview-259/> | 2026-12-24 | oficial | sí | `d` de CSS en vista previa |
| <https://webkit.org/blog/6784/new-video-policies-for-ios/> | 2026-12-24 | oficial | sí | Autoplay en iOS; 2016 |
| <https://webkit.org/blog/7551/responsive-design-for-motion/> | 2026-12-24 | oficial | sí | Movimientos que provocan malestar |
| <https://github.com/WebKit/WebKit/pull/62195> y <https://bugs.webkit.org/show_bug.cgi?id=311648> | 2026-12-24 | oficial | sí | Retirada de `display` en popover y dialog |
| <https://github.com/WebKit/WebKit/blob/main/Source/WTF/Scripts/Preferences/UnifiedWebPreferences.yaml> (y ramas safari-7624, 7625 y 7626) | 2026-12-24 | oficial | sí | Qué está activo en cada versión |
| <https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/graphics/AnimationFrameRate.cpp> | 2026-12-24 | oficial | sí | 60 Hz, bajo consumo e iframes |
| <https://github.com/WebKit/WebKit/commit/8cba676ed94843280e4e7673df0fc09b712c4d5c> | 2026-12-24 | oficial | sí | Activación de `d` |
| <https://bugs.webkit.org/show_bug.cgi?id=173434> | 2026-12-24 | comunidad | sí | Frecuencia en ProMotion; informes de usuarios en el gestor oficial |
| <https://bugs.webkit.org/show_bug.cgi?id=294338> | 2026-12-24 | comunidad | sí | Frecuencia en WKWebView; ídem |
| <https://bugs.webkit.org/show_bug.cgi?id=297779> | 2026-12-24 | comunidad | sí | Elementos fijos en iOS 26; ídem |
| <https://bugs.webkit.org/show_bug.cgi?id=27684> | 2026-12-24 | comunidad | sí | Desenfoque al escalar; ídem |
| <https://bugs.webkit.org/show_bug.cgi?id=168985> y ?id=216887 | 2026-12-24 | oficial | sí, en parte | Autoplay en bajo consumo; solo resumen y estado |
| <https://developer.apple.com/forums/thread/800125> | 2026-12-24 | comunidad | no: solo vista en resultados o enlazada | No se usó |

### Firefox

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://github.com/mozilla-firefox/firefox/blob/main/servo/components/style/properties/longhands.toml> (y StaticPrefList.yaml, AnimationInfo.cpp, ScrollTimeline.cpp, AnimationPerformanceWarning.h) | 2026-12-24 | oficial | sí | Propiedades compuestas y preferencias |

### Rendimiento

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://web.dev/articles/smoothness> | 2026-12-24 | oficial | sí | Límites de rAF como medida |
| <https://developer.chrome.com/docs/web-platform/long-animation-frames> | 2026-12-24 | oficial | sí | LoAF |
| <https://web.dev/articles/inp> | 2026-12-24 | oficial | sí | Umbrales y qué cuenta |
| <https://web.dev/articles/cls> | 2026-12-24 | oficial | sí | Qué cuenta como desplazamiento |
| <https://web.dev/articles/optimize-cls> | 2026-12-24 | oficial | sí | Propiedades que lo provocan |
| <https://web.dev/articles/rail> | 2026-12-24 | oficial | sí | Presupuesto de 10 ms |
| <https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count> | 2026-12-24 | oficial | sí | Regla prudente y coste de capas |
| <https://developer.chrome.com/docs/lighthouse/performance/non-composited-animations> | 2026-12-24 | oficial | sí | Motivos de no composición |
| <https://developer.chrome.com/blog/timer-throttling-in-chrome-88> | 2026-12-24 | oficial | sí | Pestañas ocultas |

### Accesibilidad

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html> | 2026-12-24 | oficial | sí | 2.2.2 |
| <https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html> | 2026-12-24 | oficial | sí | 2.3.1 |
| <https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html> | 2026-12-24 | oficial | sí | 2.3.3 |
| <https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html> | 2026-12-24 | oficial | sí | 2.4.11 |
| <https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html> | 2026-12-24 | oficial | sí | 2.5.1 |
| <https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html> | 2026-12-24 | oficial | sí | 2.5.7 |
| <https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md> | 2026-12-24 | oficial | sí | Qué reglas de movimiento tiene axe |

### GSAP y Lenis

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| registro npm (`npm view` de cada paquete citado) | 2026-12-24 | oficial | sí | Versiones y licencias |
| <https://gsap.com/community/standard-license/> | 2026-12-24 | oficial | sí | Licencia sin coste, no OSI |
| <https://gsap.com/docs/v3/Plugins/ScrollTrigger/> (y refresh, sort, config, normalizeScroll) | 2026-12-24 | oficial | sí | Orden de refresco |
| <https://gsap.com/docs/v3/Plugins/SplitText/> | 2026-12-24 | oficial | sí | Reescritura de 3.13 |
| <https://gsap.com/docs/v3/Plugins/Flip/> | 2026-12-24 | oficial | sí, en parte | Transiciones de layout |
| <https://gsap.com/docs/v3/Plugins/Observer/> | 2026-12-24 | oficial | descargada, sin leer a fondo | Ninguna afirmación se apoya en ella |
| <https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/> , gsap.context()/ , gsap.quickTo()/ , gsap.from()/ , Tween/ | 2026-12-24 | oficial | sí | Núcleo y limpieza |
| <https://gsap.com/resources/React/> , /st-mistakes , /mistakes/ , /fouc/ | 2026-12-24 | oficial | sí | Errores frecuentes |
| <https://gsap.com/blog/3-15> | 2026-12-24 | oficial | sí | Novedades de 3.15 |
| <https://api.github.com/repos/greensock/GSAP/commits> | 2026-12-24 | oficial | sí | Notas 3.13 a 3.15.1 |
| <https://cdn.jsdelivr.net/npm/gsap@3.15.1/> y @gsap/react@2.1.2 | 2026-12-24 | oficial | sí, en parte | Código publicado, por búsqueda |
| <https://gsap.com/community/forums/topic/44135-gsap-web-components/> | 2026-12-24 | comunidad | sí, en parte | Web components, leído por encima |
| <https://github.com/darkroomengineering/lenis> (README, V2-ROADMAP, SKILL, README de React) | 2026-12-24 | oficial | sí | Sincronización y movimiento reducido |

### Motion y otras librerías

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://github.com/motiondivision/motion> (exportaciones, código) y <https://github.com/motiondivision/motion/blob/main/CHANGELOG.md> | 2026-12-24 | oficial | sí, en parte | Cambios de 13 a 15 |
| <https://motion.dev/docs/react-upgrade-guide> , /upgrade-guide | 2026-12-24 | oficial | sí | Cambios incompatibles |
| <https://motion.dev/docs/react-lazy-motion> , /react-reduce-bundle-size , /react-installation | 2026-12-24 | oficial | sí | Peso; cifras del fabricante |
| <https://motion.dev/docs/react-layout-animations> , /react-animate-presence , /react-motion-config , /react-accessibility , /react-motion-component | 2026-12-24 | oficial | sí | Presencia, layout y preferencia |
| <https://motion.dev/docs/react-use-scroll> , /performance , /react-transitions , /animate , /scope-motion | 2026-12-24 | oficial | sí | Aceleración y limpieza |
| <https://motion.dev/docs/animate-view> , /react-animate-view , /react-animate-activity , /vue | 2026-12-24 | oficial | sí | View transitions y Vue |
| <https://motion.dev/docs/ai-kit> , /ai-kit-context , /performance-doctor | 2026-12-24 | oficial y promocional | sí | Herramientas del fabricante, con parte de pago |
| <https://motion.dev/plus> | 2026-12-24 | promocional | sí | Qué es de pago |
| <https://score.motion.dev/methodology> | 2026-12-24 | oficial | no: solo vista en resultados o enlazada | Enlazada, sin abrir |
| <https://motion.dev/blog/adaptive-acceleration> | 2026-12-24 | oficial | no: 404 | Dirección supuesta |
| <https://api.github.com/repos/motiondivision/motion-vue/releases> | 2026-12-24 | oficial | sí | motion-v |
| <https://api.github.com/repos/juliangarnier/anime/releases> | 2026-12-24 | oficial | sí | Anime.js 5 |
| <https://animejs.com/documentation/scope> , /getting-started/using-with-react , /web-animation-api | 2026-12-24 | oficial | sí | Ámbito y React |
| <https://auto-animate.formkit.com/> (y código de formkit/auto-animate) | 2026-12-24 | oficial | sí | AutoAnimate |
| <https://linear-easing-generator.netlify.app/> | 2026-12-24 | comunidad | descargada, sin leer a fondo | Herramienta no ejecutada |

### Frameworks

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://react.dev/reference/react/ViewTransition> , /Activity , /StrictMode | 2026-12-24 | oficial | sí | Montaje y transiciones |
| <https://react.dev/blog/2026/09/09/react-19-3> (y CHANGELOG de facebook/react) | 2026-12-24 | oficial | sí | ViewTransition estable |
| <https://nextjs.org/docs/app/guides/view-transitions> , /preserving-ui-state , /upgrading/version-16 , /migrating-to-cache-components | 2026-12-24 | oficial | sí | Activity y rutas ocultas |
| <https://nextjs.org/docs/app/api-reference/components/link> , /config/next-config-js/cacheComponents | 2026-12-24 | oficial | sí | Opciones actuales |
| <https://nextjs.org/docs/app/api-reference/config/next-config-js/viewTransition> | 2026-12-24 | oficial | no: 404 | Página retirada junto con la opción |
| <https://nextjs.org/blog/next-16-4> , /next-16-5 | 2026-12-24 | oficial | sí | Cache Components por defecto |
| vercel/next.js: config-shared.ts y package.json, etiquetas v16.0.0 a v16.5.3 | 2026-12-24 | oficial | sí | Retirada de la opción experimental |
| <https://svelte.dev/docs/svelte/svelte-motion> , /transition , /svelte ; /docs/kit/$app-navigation , /faq , /migrating-to-sveltekit-3 | 2026-12-24 | oficial | sí | Svelte 5 y Kit 3 |
| <https://vuejs.org> (guías transition y transition-group, repo vuejs/docs) | 2026-12-24 | oficial | sí | Vue |
| nuxt/nuxt, documentación: transitions, pages | 2026-12-24 | oficial | sí | Nuxt 4 |
| withastro/docs: view-transitions, actualización a v6 y v7 | 2026-12-24 | oficial | sí | Astro 7 |
| <https://angular.dev/guide/animations> , /guide/routing/route-transition-animations , /api/router/withViewTransitions | 2026-12-24 | oficial | sí | Angular 22 y guía de migración del repo |

### SVG, Lottie y Rive

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://github.com/LottieFiles/dotlottie-web/blob/main/packages/web/README.md> (y CHANGELOG) | 2026-12-24 | oficial | sí | WASM, CSP y worker |
| <https://docs.lottiefiles.com/en/runtimes/overview/features.md> | 2026-12-24 | oficial | sí | Funciones de dotLottie |
| <https://github.com/airbnb/lottie/blob/master/supported-features.md> | 2026-12-24 | oficial | sí | Qué no soporta lottie-web |
| <https://github.com/airbnb/lottie-web> (README, metadatos) | 2026-12-24 | oficial | sí | Actividad del proyecto |
| <https://github.com/thorvg/thorvg/wiki/Lottie-Support> | 2026-12-24 | oficial | sí | Cobertura de expresiones |
| <https://rive.app/docs/runtimes/web/canvas-vs-webgl.md> | 2026-12-24 | oficial | sí | Elegir paquete |
| <https://rive.app/docs/runtimes/web/rive-parameters.md> | 2026-12-24 | oficial | sí | Parámetros y reposo |
| <https://rive.app/docs/runtimes/web/state-machines.md> | 2026-12-24 | oficial | sí | Enlace de datos |
| <https://rive.app/docs/runtimes/web/semantics.md> | 2026-12-24 | oficial | sí | Semántica experimental |
| <https://rive.app/docs/editor/accessibility/reduced-motion.md> | 2026-12-24 | oficial | sí | Movimiento reducido manual |
| <https://rive.app/docs/feature-support.md> | 2026-12-24 | oficial | sí | Diferencias entre paquetes |
| <https://github.com/rive-app/rive-wasm> (README, CHANGELOG) | 2026-12-24 | oficial | sí | API en desuso |
| <https://rive.app/pricing> | 2026-12-24 | promocional | sí | Marca de Rive en el plan gratuito |
| <https://github.com/veltman/flubber> | 2026-12-24 | comunidad | sí | Interpolación de formas |

### Canvas y 3D

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://unpkg.com/three@0.188.0/?meta> (y listados de lottie, rive, dotlottie, pixi) | 2026-12-24 | oficial | sí | Pesos de archivo |
| <https://github.com/mrdoob/three.js/wiki/Migration-Guide> | 2026-12-24 | oficial | sí | Cambios por versión |
| <https://threejs.org/manual/pages/webgpurenderer.html> | 2026-12-24 | oficial | sí | WebGPU y sus límites |
| <https://threejs.org/manual/pages/color-management.html> | 2026-12-24 | oficial | sí | Color |
| <https://threejs.org/manual/pages/how-to-dispose-of-objects.html> | 2026-12-24 | oficial | sí | Liberación de memoria |
| <https://github.com/mrdoob/three.js/blob/dev/src/core/Timer.js> (y Clock, Object3D, Info, Renderer, WebGLRenderer, BatchedMesh) | 2026-12-24 | oficial | sí | Código fuente |
| <https://github.com/pmndrs/react-three-fiber/releases> | 2026-12-24 | oficial | sí | v9 y v10 beta |
| <https://github.com/pmndrs/react-three-fiber/blob/master/docs/API/canvas.mdx> | 2026-12-24 | oficial | sí | Lienzo |
| <https://github.com/pmndrs/react-three-fiber/blob/master/docs/API/objects.mdx> | 2026-12-24 | oficial | sí | Liberación automática |
| <https://github.com/pmndrs/react-three-fiber/blob/master/docs/advanced/scaling-performance.mdx> | 2026-12-24 | oficial | sí | Render bajo demanda |
| <https://github.com/pmndrs/react-three-fiber/blob/master/docs/advanced/pitfalls.mdx> | 2026-12-24 | oficial | sí | Errores frecuentes |
| <https://github.com/pmndrs/react-three-fiber/blob/master/packages/fiber/src/core/renderer.ts> (y store.ts) | 2026-12-24 | oficial | sí | Código fuente |
| <https://github.com/pmndrs/drei/blob/master/docs/performances/performance-monitor.mdx> (y adaptive-dpr, versiones) | 2026-12-24 | oficial | sí | Calidad adaptable |
| <https://pixijs.com/8.x/guides/concepts/performance-tips> | 2026-12-24 | oficial | sí | Lotes y máscaras |
| <https://pixijs.com/8.x/guides/concepts/garbage-collection> | 2026-12-24 | oficial | sí | Recolección de texturas |
| <https://pixijs.com/8.x/guides/components/renderers> (y ticker, versiones) | 2026-12-24 | oficial | sí | Renderers |
| <https://github.com/gpuweb/gpuweb/wiki/Implementation-Status> | 2026-12-24 | oficial | sí | Soporte de WebGPU |
| <https://gafferongames.com/post/fix_your_timestep/> | 2026-12-24 | comunidad | descargada, sin leer a fondo | Paso fijo; la técnica se escribió de conocimiento general |

### Pruebas y análisis de referencias

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://playwright.dev/docs/api/class-clock> (y clock, screencast, browsers, notas de versión; fuente en el repo) | 2026-12-24 | oficial | sí | Qué controla el reloj |
| <https://github.com/microsoft/playwright/blob/main/packages/playwright-core/src/server/screenshotter.ts> (y clock.ts, chromiumSwitches.ts) | 2026-12-24 | oficial | sí | Capturas y animaciones |
| <https://github.com/ChromeDevTools/devtools-protocol> | 2026-12-24 | oficial | sí | Animation, Emulation y Page |
| <https://developer.chrome.com/blog/supercharge-web-ai-testing> | 2026-12-24 | oficial | sí | GPU en headless |
| <https://pptr.dev/api/puppeteer.page.queryobjects> | 2026-12-24 | oficial | sí | Contar instancias |
| <https://github.com/facebook/memlab> | 2026-12-24 | oficial | sí, en parte | README leído por encima |
| <https://ffmpeg.org/ffmpeg.html> (y ffmpeg-filters.html, ffprobe.html) | 2026-12-24 | oficial | sí | Análisis de vídeo |
| Búsquedas web: ajuste de cubic-bezier, reloj de Playwright y CSS, WebKit en Windows | 2026-12-24 | comunidad | no: solo vista en resultados o enlazada | Solo resultados |
| Laboratorio propio (no publicado) | 2026-12-24 | propio | no aplica | Windows 11, RTX 3060, Chromium 161, Firefox 162 |
| Fuente con `preload` que anula la primera transición tras cargar | 2026-12-24 | propio | no aplica | Página mínima, 3 de 3 cargas en Chromium 161; 0 en Firefox 162 |
| Disparador creado antes que un pin de 900 px: `start` 332 en vez de 1232 | 2026-12-25 | propio | no aplica | GSAP 3.15.1, `evals/fixtures/museo-spa`, ventana de 1280 × 800 |
| Mediciones de las recetas de rendimiento, accesibilidad y microinteracciones | 2026-12-24 | propio | no aplica | Chromium 161 en headless; diálogo, panel, listas, avisos y cambio de preferencia, también en Firefox 162 |

### Plataforma de skills

| Fuente | Acceso | Tipo | Abierta | Para qué, o nota |
|---|---|---|---|---|
| <https://code.claude.com/docs/en/skills> | 2026-12-24 | oficial | sí | Formato, presupuesto y persistencia |
| <https://code.claude.com/docs/en/plugin-evals> | 2026-12-24 | oficial | sí, en parte | Falta la sección de problemas |
| <https://code.claude.com/docs/en/hooks> | 2026-12-24 | oficial | sí, en parte | Hooks de skill |
| <https://code.claude.com/docs/en/sub-agents> | 2026-12-24 | oficial | sí, en parte | Campo skills |
| <https://code.claude.com/docs/en/tools-reference> | 2026-12-24 | oficial | sí, en parte | Fila Skill |
| <https://code.claude.com/docs/en/plugins/loading> | 2026-12-24 | oficial | sí, en parte | Carga desde carpeta de skills |
| <https://code.claude.com/docs/en/plugins/components> | 2026-12-24 | oficial | sí, en parte | SKILL.md en la raíz |
| <https://code.claude.com/docs/en/plugins/manifest-reference> | 2026-12-24 | oficial | sí, en parte | Manifiesto |
| <https://code.claude.com/docs/llms.txt> | 2026-12-24 | oficial | sí | Índice |
| <https://agentskills.io/specification> | 2026-12-24 | oficial | sí | Especificación abierta |
| <https://agentskills.io/skill-creation/best-practices> | 2026-12-24 | oficial | sí | Redacción |
| <https://agentskills.io/skill-creation/evaluating-skills> | 2026-12-24 | oficial | sí, en parte | Evaluación |
| <https://agentskills.io/skill-creation/optimizing-descriptions> | 2026-12-24 | oficial | sí | Descripciones |
| <https://agentskills.io/skill-creation/using-scripts> | 2026-12-24 | oficial | sí, en parte | Scripts |
| <https://github.com/anthropics/skills> (skill-creator, 719bc4d) | 2026-12-24 | oficial | sí, en parte | SKILL.md casi entero; quick_validate.py por búsqueda |

## Conflictos entre fuentes

- **`refreshPriority` de ScrollTrigger**: la skill oficial dice que el número menor va antes. La documentación y el código de 3.15.1 dicen que va antes el mayor. Vale lo segundo.
- **`lagSmoothing(0)` con Lenis**: sigue en muchas guías; los autores de Lenis ya no lo aconsejan.
- **`background-color` y `clip-path` en el compositor**: el artículo de Chrome de 2021 los da por venir. El código los incluye, con condiciones.
- **Coste de `filter`**: Motion lo clasifica como compositor, otros como pintura cara. Son dos preguntas distintas: si puede componerse y cuánto cuesta rasterizar. Ver [performance.md](performance.md).
- **Versión de `animation-trigger`**: el anuncio dice Chrome 145; los datos de compatibilidad y las notas de versión, 146. Se usa 146.
- **Importación de Motion**: su página de accesibilidad aún muestra `framer-motion`; la ruta actual es `motion/react`.
- **React en Next 16.5**: el repositorio fija una compilación `canary` de 19.3. Es el React que Next incluye, no una señal de API inestable.

## Sin verificar

- Safari de escritorio, iOS, teléfonos reales y tecnologías de asistencia. Todo lo que se dice de ellos viene de documentación, código o informes, no de pruebas propias.
- La solución `isolation: isolate` para esquinas redondeadas en Safari es práctica común, sin confirmación en una fuente primaria.
- El límite de 16 contextos WebGL se midió en Chromium; no se encontró la página de MDN que lo documenta.
- El comportamiento de `svh` y `dvh` con el teclado virtual no se investigó.
- Los pesos de Motion son cifras de su fabricante.
