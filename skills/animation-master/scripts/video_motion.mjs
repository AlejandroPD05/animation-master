#!/usr/bin/env node
/**
 * video_motion.mjs — convierte un vídeo o GIF de referencia en datos de movimiento. Requiere ffmpeg y ffprobe.
 *
 *   node video_motion.mjs sheet  ref.mp4 [--from 1.2] [--to 2.4] [--cols 5] [--count 20]
 *        hoja de contactos + tabla celda -> tiempo real
 *   node video_motion.mjs energy ref.mp4 [--from] [--to]
 *        cuándo se mueve algo, dónde y qué fases hay (inicio, pico, fin)
 *   node video_motion.mjs track  ref.mp4 --box x,y,w,h --from 1.2 --to 2.4
 *        sigue ese recuadro (px del vídeo, tomado en --from) -> CSV + duración y curva ajustadas
 *
 *   --out DIR (por defecto ./.motion-probe)
 * Los tiempos salen de los timestamps del archivo, así que sirve para grabaciones de pantalla con FPS variable.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe } from './easing.mjs';

const argv = process.argv.slice(2), [cmd, file] = argv;
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
if (!['sheet', 'energy', 'track'].includes(cmd) || !file) { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].replace(/^[\s\S]*?\/\*\*/, '').replace(/^ \* ?/gm, '')); process.exit(cmd ? 2 : 0); }
const OUT = resolve(opt('out', '.motion-probe'));
const sh = (bin, args, binary) => {
  const r = spawnSync(bin, args, { maxBuffer: 1 << 30, encoding: binary ? 'buffer' : 'utf8' });
  if (r.error) throw new Error(r.error.code === 'ENOENT' ? `Falta ${bin} en el PATH` : r.error.message);
  if (r.status) throw new Error(`${bin}: ${String(r.stderr).trim().split('\n').slice(-2).join(' ')}`);
  return r.stdout;
};

function load() {
  if (!existsSync(file)) throw new Error(`No existe: ${file}`);
  const j = JSON.parse(sh('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,avg_frame_rate,r_frame_rate:frame=best_effort_timestamp_time', '-of', 'json', file]));
  const s = j.streams[0], all = j.frames.map((f) => +f.best_effort_timestamp_time);
  const from = +opt('from', 0), to = +opt('to', Infinity);
  const idx = all.map((t, i) => i).filter((i) => all[i] >= from - 1e-4 && all[i] <= to + 1e-4);
  if (idx.length < 2) throw new Error('El tramo elegido tiene menos de 2 fotogramas');
  const gaps = idx.slice(1).map((i) => all[i] - all[i - 1]).sort((a, b) => a - b);
  return { w: s.width, h: s.height, first: idx[0], last: idx.at(-1), times: idx.map((i) => all[i]), fps: +(1 / gaps[gaps.length >> 1]).toFixed(2), variable: gaps.at(-1) > gaps[0] * 1.5 };
}
function gray(v, maxW) {
  const W = Math.min(maxW, v.w) & ~1, H = Math.round((v.h * W) / v.w) & ~1;
  if (W * H * v.times.length > 9e8) throw new Error('Tramo demasiado largo: acótalo con --from y --to');
  const buf = sh('ffmpeg', ['-v', 'error', '-i', file, '-vf', `select='between(n,${v.first},${v.last})',scale=${W}:${H},format=gray`, '-fps_mode', 'passthrough', '-f', 'rawvideo', '-'], true);
  const n = Math.min(v.times.length, Math.floor(buf.length / (W * H)));
  return { W, H, n, k: v.w / W, at: (i) => buf.subarray(i * W * H, (i + 1) * W * H) };
}
const ms = (t) => Math.round(t * 1000);

