const calm = matchMedia('(prefers-reduced-motion: reduce)');
const es = document.documentElement.lang === 'es';
const css = getComputedStyle(document.documentElement), INK = css.getPropertyValue('--ink'), RULE = css.getPropertyValue('--rule-soft');
const SPAN = 1300;                                             // ms que caben en la hoja

/* ---------- Los dos menús ---------- */
const bad = (() => {                                           // Los fallos son reales: origen fijo y un temporizador que nadie cancela.
  const root = document.querySelector('.bad'), el = root.querySelector('.drawer'); el.hidden = true;
  const run = (from, to) => el.animate([{ transform: from }, { transform: to }], { duration: calm.matches ? 0 : 320, easing: 'ease', fill: 'forwards' });
  return { root, el, set(open) {
    if (open) { el.hidden = false; run('translateX(-101%)', 'none'); }
    else { run('none', 'translateX(-101%)'); setTimeout(() => { el.hidden = true; }, 420); }
  } };
})();
const good = (() => {                                          // Un estado y una transición: siempre sale de donde está.
  const root = document.querySelector('.good');
  const el = root.querySelector('.drawer');
  return { root, el, set: (open) => root.classList.toggle('open', open) };
})();

/* ---------- La hoja: posición del borde en cada fotograma ---------- */
const takes = [bad, good].map((t) => ({ ...t, stage: t.root.querySelector('.stage'), canvas: t.root.querySelector('canvas'), note: t.root.querySelector('.verdict'), marks: [], color: getComputedStyle(t.root).getPropertyValue('--c') }));
let open = false, presses = [], t0 = 0, raf = 0, drawn = false;

function edge(t) {
  const s = t.stage.getBoundingClientRect(), hidden = t.el.hidden || getComputedStyle(t.el).visibility === 'hidden';
  return hidden ? 0 : Math.min(1, Math.max(0, (t.el.getBoundingClientRect().right - s.left) / s.width));
}
const jumps = (marks) => marks.reduce((out, m, i) => {         // más de una quinta parte del ancho en un fotograma no es velocidad: es un corte
  const p = marks[i - 1]; if (p && Math.abs(m.x - p.x) > 0.2 && m.t - p.t < 34) out.push(i); return out;
}, []);
function draw(t) {
  const r = t.canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2), W = Math.round(r.width * d), H = Math.round(r.height * d);
  if (t.canvas.width !== W || t.canvas.height !== H) { t.canvas.width = W; t.canvas.height = H; }
  const c = t.canvas.getContext('2d'), y = (ms) => 6 + ms / SPAN * (r.height - 14);
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, r.width, r.height);
  c.lineWidth = 1;
  for (let ms = 0, n = 0; ms <= SPAN; ms += 1000 / 24, n++) { c.strokeStyle = n % 6 ? RULE : '#a8d2e8'; c.beginPath(); c.moveTo(0, Math.round(y(ms)) + .5); c.lineTo(r.width, Math.round(y(ms)) + .5); c.stroke(); }
  c.fillStyle = INK; for (const p of presses) { c.beginPath(); c.moveTo(r.width - 1, y(p) - 5); c.lineTo(r.width - 9, y(p)); c.lineTo(r.width - 1, y(p) + 5); c.fill(); }
  const cut = new Set(jumps(t.marks));
  t.marks.forEach((m, i) => {
    const p = t.marks[i - 1], x = Math.max(3, m.x * r.width);
    if (cut.has(i)) { c.strokeStyle = t.color; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(Math.max(3, p.x * r.width), y(p.t)); c.lineTo(x, y(m.t)); c.stroke(); c.setLineDash([]); }
    c.fillStyle = t.color; c.fillRect(x - 1.5, y(m.t) - 1.5, 3, 5);
  });
}
function judge(t) {
  const n = jumps(t.marks).length, end = t.marks.at(-1).x > 0.5;
  const w = es ? { cut: n === 1 ? 'Un salto.' : `${n} saltos.`, none: 'Ningún salto.', lost: 'Debía quedar abierto y ha desaparecido.', ok: open ? 'Queda abierto, como pediste.' : 'Queda cerrado, como pediste.' }
    : { cut: n === 1 ? 'One jump.' : `${n} jumps.`, none: 'No jumps.', lost: 'It should be open, and it has vanished.', ok: open ? 'It stays open, as you asked.' : 'It stays closed, as you asked.' };
  const how = calm.matches ? (es ? 'Sin movimiento, como pide tu sistema.' : 'No motion, as your system asks.') : n ? w.cut : w.none;
  t.note.textContent = `${how} ${end === open ? w.ok : w.lost}`;
}
function record() {
  const now = performance.now() - t0;
  for (const t of takes) { t.marks.push({ t: now, x: edge(t) }); draw(t); }
  if (now < SPAN) raf = requestAnimationFrame(record); else { raf = 0; takes.forEach(judge); }
}
function press() {
  if (!raf) { presses = []; t0 = performance.now(); for (const t of takes) { t.marks = [{ t: 0, x: edge(t) }]; t.note.textContent = ''; } raf = requestAnimationFrame(record); }
  presses.push(performance.now() - t0); open = !open; bad.set(open); good.set(open);
}
/* Tres pulsaciones desde cerrado: abrir, cerrar, abrir. Con 130 ms entre ellas, ninguna animación llega a acabar. */
function triple() {
  if (raf) return;
  if (open) { open = false; bad.root.querySelector('.drawer').getAnimations().forEach((a) => a.cancel()); bad.el.hidden = true; good.el.style.transition = 'none'; good.set(false); good.el.offsetWidth; good.el.style.transition = ''; }
  press(); setTimeout(press, 130); setTimeout(press, 260);
}
document.getElementById('toggle').addEventListener('click', () => { drawn = true; press(); });
document.getElementById('triple').addEventListener('click', () => { drawn = true; triple(); });
takes.forEach(draw); addEventListener('resize', () => takes.forEach(draw));
if (!calm.matches) {                                           // El momento principal: la hoja se dibuja sola una vez, cuando ya se ve.
  const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { io.disconnect(); setTimeout(() => drawn || triple(), 700); } }, { threshold: 0.5 });
  document.fonts.ready.then(() => io.observe(document.querySelector('.pair')));
}

