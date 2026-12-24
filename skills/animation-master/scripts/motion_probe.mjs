#!/usr/bin/env node
/**
 * motion_probe.mjs — mide animaciones en un navegador real. Usa el Playwright que ya exista; no instala nada.
 *
 *   node motion_probe.mjs <comando> <url | archivo.html | carpeta> [opciones]
 *
 * Comandos
 *   qa         recorre la página en escritorio, móvil y reduced motion: consola, contenido oculto, CLS, bucles, capturas
 *   inventory  lista cada animación viva: tipo, objetivo, propiedades, tiempos, si dispara layout/paint
 *   film       tira de fotogramas con marca de tiempo mientras se ejecuta la acción (contact sheet PNG)
 *   track      posición/escala/opacidad por fotograma de unos selectores -> CSV + curva ajustada + saltos detectados
 *   perf       intervalos entre fotogramas, long animation frames, layout shifts y trabajo de layout durante la acción
 *   leak       repite una acción N veces y compara listeners, nodos, heap y animaciones
 *
 * Opciones
 *   --do "acciones"     click:SEL; hover:SEL; hover:SEL@x,y (ratón temblando en ese punto); key:Escape; wait:MS; scroll:PX; scrollto:SEL; drag:SEL,DX,DY; goto:URL; eval:JS (sin punto y coma: usa comas)
 *   --sel "a, b"        selectores para track (separados por ;)
 *   --ms 1500           duración observada tras la acción   --frames 12  fotogramas de film
 *   --focus "SEL;SEL"   film recorta esa zona: imprescindible para ver microinteracciones
 *   --viewport 390x844  tamaño                        --reduced         emula prefers-reduced-motion
 *   --cpu 4             ralentiza la CPU              --repeat 10       ciclos de leak
 *   --load              observa desde la carga, no desde una página ya asentada
 *   --out DIR           salida (por defecto ./.motion-probe, en la carpeta actual)   --browser chromium|firefox|webkit
 *   --pw DIR            carpeta cuyo node_modules contiene playwright      --headed    --json
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { execSync } from 'node:child_process';
import { describe } from './easing.mjs';

const argv = process.argv.slice(2);
const flag = (k) => argv.includes(`--${k}`);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const [command, target] = argv;
const COMMANDS = ['qa', 'inventory', 'film', 'track', 'perf', 'leak'];
if (!COMMANDS.includes(command) || !target) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].replace(/^[\s\S]*?\/\*\*/, '').replace(/^ \* ?/gm, ''));
  process.exit(command ? 2 : 0);
}
const OUT = resolve(opt('out', '.motion-probe'));
const MS = +opt('ms', 1500);
const parseVp = (s) => { const [width, height] = s.split('x').map(Number); return { width, height }; };
const VP = parseVp(opt('viewport', '1440x900'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rel = (p) => p.replace(process.cwd() + sep, '');

// ---------- navegador ----------
function playwrightCandidates() {
  const dirs = [opt('pw'), process.env.MOTION_PROBE_PW, process.cwd(), dirname(process.cwd())].filter(Boolean).map((d) => resolve(d));
  for (const base of [process.cwd(), dirname(process.cwd())]) {           // proyectos hermanos
    try { for (const d of readdirSync(base)) if (existsSync(join(base, d, 'node_modules', 'playwright-core'))) dirs.push(join(base, d)); } catch { /* sin permiso */ }
  }
  try { dirs.push(dirname(execSync('npm root -g', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 8000 }).trim())); } catch { /* sin npm */ }
  const found = [];
  for (const d of new Set(dirs)) {
    const req = createRequire(join(d, 'noop.js'));
    for (const name of ['playwright', 'playwright-core', '@playwright/test']) {
      try { const m = req(name); if (m.chromium) { found.push({ m, from: d }); break; } } catch { /* siguiente */ }
    }
  }
  return found;
}
async function launch() {
  const name = opt('browser', 'chromium');
  const errors = [];
  const list = playwrightCandidates();
  if (!list.length) throw new Error('No encuentro Playwright. Pasa --pw <proyecto con playwright instalado> o usa las herramientas de navegador de la sesión (ver references/visual-qa.md).');
  for (const { m, from } of list) {
    for (const channel of name === 'chromium' ? [undefined, 'chrome', 'msedge'] : [undefined]) {
      try {
        const browser = await m[name].launch({ headless: !flag('headed'), channel, args: name === 'chromium' ? ['--enable-unsafe-swiftshader'] : [] });
        return { browser, info: `${name} ${browser.version()}${channel ? ` (${channel})` : ''}, playwright de ${from}` };
      } catch (e) { errors.push(`${from}: ${String(e.message).split('\n')[0]}`); }
    }
  }
  throw new Error(`Ningún navegador arranca:\n  ${errors.join('\n  ')}`);
}

// ---------- servidor local para archivos ----------
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
async function resolveUrl(t) {
  if (/^https?:/.test(t)) return { url: t, close() {} };
  const p = resolve(t);
  if (!existsSync(p)) throw new Error(`No existe: ${p}`);
  const root = statSync(p).isDirectory() ? p : dirname(p);
  const server = createServer((q, r) => {
    let f = resolve(join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
    if (f !== root && !f.startsWith(root + sep)) { r.writeHead(403).end(); return; }
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html');
    if (!existsSync(f)) { r.writeHead(f.endsWith('favicon.ico') ? 204 : 404).end(); return; }
    r.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const page = p === root ? '' : encodeURIComponent(p.slice(root.length + 1));
  return { url: `http://127.0.0.1:${server.address().port}/${page}`, close: () => server.close() };
}

// ---------- código que corre dentro de la página ----------
function installObservers() {
  const M = (window.__motion = { cls: 0, shifts: [], loaf: [], frames: [], rec: false, t0: performance.now() });
  const label = (n) => { if (!n || !n.tagName) return '(nodo)'; const c = typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\s+/).slice(0, 2).join('.') : ''; return n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + c; };
  M.label = label;
  const watch = (type, fn) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true }); } catch { /* no soportado */ } };
  watch('layout-shift', (e) => { if (!e.hadRecentInput) { M.cls += e.value; M.shifts.push({ t: Math.round(e.startTime), value: +e.value.toFixed(4), nodes: (e.sources || []).slice(0, 3).map((s) => label(s.node)) }); } });
  watch('long-animation-frame', (e) => M.loaf.push({ t: Math.round(e.startTime), ms: Math.round(e.duration), blocking: Math.round(e.blockingDuration), scripts: (e.scripts || []).slice(0, 2).map((s) => `${s.invoker || s.name} ${Math.round(s.duration)}ms${s.forcedStyleAndLayoutDuration > 1 ? ` (layout forzado ${Math.round(s.forcedStyleAndLayoutDuration)}ms)` : ''}`) }));
  M.sample = (sels) => sels.map((s) => { const n = document.querySelector(s); if (!n) return null; const r = n.getBoundingClientRect(), c = getComputedStyle(n); let o = 1; for (let p = n; p && p.nodeType === 1; p = p.parentElement) { const q = p === n ? c : getComputedStyle(p); o *= +q.opacity; if (q.visibility === 'hidden' || q.display === 'none') o = 0; } return { x: r.x, y: r.y, w: r.width, h: r.height, o }; });
  M.record = (sels) => new Promise((done) => {
    M.end = Infinity;                                          // la fija el comando cuando termina la acción
    const rows = [], t0 = performance.now(); let last = t0;
    const step = (now) => { const t = performance.now() - t0; rows.push({ t: +t.toFixed(2), dt: +(now - last).toFixed(2), v: sels.length ? M.sample(sels) : null }); last = now; if (performance.now() < M.end) requestAnimationFrame(step); else done(rows); };
    requestAnimationFrame((n) => { last = n; step(n); });
  });
}
const LAYOUT = /^(width|height|min-|max-|top|left|right|bottom|inset|margin|padding|border.*width|font-size|line-height|letter-spacing|flex|grid|gap|block-size|inline-size)/;
const CHEAP = /^(transform|translate|scale|rotate|opacity|filter|backdrop-filter|offset-distance)$/;
function readAnimations() {
  const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()).replace(/^css-/, '');
  const L = window.__motion.label;
  const list = document.getAnimations({ subtree: true }).map((a) => {
    const e = a.effect, c = e?.getComputedTiming?.() ?? {}, box = e?.target?.getBoundingClientRect?.();
    const props = [...new Set((e?.getKeyframes?.() ?? []).flatMap((k) => Object.keys(k)).filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)))].map(kebab);
    const tl = a.timeline?.constructor?.name ?? 'sin timeline';
    return { kind: a.constructor.name, name: a.animationName || a.transitionProperty || a.id || '', target: L(e?.target) + (e?.pseudoElement || ''), props, state: a.playState, timeline: tl === 'DocumentTimeline' ? 'tiempo' : tl, delay: c.delay, duration: typeof c.duration === 'number' ? Math.round(c.duration) : String(c.duration), iterations: c.iterations === Infinity ? 'infinito' : c.iterations, easing: (e?.getKeyframes?.() ?? [])[0]?.easing, area: box ? Math.round(box.width * box.height) : 0 };
  });
  const g = window.gsap;
  const gs = g ? g.globalTimeline.getChildren(true, true, false).map((t) => ({ target: t.targets().slice(0, 3).map(L).join(', '), props: Object.keys(t.vars).filter((k) => !/^(duration|ease|delay|stagger|scrollTrigger|on[A-Z]|overwrite|id|repeat|yoyo|immediateRender|startAt|parent|data|lazy|paused|runBackwards|isFromStart)/.test(k)), duration: t.duration(), repeat: t.repeat(), active: t.isActive() })) : [];
  const ST = window.ScrollTrigger ?? g?.core?.globals?.()?.ScrollTrigger;
  const st = ST?.getAll?.().map((s) => ({ trigger: L(s.trigger), start: Math.round(s.start), end: Math.round(s.end), pin: !!s.pin, scrub: s.vars.scrub ?? false })) ?? [];
  return { list, gsap: gs, gsapVisible: !!g, gsapHidden: !g && !!window.gsapVersions, scrollTriggers: st, canvas: document.querySelectorAll('canvas').length, video: [...document.querySelectorAll('video')].filter((v) => v.autoplay && !v.controls).length };
}
function endState() {
  // Un cajón, menú, tooltip o acordeón cerrado no es contenido perdido: capa fuera del flujo, o caja plegada a cero, con visibility: hidden.
  const closedLayer = (n) => { for (let p = n; p && p.nodeType === 1; p = p.parentElement) { const c = getComputedStyle(p); if (c.visibility === 'hidden' && (/fixed|absolute/.test(c.position) || p.getBoundingClientRect().height < 2)) return true; } return false; };
  const L = window.__motion.label, hidden = [], out = [];
  const inert = (n) => n.closest('[hidden],[inert],[aria-hidden="true"],dialog:not([open]),[popover]:not(:popover-open),details:not([open]) > :not(summary),template,noscript,script,style,.sr-only,.visually-hidden');
  for (const n of document.querySelectorAll('body *')) {
    if (![...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim().length > 1) && !/^(IMG|VIDEO)$/.test(n.tagName)) continue;
    if (inert(n) || closedLayer(n)) continue;
    const r = n.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    let o = 1, why = '';
    for (let p = n; p && p.nodeType === 1; p = p.parentElement) {
      const c = getComputedStyle(p); o *= +c.opacity;
      if (c.visibility === 'hidden') why = 'visibility: hidden';
      if (/inset\((100%|[^)]*\b100%)/.test(c.clipPath)) why = `clip-path ${c.clipPath} en ${L(p)}`;
    }
    if (o < 0.05) why = `opacidad ${o.toFixed(2)}`;
    if (why) hidden.push({ el: L(n), text: (n.textContent || n.alt || '').trim().slice(0, 50), why });
    else if (r.right > innerWidth + 2 && getComputedStyle(n).position !== 'fixed') out.push(L(n));
  }
  const d = document.documentElement;
  // Una intro o cortina que no se retiró: capa fija a pantalla completa por encima, que no es la propia aplicación.
  let cover = null; const total = document.body.innerText.length || 1;
  for (let p = document.elementFromPoint(innerWidth / 2, innerHeight / 2); p && p !== document.body; p = p.parentElement) {
    const r = p.getBoundingClientRect();
    if (getComputedStyle(p).position === 'fixed' && r.width >= innerWidth * 0.95 && r.height >= innerHeight * 0.95 && !p.closest('dialog[open]') && p.innerText.length < total * 0.5) { cover = L(p); break; }
  }
  const main = document.querySelector('main, [role="main"]'), stuckInert = !!main?.closest('[inert]') && !document.querySelector('dialog[open], [aria-modal="true"]');
  return { cover, stuckInert, hidden: hidden.slice(0, 12), hiddenCount: hidden.length, overflowX: Math.max(0, d.scrollWidth - innerWidth), clippedByBody: out.length, height: d.scrollHeight };
}

