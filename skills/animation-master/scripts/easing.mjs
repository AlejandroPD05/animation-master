#!/usr/bin/env node
/**
 * easing.mjs — curvas de movimiento medibles. Sin dependencias.
 *
 *   node easing.mjs fit muestras.csv [--x t --y value]   ajusta cubic-bezier y muelle a datos reales
 *   node easing.mjs spring --duration 0.5 --bounce 0.2    muelle -> linear() de CSS
 *   node easing.mjs spring --stiffness 300 --damping 30 [--mass 1]
 *   node easing.mjs bezier 0.16,1,0.3,1                   progreso y velocidad por tramos
 *
 * También se importa: { bezier, fitBezier, fitSpring, spring, toLinear, normalise }
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function bezier(x1, y1, x2, y2) {
  const c = (a, b, t) => 3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t * t + t ** 3;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 30; i++) {            // bisección: x(t) es monótona si x1,x2 están en [0,1]
      const v = c(x1, x2, t);
      if (Math.abs(v - x) < 1e-6) break;
      if (v < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return c(y1, y2, t);
  };
}

/** Respuesta al escalón de un muelle amortiguado. t en segundos, v0 en unidades de recorrido por segundo. */
export function spring({ stiffness = 170, damping = 26, mass = 1, velocity = 0 }) {
  const w0 = Math.sqrt(stiffness / mass);
  const z = damping / (2 * Math.sqrt(stiffness * mass));
  if (z < 0.9999) {
    const wd = w0 * Math.sqrt(1 - z * z);
    return (t) => 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0 - velocity) / wd) * Math.sin(wd * t));
  }
  if (z < 1.0001) return (t) => 1 - Math.exp(-w0 * t) * (1 + (w0 - velocity) * t);
  const s = w0 * Math.sqrt(z * z - 1), a = -z * w0 + s, b = -z * w0 - s;
  const A = (velocity + b) / (a - b), B = -1 - A;
  return (t) => 1 + A * Math.exp(a * t) + B * Math.exp(b * t);
}

/** duración perceptual + rebote -> parámetros físicos (bounce 0 = crítico, 1 = sin amortiguar). */
export function fromPerceptual({ duration = 0.5, bounce = 0, mass = 1 }) {
  const w0 = (2 * Math.PI) / duration;
  return { stiffness: w0 * w0 * mass, damping: 2 * (1 - bounce) * w0 * mass, mass };
}

export function settleTime(fn, eps = 0.002, max = 10) {
  let last = 0;
  for (let t = 0; t <= max; t += 1 / 240) if (Math.abs(fn(t) - 1) > eps) last = t;
  return Math.min(max, last + 1 / 240);
}

/** Muestrea fn en [0,dur] y lo reduce (Ramer-Douglas-Peucker) a un linear() compacto. */
export function toLinear(fn, dur, tolerance = 0.002) {
  const n = 240;
  const pts = Array.from({ length: n + 1 }, (_, i) => [i / n, fn((i / n) * dur)]);
  pts[0][1] = 0; pts[n][1] = 1;
  const keep = new Set([0, n]);
  (function rdp(a, b) {
    let worst = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      const k = (pts[i][0] - pts[a][0]) / (pts[b][0] - pts[a][0]);
      const d = Math.abs(pts[i][1] - (pts[a][1] + k * (pts[b][1] - pts[a][1])));
      if (d > worst) { worst = d; at = i; }
    }
    if (worst > tolerance) { keep.add(at); rdp(a, at); rdp(at, b); }
  })(0, n);
  const num = (v, d) => String(+v.toFixed(d));
  return `linear(${[...keep].sort((a, b) => a - b).map((i) =>
    i === 0 || i === n ? num(pts[i][1], 3) : `${num(pts[i][1], 3)} ${num(pts[i][0] * 100, 1)}%`).join(', ')})`;
}

