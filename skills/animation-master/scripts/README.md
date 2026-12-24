# Scripts

Ninguno instala nada ni toca tus archivos; la sonda guarda sus capturas en `./.motion-probe`, o donde diga `--out`. Todos explican sus opciones si los ejecutas sin argumentos (`validate_skill.py`, con `--help`).

| Script | Para | Necesita |
|---|---|---|
| `motion_probe.mjs` | Ver y medir una página en marcha: `qa`, `film`, `track`, `inventory`, `perf`, `leak` | Node 20+ y Playwright |
| `motion_scan.py` | Censo de duraciones, curvas, librerías e indicios de defectos en el código | Python 3.10+ |
| `video_motion.mjs` | Tiempos, fases y trayectorias de un vídeo o GIF | Node 20+, ffmpeg y ffprobe |
| `easing.mjs` | Ajustar una curva o un muelle a datos y convertir muelles en `linear()` | Node 20+ |
| `validate_skill.py` | Integridad de esta skill | Python 3.10+; Node para revisar JavaScript |

```bash
node scripts/motion_probe.mjs qa http://localhost:5173
node scripts/motion_probe.mjs film index.html --do "click:#menu" --focus "#panel" --ms 500
node scripts/motion_probe.mjs track index.html --do "click:#menu;wait:100;click:#menu" --sel "#panel"
node scripts/motion_probe.mjs leak index.html --do "click:#abrir;wait:400;click:#cerrar;wait:400" --repeat 6
python scripts/motion_scan.py ruta/al/proyecto
node scripts/video_motion.mjs energy referencia.mp4
node scripts/easing.mjs spring --duration 0.5 --bounce 0.2
```

La sonda busca Playwright en la carpeta actual, en las superiores, en proyectos vecinos y en la instalación global. Si no lo encuentra, díselo con `--pw CARPETA` o `MOTION_PROBE_PW`. Deja sus archivos en `./.motion-probe`; añádelo a tu `.gitignore`.

## Lo que no dicen

- `perf` mide el hilo principal de este equipo. Vale para comparar dos versiones, no para prometer fotogramas por segundo en otro.
- `qa` encuentra fallos mecánicos. No sabe si algo es bonito: abre las imágenes.
- `motion_scan.py` da indicios por patrón. Cada uno se confirma leyendo el código.
- Un ajuste de curva es una aproximación. Con menos de doce fotogramas, redondea y dilo.
- `leak` puede señalar `heapKB` por simple calentamiento. Fíjate en listeners, nodos y ScrollTriggers. Con GSAP empaquetado solo cuenta estos últimos si en desarrollo haces `window.ScrollTrigger = ScrollTrigger`; si no, avisa.