/* ---------- El caso: vídeo y entrega con el mismo reloj ---------- */
(() => {
  const duet = document.getElementById('duet'), video = duet.querySelector('video'), frame = duet.querySelector('iframe'), pane = frame.parentElement;
  const seek = document.getElementById('duet-seek'), out = document.getElementById('duet-out'), play = document.getElementById('duet-play'), END = +seek.max;
  const LEAD = 100;                                            // El vídeo tiene un poco más de espera al principio que la página.
  const clock = { t: +seek.value }; let anims = [], tween;
  video.controls = false;
  const show = () => {
    const t = Math.min(clock.t, END); video.currentTime = t / 1000; for (const a of anims) a.currentTime = t - LEAD;
    seek.value = t; out.textContent = `${Math.round(t)} ms`; seek.setAttribute('aria-valuetext', out.textContent);
  };
  const adopt = () => {                                        // Al acabar, las animaciones desaparecen de getAnimations(): se relanzan para poder guardarlas.
    const doc = frame.contentDocument; if (!doc?.querySelector('.walk')) return;
    const els = doc.querySelectorAll('.walk, .walk:last-child h2'); els.forEach((e) => { e.style.animation = 'none'; }); doc.body.offsetWidth; els.forEach((e) => { e.style.animation = ''; });
    anims = doc.getAnimations(); anims.forEach((a) => a.pause()); show();
  };
  frame.addEventListener('load', adopt); if (frame.contentDocument?.readyState === 'complete') adopt();
  video.addEventListener('loadedmetadata', show);
  new IntersectionObserver((e, io) => {                        // En memoria: así salta a cualquier instante aunque el servidor no admita peticiones por rango.
    if (!e[0].isIntersecting) return; io.disconnect();
    fetch(video.currentSrc || video.src).then((r) => r.blob()).then((b) => { video.src = URL.createObjectURL(b); }).catch(() => {});
  }, { rootMargin: '600px' }).observe(duet);
  const label = (on) => { play.textContent = on ? (es ? 'Pausar' : 'Pause') : (es ? 'Ver a cámara lenta' : 'Play in slow motion'); };
  if (window.gsap) play.addEventListener('click', () => {
    if (tween?.isActive()) { tween.kill(); label(false); return; }
    if (clock.t >= END) clock.t = 0;
    tween = gsap.to(clock, { t: END, duration: (END - clock.t) / 250, ease: 'none', onUpdate: show, onComplete: () => label(false) }); label(true);   // cuatro veces más lento que el original
  }); else play.hidden = true;
  seek.addEventListener('input', () => { tween?.kill(); label(false); clock.t = +seek.value; show(); });
})();

/* ---------- La portada: se abre cuando ya se está mirando ---------- */
(() => {
  for (const f of document.querySelectorAll('.pane iframe')) new ResizeObserver(() => { const w = f.parentElement.clientWidth; f.style.setProperty('--fit', w / 1280); f.style.setProperty('--fit-phone', w / 390); }).observe(f.parentElement);
  const after = document.getElementById('night'), src = new URL(after.dataset.src, document.baseURI).href;
  const open = () => after.contentWindow.location.replace(src);
  new IntersectionObserver((e, io) => { if (e[0].isIntersecting) { io.disconnect(); open(); } }, { threshold: 0.45 }).observe(after.parentElement);
  document.getElementById('night-again').addEventListener('click', open);
})();

/* ---------- Scroll suave ---------- */
if (window.Lenis) {                                            // respeta por sí mismo prefers-reduced-motion
  const lenis = new Lenis({ autoRaf: true, anchors: true });
  // Si el navegador acaba de saltar (tecla Inicio, foco), Lenis aún calcula el destino desde la posición vieja: se pone al día antes.
  document.addEventListener('click', (e) => { if (e.target.closest?.('a[href^="#"]')) lenis.reset(); }, true);
}

/* ---------- Copiar ---------- */
for (const b of document.querySelectorAll('.copy')) {
  const label = b.textContent; let back;
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.previousElementSibling.textContent); b.textContent = es ? 'Copiado' : 'Copied'; }
    catch { getSelection().selectAllChildren(b.previousElementSibling); b.textContent = es ? 'Seleccionado' : 'Selected'; }
    clearTimeout(back); back = setTimeout(() => { b.textContent = label; }, 1600);
  });
}