// ---------- acciones ----------
async function perform(page, script, base) {
  for (const raw of (script || '').split(';').map((s) => s.trim()).filter(Boolean)) {
    const i = raw.indexOf(':'), verb = i < 0 ? raw : raw.slice(0, i), arg = i < 0 ? '' : raw.slice(i + 1).trim();
    if (verb === 'click') await page.click(arg, { timeout: 5000 });
    else if (verb === 'hover' && /@-?[\d.]+\s*,\s*-?[\d.]+$/.test(arg)) { const at = arg.lastIndexOf('@'), [x, y] = arg.slice(at + 1).split(',').map(Number), b = await page.locator(arg.slice(0, at).trim()).first().boundingBox({ timeout: 5000 }); for (let k = 0; k < 40; k++) { await page.mouse.move(b.x + x + (k % 2), b.y + y); await sleep(16); } }
    else if (verb === 'hover') await page.hover(arg, { timeout: 5000 });
    else if (verb === 'key') await page.keyboard.press(arg);
    else if (verb === 'wait') await sleep(+arg);
    else if (verb === 'scroll') { const n = Math.max(1, Math.round(Math.abs(+arg) / 90)); for (let k = 0; k < n; k++) { await page.mouse.wheel(0, +arg / n); await sleep(16); } }
    else if (verb === 'scrollto') await page.locator(arg).first().scrollIntoViewIfNeeded();
    else if (verb === 'drag') { const [s, dx, dy] = arg.split(',').map((v) => v.trim()); const b = await page.locator(s).first().boundingBox(); const x = b.x + b.width / 2, y = b.y + Math.min(b.height / 2, 40); await page.mouse.move(x, y); await page.mouse.down(); for (let k = 1; k <= 12; k++) { await page.mouse.move(x + (+dx * k) / 12, y + (+dy * k) / 12); await sleep(12); } await page.mouse.up(); }
    else if (verb === 'goto') await page.goto(new URL(arg, base).href);
    else if (verb === 'eval') await page.evaluate(arg);
    else throw new Error(`Acción desconocida: ${verb}`);
  }
}
// Los "wait" iniciales preparan la página: se ejecutan antes de grabar para que el tiempo 0 sea la acción.
async function prelude(page) {
  let rest = opt('do', '') || '';
  for (let m; (m = rest.match(/^\s*wait:(\d+)\s*(;|$)/)); rest = rest.slice(m[0].length)) await sleep(+m[1]);
  return rest;
}
const stopIn = (page) => page.evaluate((ms) => { window.__motion.end = performance.now() + ms; }, MS);
const pageErrors = new Set();
async function open(browser, url, { viewport = VP, reduced = flag('reduced'), touch = false, settle = true } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion: reduced ? 'reduce' : 'no-preference', hasTouch: touch, isMobile: touch && opt('browser', 'chromium') !== 'firefox', deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [], fail = (t) => { errors.push(t); pageErrors.add(t); };
  page.on('console', (m) => m.type() === 'error' && fail(m.text().slice(0, 200)));
  page.on('pageerror', (e) => fail(`excepción: ${e.message.slice(0, 200)}`));
  page.on('requestfailed', (r) => r.resourceType() !== 'media' && fail(`red: ${r.url().slice(0, 120)} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400 && r.request().isNavigationRequest()) fail(`HTTP ${r.status()} en ${r.url().slice(0, 120)}`); });
  await page.addInitScript(installObservers);
  const cdp = opt('browser', 'chromium') === 'chromium' ? await context.newCDPSession(page) : null;
  if (cdp && flag('cpu')) await cdp.send('Emulation.setCPUThrottlingRate', { rate: +opt('cpu', 4) });
  if (settle) { await page.goto(url, { waitUntil: 'load' }); await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {}); await sleep(900); }
  return { context, page, cdp, errors };
}
const save = (name, data) => { mkdirSync(OUT, { recursive: true }); const f = join(OUT, name); writeFileSync(f, data); return rel(f); };

// ---------- comandos ----------
const run = {
  async inventory({ browser, url }) {
    const { page, errors } = await open(browser, url, { settle: !flag('load') });
    if (flag('load')) await page.goto(url, { waitUntil: 'domcontentloaded' });
    // Se muestrea varias veces: una transición corta puede empezar y acabar entre dos lecturas.
    let r, busy = true; const seen = new Map(), act = perform(page, opt('do'), url).finally(() => { busy = false; }); act.catch(() => {});
    for (let left = 8; left > 0; ) { r = await page.evaluate(readAnimations); for (const a of r.list) seen.set(`${a.kind}|${a.name}|${a.target}`, a); await sleep(50); if (!busy) left--; }
    await act; r.list = [...seen.values()];
    const rows = r.list.map((a) => ({ ...a, cost: a.props.some((p) => LAYOUT.test(p)) ? 'LAYOUT' : a.props.every((p) => CHEAP.test(p)) ? 'compositor*' : 'paint' }));
    const warnings = [];
    for (const a of rows) {
      if (a.cost === 'LAYOUT') warnings.push(`${a.target} anima ${a.props.filter((p) => LAYOUT.test(p)).join(', ')} (layout en cada fotograma)`);
      if (a.iterations === 'infinito') warnings.push(`${a.target} es infinita: comprueba si necesita pausa (WCAG 2.2.2) y si se detiene fuera de pantalla`);
    }
    if (!r.gsapVisible) warnings.push('gsap no está en window: si se importa como módulo, sus tweens no aparecen aquí (usa track)');
    return { ...r, list: rows, warnings, errors, note: '* candidato a compositor; que lo sea de verdad depende del motor y del elemento' };
  },

  async film({ browser, url }) {
    const { page, cdp } = await open(browser, url, { settle: !flag('load') });
    const N = +opt('frames', 12), focus = opt('focus'); let shots = [], script = flag('load') ? opt('do') : await prelude(page), start, box;
    const measure = async () => { if (!focus) return; for (const sel of focus.split(';')) { const b = await page.locator(sel.trim()).first().boundingBox({ timeout: 1500 }).catch(() => null); if (!b) continue; const p = 24, n = { x: Math.max(0, b.x - p), y: Math.max(0, b.y - p), r: Math.min(VP.width, b.x + b.width + p), b: Math.min(VP.height, b.y + b.height + p) }; box = box ? { x: Math.min(box.x, n.x), y: Math.min(box.y, n.y), r: Math.max(box.r, n.r), b: Math.max(box.b, n.b) } : n; } };
    if (!flag('load')) await measure();
    if (cdp) {
      cdp.on('Page.screencastFrame', async (f) => { shots.push({ t: f.metadata.timestamp * 1000, data: f.data }); await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: focus ? VP.width : 720, maxHeight: focus ? VP.height : 720, everyNthFrame: 1 });
      if (flag('load')) await page.goto(url, { waitUntil: 'commit' });
      start = Date.now(); await perform(page, script, url); await sleep(MS); await measure();
      await cdp.send('Page.stopScreencast');
    } else {
      if (flag('load')) await page.goto(url, { waitUntil: 'commit' });
      start = Date.now(); let end = Infinity; const act = perform(page, script, url).finally(() => { end = Date.now() + MS; });
      while (Date.now() < end) shots.push({ t: Date.now(), data: (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64') });
      await act; await measure();
    }
    // Se conserva un único fotograma anterior a la acción, como referencia del estado inicial.
    if (!flag('load')) shots = [...shots.filter((f) => f.t < start).slice(-1), ...shots.filter((f) => f.t >= start)];
    if (!shots.length) throw new Error('No se capturó ningún fotograma: nada cambió en pantalla');
    const t0 = shots[0].t, span = shots.at(-1).t - t0, zero = flag('load') ? t0 : start;
    const picked = [...new Set(Array.from({ length: Math.min(N, shots.length) }, (_, i) => { const want = t0 + (span * i) / Math.max(1, Math.min(N, shots.length) - 1); return shots.reduce((a, b) => (Math.abs(b.t - want) < Math.abs(a.t - want) ? b : a)); }))];
    const w = box ? box.r - box.x : VP.width, h = box ? box.b - box.y : VP.height, cols = w < h ? 6 : 4;
    const view = `aspect-ratio:${w}/${h};overflow:hidden;position:relative`, pic = box ? `position:absolute;max-width:none;width:${(VP.width / w) * 100}%;left:${(-box.x / w) * 100}%;top:${(-box.y / h) * 100}%` : 'width:100%';
    const sheet = await browser.newPage({ viewport: { width: 1600, height: 200 } });
    await sheet.setContent(`<style>body{margin:0;align-content:start;padding:12px;background:#777;display:grid;grid-template-columns:repeat(${cols},1fr);gap:10px;font:600 15px system-ui;color:#fff}img{display:block}figure{margin:0}figcaption{padding:3px 0}</style>${picked.map((s) => `<figure><div style="${view}"><img style="${pic}" src="data:image/jpeg;base64,${s.data}"></div><figcaption>${s.t < zero ? "antes" : `${Math.round(s.t - zero)} ms`}</figcaption></figure>`).join('')}`);
    mkdirSync(OUT, { recursive: true }); const f = join(OUT, `film-${VP.width}${flag('reduced') ? '-reduced' : ''}.png`);
    await sheet.screenshot({ path: f, fullPage: true });
    return { ...(focus && !box ? { focusWarning: `--focus "${focus}" no encontró nada visible: la tira es de la página entera` } : {}), sheet: rel(f), capturedFrames: shots.length, shown: picked.length, spanMs: Math.round(span), note: 'Tiempo 0 = inicio de la acción (los wait iniciales no cuentan). Chromium solo emite fotogramas cuando algo cambia' };
  },

  async track({ browser, url }) {
    const sels = opt('sel', '').split(';').map((s) => s.trim()).filter(Boolean);
    if (!sels.length) throw new Error('track necesita --sel "selector; otro"');
    const { page } = await open(browser, url, { settle: !flag('load') });
    if (flag('load')) await page.goto(url, { waitUntil: 'commit' });
    if (flag('load')) await page.waitForSelector(sels[0], { state: 'attached', timeout: 8000 });
    const script = await prelude(page);
    const rec = page.evaluate((s) => window.__motion.record(s), sels); rec.catch(() => {});
    await perform(page, script, url); await stopIn(page);
    const rows = await rec, report = {};
    sels.forEach((sel, k) => {
      const data = rows.map((r) => ({ t: r.t, ...(r.v[k] ?? {}) })).filter((r) => r.x !== undefined);
      if (data.length < 5) { report[sel] = { error: 'el selector no existe o desapareció' }; return; }
      const file = save(`track-${k}.csv`, 't,x,y,w,h,opacity\n' + data.map((r) => [r.t, r.x, r.y, r.w, r.h, r.o].map((v) => +(+v).toFixed(3)).join(',')).join('\n'));
      const channels = {}, jumps = [], shown = (r) => r.w + r.h > 0;
      const toggles = data.slice(1).flatMap((r, i) => (shown(r) === shown(data[i]) ? [] : [`${shown(r) ? 'aparece' : 'desaparece'} (t=${r.t.toFixed(0)})`]));   // display, popover, dialog o hidden
      for (const [key, name, min, jumpAt] of [['x', 'x', 1, 12], ['y', 'y', 1, 12], ['w', 'ancho', 1, 12], ['h', 'alto', 1, 12], ['o', 'opacidad', 0.03, 0.4]]) {
        const s = data.map((r) => [r.t, r[key]]), vals = s.map((p) => p[1]), range = Math.max(...vals) - Math.min(...vals);
        if (range < min) continue;
        const d = s.slice(1).map((p, i) => ({ t: p[0], dv: shown(data[i]) === shown(data[i + 1]) ? p[1] - s[i][1] : 0, dt: p[0] - s[i][0] }));
        d.forEach((p, i) => { const near = Math.max(Math.abs(d[i - 1]?.dv ?? 0), Math.abs(d[i + 1]?.dv ?? 0)); if (Math.abs(p.dv) > jumpAt && Math.abs(p.dv) > near * 4 && p.dt < 40) jumps.push(`${name} salta ${p.dv.toFixed(key === 'o' ? 2 : 0)} en ${p.dt.toFixed(0)} ms (t=${p.t.toFixed(0)})`); });
        if (key === 'o') { const i = vals.findIndex((v) => v < 0.2); if (i > 0 && Math.max(...vals.slice(0, i)) > 0.8 && Math.max(...vals.slice(i)) > 0.8) jumps.push('parpadeo: visible -> oculto -> visible'); }
        const net = vals.at(-1) - vals[0];
        let curve; try { curve = Math.abs(net) > range * 0.3 ? describe(s) : { note: 'vuelve cerca del origen: no se ajusta una curva única' }; } catch (e) { curve = { note: e.message }; }
        channels[name] = { range: +range.toFixed(2), ...curve };
      }
      report[sel] = { csv: file, samples: data.length, channels: Object.keys(channels).length ? channels : 'no se ha movido', toggles, jumps };
    });
    return report;
  },

  async perf({ browser, url }) {
    const { page, cdp } = await open(browser, url, { settle: !flag('load') });
    const metrics = async () => (cdp ? Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value])) : {});
    if (cdp) await cdp.send('Performance.enable');
    if (flag('load')) await page.goto(url, { waitUntil: 'commit' });
    const before = await metrics(), mark = await page.evaluate(() => { window.__motion.cls = 0; window.__motion.shifts = []; window.__motion.loaf = []; return performance.now(); });
    const rec = page.evaluate(() => window.__motion.record([])); rec.catch(() => {});
    await perform(page, opt('do'), url); await stopIn(page);
    const rows = (await rec).slice(1), after = await metrics();
    const m = await page.evaluate(() => ({ cls: window.__motion.cls, shifts: window.__motion.shifts, loaf: window.__motion.loaf }));
    const dts = rows.map((r) => r.dt).sort((a, b) => a - b), q = (p) => dts[Math.min(dts.length - 1, Math.floor(dts.length * p))], base = q(0.5);
    const diff = (k) => (after[k] === undefined ? undefined : +(after[k] - before[k]).toFixed(4));
    return { frames: dts.length, intervalMs: { p50: q(0.5), p95: q(0.95), max: dts.at(-1) }, lateFrames: dts.filter((d) => d > base * 1.6).length, longAnimationFrames: m.loaf.filter((l) => l.t >= mark - 50).slice(0, 8), layoutShift: +m.cls.toFixed(4), shifts: m.shifts.slice(0, 5), layouts: diff('LayoutCount'), styleRecalcs: diff('RecalcStyleCount'), layoutMs: Math.round((diff('LayoutDuration') ?? 0) * 1000), scriptMs: Math.round((diff('ScriptDuration') ?? 0) * 1000), cpuThrottle: flag('cpu') ? +opt('cpu', 4) : 1, note: 'Mide el hilo principal de este equipo en headless. Sirve para comparar antes/después, no para prometer FPS en otros dispositivos.' };
  },

  async leak({ browser, url }) {
    const cycle = opt('do'); if (!cycle) throw new Error('leak necesita --do con un ciclo que vuelva al estado inicial (abrir; cerrar)');
    const { page, cdp } = await open(browser, url); if (!cdp) throw new Error('leak requiere chromium');
    await cdp.send('Performance.enable');
    const snap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await sleep(80); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); const a = await page.evaluate(readAnimations); return { listeners: m.JSEventListeners, nodes: m.Nodes, heapKB: Math.round(m.JSHeapUsedSize / 1024), animations: a.list.length, scrollTriggers: a.scrollTriggers.length || (a.gsapHidden ? null : 0), canvas: a.canvas, gsapHidden: a.gsapHidden }; };
    const n = +opt('repeat', 10);
    for (let i = 0; i < 2; i++) await perform(page, cycle, url);              // calentamiento
    const a = await snap(); for (let i = 0; i < n; i++) await perform(page, cycle, url);
    const b = await snap(); for (let i = 0; i < n; i++) await perform(page, cycle, url);
    const c = await snap();
    const suspicious = Object.keys(a).filter((k) => k !== 'gsapHidden' && a[k] !== null).filter((k) => { const d1 = b[k] - a[k], d2 = c[k] - b[k]; return k === 'heapKB' ? d1 > 200 && d2 > 200 : d1 >= n * 0.5 && d2 >= n * 0.5; });
    return { cycles: n, snapshots: [a, b, c], suspicious, verdict: suspicious.length ? `crece en ambas tandas: ${suspicious.join(', ')}` : 'estable tras el calentamiento', ...(c.gsapHidden ? { warning: 'GSAP va empaquetado: sus tweens y ScrollTriggers NO se han contado. En desarrollo, expón window.ScrollTrigger = ScrollTrigger y repite' } : {}) };
  },

  async qa({ browser, url }) {
    const variants = [{ id: 'desktop', viewport: { width: 1440, height: 900 } }, { id: 'mobile', viewport: { width: 390, height: 844 }, touch: true }, { id: 'reduced', viewport: { width: 1440, height: 900 }, reduced: true }];
    mkdirSync(OUT, { recursive: true });
    const results = await Promise.all(variants.map(async (v) => {
      const { page, errors, context } = await open(browser, url, { ...v, settle: false });
      await page.goto(url, { waitUntil: 'load' }); await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
      await sleep(1400); await perform(page, opt('do'), url);
      await page.screenshot({ path: join(OUT, `qa-${v.id}-top.png`) });
      const live = await page.evaluate(readAnimations), loops = live.list.filter((a) => a.iterations === 'infinito' && a.state === 'running').map((a) => a.target);
      const sampleSel = await page.evaluate(() => { const v = [...document.querySelectorAll('h1,h2,h3,img,article,li,section > div')].slice(0, 40); v.forEach((n, i) => n.setAttribute('data-mp', i)); return v.map((_, i) => `[data-mp="${i}"]`); });
      let travel = 0, prev = null, mid = false; 
      // En una aplicación con carcasa fija no se desplaza el documento, sino un contenedor.
      const { H, inner } = await page.evaluate(() => {
        const d = document.scrollingElement, big = [...document.querySelectorAll('body *')].filter((n) => /auto|scroll/.test(getComputedStyle(n).overflowY) && n.scrollHeight > n.clientHeight + 40).sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
        const s = (window.__scroller = d.scrollHeight > innerHeight + 40 || !big ? d : big); return { H: s.scrollHeight, inner: s !== d };
      });
      for (let y = 0, guard = 0; y < H && guard < 60; y += v.viewport.height * 0.6, guard++) {
        if (v.touch || inner) await page.evaluate((d) => window.__scroller.scrollBy(0, d), v.viewport.height * 0.6); else await page.mouse.wheel(0, v.viewport.height * 0.6);
        await sleep(130);
        const s = await page.evaluate((q) => ({ sy: window.__scroller.scrollTop, v: window.__motion.sample(q) }), sampleSel);
        if (prev) s.v.forEach((n, i) => { const p = prev.v[i]; if (n && p) travel += Math.abs(n.x - p.x) + Math.min(Math.abs(n.y - p.y), Math.abs(n.y + s.sy - (p.y + prev.sy))); /* el mínimo descarta sticky y fixed */ });
        prev = s; if (!mid && y > H * 0.4) { mid = true; await page.screenshot({ path: join(OUT, `qa-${v.id}-mid.png`) }); }
      }
      await sleep(900); await page.screenshot({ path: join(OUT, `qa-${v.id}-end.png`) });
      const end = await page.evaluate(endState), cls = await page.evaluate(() => ({ cls: +window.__motion.cls.toFixed(4), worst: window.__motion.shifts.sort((a, b) => b.value - a.value).slice(0, 2) }));
      await context.close();
      return [v.id, { errors: [...new Set(errors)].slice(0, 6), ...end, ...cls, infiniteLoops: [...new Set(loops)].slice(0, 8), ...(live.gsapHidden ? { gsapHidden: true } : {}), spatialTravelPx: Math.round(travel) }];
    }));
    const r = Object.fromEntries(results), issues = [];
    for (const [id, x] of Object.entries(r)) {
      if (x.errors.length) issues.push(`${id}: ${x.errors.length} error(es) de consola/red`);
      if (x.hiddenCount) issues.push(`${id}: ${x.hiddenCount} elemento(s) con contenido siguen ocultos tras recorrer la página`);
      if (x.cover) issues.push(`${id}: ${x.cover} sigue cubriendo toda la pantalla (tapa el contenido o captura los clics)`);
      if (x.stuckInert) issues.push(`${id}: el contenido principal sigue inert: no se puede usar`);
      if (x.overflowX > 1) issues.push(`${id}: desbordamiento horizontal de ${x.overflowX}px`);
      if (x.cls > 0.1) issues.push(`${id}: CLS ${x.cls}`);
    }
    if (r.reduced.infiniteLoops.length) issues.push(`reduced: siguen ${r.reduced.infiniteLoops.length} bucle(s) infinitos`);
    if (r.desktop.spatialTravelPx > 400 && r.reduced.spatialTravelPx > r.desktop.spatialTravelPx * 0.6) issues.push('reduced: el desplazamiento espacial apenas baja respecto a la versión normal');
    return { issues, ...(r.desktop.gsapHidden ? { warning: 'GSAP va empaquetado: sus bucles infinitos no se han contado' } : {}), variants: r, screenshots: `${rel(OUT)}${sep}qa-*.png (míralas: este comando no juzga la calidad visual)` };
  },
};

let site, browser, code = 0;
try {
  site = await resolveUrl(target);
  const l = await launch(); browser = l.browser;
  const result = await run[command]({ browser, url: site.url });
  const doc = { command, target, browser: l.info, viewport: command === 'qa' ? 'varios' : `${VP.width}x${VP.height}`, reducedMotion: flag('reduced'), ...(command !== 'qa' && pageErrors.size ? { warning: 'La página da errores: este resultado puede no significar nada', pageErrors: [...pageErrors].slice(0, 6) } : {}), ...result };
  save(`${command}.json`, JSON.stringify(doc, null, 2));
  console.log(JSON.stringify(doc, null, flag('json') ? 0 : 2));
  if (command === 'qa' && result.issues.length) code = 1;
} catch (e) { console.error(`Error: ${e.message}`); code = 3; }
finally { await browser?.close().catch(() => {}); site?.close(); process.exit(code); }