/** Recorta reposo inicial/final y normaliza a [0,1] x [0,1]. samples: [[ms, valor], ...] */
export function normalise(samples, restFraction = 0.004) {
  const s = samples.filter(([t, v]) => Number.isFinite(t) && Number.isFinite(v)).sort((a, b) => a[0] - b[0]);
  if (s.length < 5) throw new Error('Hacen falta al menos 5 muestras válidas');
  const tail = s.slice(-Math.max(1, Math.round(s.length * 0.04)));
  const from = s[0][1], to = tail.reduce((a, [, v]) => a + v, 0) / tail.length;
  const span = to - from;
  if (Math.abs(span) < 1e-6) throw new Error('El valor no cambia entre el principio y el final: elige otra propiedad');
  const eps = Math.abs(span) * restFraction;
  let a = s.findIndex(([, v]) => Math.abs(v - from) > eps);
  let b = s.length - 1;
  while (b > 0 && Math.abs(s[b][1] - to) <= eps) b--;
  a = Math.max(0, a - 1); b = Math.min(s.length - 1, b + 1);
  const t0 = s[a][0], dur = s[b][0] - t0;
  return { from, to, start: t0, duration: dur, points: s.slice(a, b + 1).map(([t, v]) => [(t - t0) / dur, (v - from) / span]) };
}

function nelderMead(f, x0, step, iters = 400) {
  const n = x0.length;
  let S = [x0, ...x0.map((_, i) => x0.map((v, j) => (i === j ? v + step[i] : v)))].map((x) => ({ x, f: f(x) }));
  for (let k = 0; k < iters; k++) {
    S.sort((a, b) => a.f - b.f);
    if (S[n].f - S[0].f < 1e-10) break;
    const c = x0.map((_, j) => S.slice(0, n).reduce((a, p) => a + p.x[j], 0) / n);
    const at = (m) => { const x = c.map((v, j) => v + m * (S[n].x[j] - v)); return { x, f: f(x) }; };
    const r = at(-1);
    if (r.f < S[0].f) { const e = at(-2); S[n] = e.f < r.f ? e : r; }
    else if (r.f < S[n - 1].f) S[n] = r;
    else { const q = at(0.5); if (q.f < S[n].f) S[n] = q; else S = S.map((p, i) => i ? (() => { const x = p.x.map((v, j) => (v + S[0].x[j]) / 2); return { x, f: f(x) }; })() : p); }
  }
  return S.sort((a, b) => a.f - b.f)[0];
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const NAMED = {
  linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1],
  'expo-out': [0.16, 1, 0.3, 1], 'cubic-out': [0.33, 1, 0.68, 1], 'quint-out': [0.22, 1, 0.36, 1], 'cubic-in-out': [0.65, 0, 0.35, 1], 'back-out': [0.34, 1.56, 0.64, 1],
  'cubic-in': [0.32, 0, 0.67, 0], 'quint-in': [0.64, 0, 0.78, 0], 'expo-in-out': [0.87, 0, 0.13, 1],
};

/**
 * Ajusta cubic-bezier junto con inicio y duración reales: las curvas con extremos suaves parecen
 * empezar tarde y acabar pronto, y recortar por umbral falsea la curva. Tiempos relativos al recorte.
 */
export function fitBezier(points) {
  const rest = [-0.2, -0.15, -0.1, -0.05].map((t) => [t, 0]).concat([1.05, 1.1, 1.15, 1.2].map((t) => [t, 1]));
  const pts = [...points, ...rest];
  const rms = (f, t0, d) => Math.sqrt(pts.reduce((a, [t, v]) => a + (f((t - t0) / d) - v) ** 2, 0) / pts.length);
  const span = (t0, d) => Math.max(0, -0.25 - t0) + Math.max(0, t0 - 0.1) + Math.max(0, 0.8 - d) + Math.max(0, d - 1.5);
  const out = (v) => Math.max(0, -v) + Math.max(0, v - 1);
  const named = Object.entries(NAMED).map(([name, p]) => { const f = bezier(...p); const r = nelderMead(([t0, d]) => rms(f, t0, d) + span(t0, d), [0, 1], [-0.04, 0.08], 80); return { name, p, t0: r.x[0], d: r.x[1], rmse: r.f }; }).sort((a, b) => a.rmse - b.rmse);
  const cost = ([a, b, c, d, t0, dur]) => rms(bezier(clamp(a, 0, 1), b, clamp(c, 0, 1), d), t0, dur) + out(a) + out(c) + span(t0, dur);
  const free = named.slice(0, 3).map((n) => nelderMead(cost, [...n.p, n.t0, n.d], [0.08, 0.08, -0.08, -0.08, -0.02, 0.04], 500)).sort((a, b) => a.f - b.f)[0];
  const n0 = named[0];
  // Si una curva con nombre explica los datos casi igual de bien, es la explicación más probable.
  const useNamed = n0.rmse < Math.max(0.006, free.f * 1.6);
  const x = useNamed ? [...n0.p, n0.t0, n0.d] : free.x;
  const p = [clamp(x[0], 0, 1), x[1], clamp(x[2], 0, 1), x[3]].map((v) => +v.toFixed(3));
  return { css: `cubic-bezier(${p.join(', ')})`, params: p, offset: x[4], scale: x[5], rmse: +(useNamed ? n0.rmse : free.f).toFixed(4), closestNamed: { name: n0.name, rmse: +n0.rmse.toFixed(4) } };
}