const run = {
  sheet(v) {
    const count = Math.min(+opt('count', 20), v.times.length), cols = +opt('cols', 5);
    const pick = [...new Set(Array.from({ length: count }, (_, i) => Math.round((i * (v.times.length - 1)) / Math.max(1, count - 1))))];
    mkdirSync(OUT, { recursive: true }); const out = join(OUT, 'sheet.png');
    const sel = pick.map((i) => `eq(n,${v.first + i})`).join('+');
    sh('ffmpeg', ['-v', 'error', '-y', '-i', file, '-vf', `select='${sel}',scale='min(480,iw)':-2,tile=${cols}x${Math.ceil(pick.length / cols)}:padding=6:color=gray`, '-fps_mode', 'passthrough', '-frames:v', '1', '-update', '1', out]);
    return { sheet: out, order: 'izquierda a derecha, de arriba abajo', cells: pick.map((i, c) => ({ cell: c + 1, ms: ms(v.times[i]) })) };
  },
  energy(v) {
    const g = gray(v, 200), rows = [];
    for (let i = 1; i < g.n; i++) {
      const a = g.at(i - 1), b = g.at(i); let sum = 0, cnt = 0, x0 = g.W, x1 = 0, y0 = g.H, y1 = 0;
      for (let p = 0; p < a.length; p++) { const d = Math.abs(a[p] - b[p]); if (d > 10) { sum += d; cnt++; const x = p % g.W, y = (p / g.W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      const dt = v.times[i] - v.times[i - 1];
      rows.push({ t: v.times[i], e: sum / a.length / 255 / Math.max(dt, 1e-3), area: cnt / a.length, box: cnt ? [x0, y0, x1 - x0 + 1, y1 - y0 + 1].map((q) => Math.round(q * g.k)) : null });
    }
    const top = Math.max(...rows.map((r) => r.e)), thr = top * 0.02, phases = []; let cur = null, quiet = 0;
    for (const r of rows) {
      if (r.e > thr) { cur ??= { start: r.t, peak: r, boxes: [], maxArea: 0 }; cur.end = r.t; if (r.e > cur.peak.e) cur.peak = r; cur.boxes.push(r.box); cur.maxArea = Math.max(cur.maxArea, r.area); quiet = 0; }
      else if (cur && ++quiet > 3) { phases.push(cur); cur = null; }
    }
    if (cur) phases.push(cur);
    mkdirSync(OUT, { recursive: true }); const csv = join(OUT, 'energy.csv');
    writeFileSync(csv, 't,energy,area\n' + rows.map((r) => `${ms(r.t)},${r.e.toFixed(4)},${r.area.toFixed(4)}`).join('\n'));
    return { csv, phases: phases.map((p) => { const b = p.boxes.filter(Boolean), x = Math.min(...b.map((q) => q[0])), y = Math.min(...b.map((q) => q[1])); const at = (p.peak.t - p.start) / Math.max(1e-3, p.end - p.start); return { startMs: ms(p.start), endMs: ms(p.end), durationMs: ms(p.end - p.start), peakAt: +at.toFixed(2), region: [x, y, Math.max(...b.map((q) => q[0] + q[2])) - x, Math.max(...b.map((q) => q[1] + q[3])) - y], hint: p.maxArea > 0.7 && p.end - p.start < 0.08 ? 'corte o cambio de plano' : at < 0.33 ? 'arranca rápido y frena (ease-out)' : at > 0.66 ? 'acelera hasta el final (ease-in)' : 'simétrica o varias capas solapadas' }; }) };
  },
  track(v) {
    const box = opt('box', '').split(',').map(Number); if (box.length !== 4 || box.some(Number.isNaN)) throw new Error('track necesita --box x,y,w,h');
    const g = gray(v, 640), [bx, by, bw, bh] = box.map((q) => Math.round(q / g.k));
    const w = Math.max(4, bw), h = Math.max(4, bh); if (bx < 0 || by < 0 || bx + w > g.W || by + h > g.H) throw new Error('El recuadro se sale del vídeo');
    const step = Math.max(1, Math.round(Math.sqrt((w * h) / 900))), pts = [];
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) pts.push([x, y]);
    const ref = g.at(0), tpl = pts.map(([x, y]) => ref[(by + y) * g.W + bx + x]);
    const mean = tpl.reduce((a, q) => a + q, 0) / tpl.length;
    if (tpl.reduce((a, q) => a + (q - mean) ** 2, 0) / tpl.length < 30) throw new Error('El recuadro es casi liso: elige uno con bordes o texto');
    const score = (img, X, Y) => { if (X < 0 || Y < 0 || X + w > g.W || Y + h > g.H) return Infinity; let s = 0; for (let i = 0; i < pts.length; i++) { const d = img[(Y + pts[i][1]) * g.W + X + pts[i][0]] - tpl[i]; s += d * d; } return s / pts.length; };
    const sub = (a, b, c) => { const d = a + c - 2 * b; return Number.isFinite(d) && d > 1e-6 ? Math.max(-0.5, Math.min(0.5, (a - c) / (2 * d))) : 0; };
    let px = bx, py = by, vx = 0, vy = 0; const rows = []; let worst = 0;
    for (let i = 0; i < g.n; i++) {
      const img = g.at(i), R = Math.round(Math.max(14, g.W * 0.07)), cx = Math.round(px + vx), cy = Math.round(py + vy); let best = Infinity, X = px, Y = py;
      for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) { const s = score(img, x, y); if (s < best) { best = s; X = x; Y = y; } }
      vx = X - px; vy = Y - py; px = X; py = Y; worst = Math.max(worst, best);
      rows.push([v.times[i] * 1000, (X + sub(score(img, X - 1, Y), best, score(img, X + 1, Y))) * g.k, (Y + sub(score(img, X, Y - 1), best, score(img, X, Y + 1))) * g.k, best]);
    }
    mkdirSync(OUT, { recursive: true }); const csv = join(OUT, 'video-track.csv');
    writeFileSync(csv, 't,x,y,error\n' + rows.map((r) => r.map((q) => +q.toFixed(2)).join(',')).join('\n'));
    const ch = {}; for (const [n, k] of [['x', 1], ['y', 2]]) { const s = rows.map((r) => [r[0], r[k]]), q = s.map((p) => p[1]); if (Math.max(...q) - Math.min(...q) > 3) try { ch[n] = describe(s); } catch (e) { ch[n] = { note: e.message }; } }
    return { csv, frames: rows.length, channels: Object.keys(ch).length ? ch : 'el recuadro no se mueve', matchError: +Math.sqrt(worst).toFixed(1), reliability: Math.sqrt(worst) < 18 ? 'buena' : 'dudosa: el elemento cambia de escala, giro, opacidad o queda tapado; confirma con sheet' };
  },
};
try {
  const v = load();
  console.log(JSON.stringify({ video: { width: v.w, height: v.h, fps: v.fps, variableFrameRate: v.variable, precisionMs: Math.round(1000 / v.fps) }, ...run[cmd](v) }, null, 2));
} catch (e) { console.error(`Error: ${e.message}`); process.exit(1); }