export function fitSpring(points, durationMs) {
  const T = durationMs / 1000;
  const err = ([lw, z]) => { const w = Math.exp(lw); const f = spring({ stiffness: w * w, damping: 2 * clamp(z, 0.05, 4) * w }); return Math.sqrt(points.reduce((a, [t, v]) => a + (f(t * T) - v) ** 2, 0) / points.length); };
  const best = [0.3, 0.6, 0.9, 1.2].flatMap((z) => [3, 6, 12].map((k) => nelderMead(err, [Math.log(k / T), z], [0.3, 0.15], 200))).sort((a, b) => a.f - b.f)[0];
  const w = Math.exp(best.x[0]), z = clamp(best.x[1], 0.05, 4);
  return { stiffness: +(w * w).toFixed(1), damping: +(2 * z * w).toFixed(2), mass: 1, dampingRatio: +z.toFixed(3), rmse: +best.f.toFixed(4) };
}

/** Diagnóstico completo de una serie [[ms, valor]]. */
export function describe(samples) {
  const n = normalise(samples);
  const peak = Math.max(...n.points.map((p) => p[1]));
  const s = fitSpring(n.points, n.duration);
  const { offset, scale, ...b } = fitBezier(n.points);
  const overshoot = +(Math.max(0, peak - 1) * 100).toFixed(1);
  const pick = s.rmse < b.rmse * 0.7 ? 'spring' : 'bezier';
  return { from: +n.from.toFixed(2), to: +n.to.toFixed(2), startMs: Math.round(n.start + (pick === 'bezier' ? offset * n.duration : 0)), durationMs: Math.round(n.duration * (pick === 'bezier' ? scale : 1)), overshootPct: overshoot, bezier: b, spring: s, bestFit: pick,
    confidence: Math.min(b.rmse, s.rmse) < 0.012 ? 'alta' : Math.min(b.rmse, s.rmse) < 0.035 ? 'media' : 'baja: puede haber varias fases, un delay interno o ruido de medida' };
}

function main(argv) {
  const [cmd, ...rest] = argv;
  const opt = (k, d) => { const i = rest.indexOf(`--${k}`); return i >= 0 ? rest[i + 1] : d; };
  if (cmd === 'fit') {
    const rows = readFileSync(rest[0], 'utf8').trim().split(/\r?\n/).map((l) => l.split(','));
    const head = rows.shift().map((h) => h.trim());
    const xi = head.indexOf(opt('x', 't')), yi = head.indexOf(opt('y', 'value'));
    if (xi < 0 || yi < 0) throw new Error(`Columnas no encontradas. Disponibles: ${head.join(', ')}`);
    console.log(JSON.stringify(describe(rows.map((r) => [+r[xi], +r[yi]])), null, 2));
  } else if (cmd === 'spring') {
    const p = opt('stiffness') ? { stiffness: +opt('stiffness'), damping: +opt('damping', 26), mass: +opt('mass', 1) } : fromPerceptual({ duration: +opt('duration', 0.5), bounce: +opt('bounce', 0) });
    const f = spring(p), T = settleTime(f);
    console.log(`/* stiffness ${+p.stiffness.toFixed(1)} · damping ${+p.damping.toFixed(2)} · mass ${p.mass} */`);
    console.log(`--spring-duration: ${Math.round(T * 1000)}ms;\n--spring-ease: ${toLinear(f, T)};`);
  } else if (cmd === 'bezier') {
    const f = bezier(...rest[0].split(',').map(Number));
    for (let i = 0; i <= 10; i++) { const t = i / 10; console.log(`${String(i * 10).padStart(3)}%  progreso ${f(t).toFixed(3)}  velocidad ${((f(Math.min(1, t + 0.005)) - f(Math.max(0, t - 0.005))) / (Math.min(1, t + 0.005) - Math.max(0, t - 0.005))).toFixed(2)}`); }
  } else { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].replace(/^.*\/\*\*/s, '')); process.exitCode = cmd ? 2 : 0; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { try { main(process.argv.slice(2)); } catch (e) { console.error(`Error: ${e.message}`); process.exitCode = 1; } }
