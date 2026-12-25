/*
  Apertura de la noche. La cúpula gira, abre la compuerta y apunta a Saturno
  mientras el cielo se oscurece y van saliendo las estrellas, de la más
  brillante a la más débil. Al bajar por la página el cielo sigue girando y la
  cúpula lo persigue.

  El HTML ya contiene el último fotograma: sin este archivo la portada se ve
  completa y quieta. Todo sale de draw(time, scroll), así que cualquier
  instante se puede dibujar suelto.
*/
(() => {
  const RAD = Math.PI / 180;
  const DURATION = 2400;          // ms, apertura completa
  const CLOSED_AZIMUTH = 62;      // hacia dónde mira la compuerta antes de empezar
  const AIM_ALTITUDE = 55;        // altura a la que queda el tubo cuando apunta
  const PARKED_ALTITUDE = 14;     // tubo recogido
  const TRACKING = 8;             // grados que gira el cielo mientras sale la portada
  const TRACKING_SPAN = 0.6;      // fracción de la portada en la que ocurre ese giro
  const LAG = 0.35;               // el cielo está lejos: se va más despacio que el suelo

  // Coordenadas del viewBox de .dome (1000 x 1000)
  const SATURN = { x: 330, y: 180 };
  const POLE = { x: 120, y: 1750 };   // eje del giro del cielo, bajo el horizonte

  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const inOutSine = (t) => (1 - Math.cos(Math.PI * t)) / 2;
  const heavyTurn = (t) => mix(t, inOutSine(t), 0.75);   // arranca ya, frena despacio
  const inOutCubic = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);
  const outCubic = (t) => 1 - (1 - t) ** 3;
  const span = (time, from, to, ease) => ease(clamp((time - from) / (to - from)));
  const n = (v) => +v.toFixed(1);

  // Solo toca el DOM si el valor cambia: lo que ya está quieto no se repinta
  const written = new WeakMap();
  function set(el, name, value) {
    let last = written.get(el);
    if (!last) written.set(el, last = {});
    if (last[name] === value) return;
    last[name] = value;
    el.setAttribute(name, value);
  }

  /* ---- Geometría: media esfera vista desde el horizonte ---- */

  // Borde de la compuerta: arco paralelo al meridiano `azimuth`, separado `offset` de él.
  function edge(dome, azimuth, offset, radius, from, to) {
    const r = Math.sqrt(radius ** 2 - offset ** 2);
    const points = [];
    for (let i = 0; i <= 18; i++) {
      const alt = mix(from, to, i / 18) * RAD;
      const x = r * Math.cos(alt) * Math.sin(azimuth * RAD) + offset * Math.cos(azimuth * RAD);
      points.push(`${n(dome.cx + x)} ${n(dome.base - r * Math.sin(alt))}`);
    }
    return points;
  }

  function band(dome, azimuth, left, right, radius) {
    const up = edge(dome, azimuth, left, radius, 9, 96);
    const down = edge(dome, azimuth, right, radius, 9, 96).reverse();
    return `M${up.join('L')}L${down.join('L')}Z`;
  }

  // Juntas entre los gajos: son las que delatan el giro.
  function seams(dome, azimuth) {
    let d = '';
    for (let a = 10; a < 360; a += 20) {
      const turned = (azimuth + a) * RAD;
      if (Math.cos(turned) <= 0.02) continue;
      const x = dome.r * Math.sin(turned);
      d += `M${n(dome.cx + x)} ${dome.base}A${n(Math.abs(x))} ${dome.r} 0 0 ${x > 0 ? 0 : 1} ${dome.cx} ${dome.base - dome.r}`;
    }
    return d;
  }

  function drawDome(dome, azimuth, open, altitude) {
    const gap = dome.slit * open;
    set(dome.seams, 'd', seams(dome, azimuth));
    const hole = band(dome, azimuth, -gap, gap, dome.r);
    set(dome.hole, 'd', hole);
    if (dome.clip) set(dome.clip, 'd', hole);
    set(dome.leaves, 'd',
      band(dome, azimuth, -gap - dome.slit, -gap, dome.r * 1.012) +
      band(dome, azimuth, gap, gap + dome.slit, dome.r * 1.012));
    if (!dome.tube) return;
    const alt = altitude * RAD;
    const x = Math.cos(alt) * Math.sin(azimuth * RAD);
    const y = Math.sin(alt);
    set(dome.tube, 'transform',
      `translate(${dome.cx} ${dome.base}) rotate(${n(Math.atan2(x, y) / RAD)}) scale(1 ${Math.hypot(x, y).toFixed(3)})`);
  }

  function start() {
    const hero = document.querySelector('.hero');
    const scene = hero?.querySelector('.dome');
    const sky = hero?.querySelector('.sky');
    const dusk = hero?.querySelector('.dusk');
    if (!scene || !sky || !dusk) return;

    const readDome = (id) => {
      const g = scene.querySelector(id);
      const part = (name) => g.querySelector(`.${name}`);
      return {
        cx: +g.dataset.cx, base: +g.dataset.base, r: +g.dataset.r, slit: +g.dataset.slit,
        seams: part('seams'), hole: part('hole'), leaves: part('leaves'),
        clip: part('clip'), tube: part('tube'),
      };
    };
    const big = readDome('#cupula-grande');
    const small = readDome('#cupula-pequena');
    const saturn = scene.querySelector('.saturn');
    const planet = scene.querySelector('.planet');
    const glint = scene.querySelector('.glint');
    const floodlights = scene.querySelectorAll('.floodlight');
    const stars = sky.querySelectorAll('.stars');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');

    let time = 0;
    let began = null;
    let frame = 0;
    let unit = 1;       // píxeles por unidad del viewBox
    let height = 1;

    function draw() {
      const still = reduce.matches;
      const scrolled = still ? 0 : clamp(scrollY, 0, height);
      const turn = clamp(scrolled / (height * TRACKING_SPAN)) * TRACKING;

      // Cielo y Saturno giran juntos alrededor del mismo eje
      sky.style.transform = still ? '' : `translateY(${n(scrolled * LAG)}px) rotate(${turn.toFixed(3)}deg)`;
      const dx = SATURN.x - POLE.x;
      const dy = SATURN.y - POLE.y;
      const cos = Math.cos(turn * RAD);
      const sin = Math.sin(turn * RAD);
      const x = POLE.x + dx * cos - dy * sin;
      const y = POLE.y + dx * sin + dy * cos + (scrolled * LAG) / unit;
      set(saturn, 'transform', `translate(${n(x)} ${n(y)})`);

      // Acimut con el que la compuerta queda justo delante de Saturno
      const lean = (x - big.cx) / Math.max(120, big.base - y);
      const aim = Math.asin(clamp(lean * Math.tan(AIM_ALTITUDE * RAD), -0.9, 0.9)) / RAD;

      // Con movimiento reducido la cúpula ya está abierta y solo cambia la luz
      const t = still ? DURATION : time;
      const open = span(t, 450, 1700, inOutCubic);
      const azimuth = mix(CLOSED_AZIMUTH, aim, span(t, 0, 1600, heavyTurn));
      drawDome(big, azimuth, open, mix(PARKED_ALTITUDE, AIM_ALTITUDE, span(t, 900, 1950, inOutCubic)));
      drawDome(small, mix(-50, aim, span(t, 250, 1850, heavyTurn)), span(t, 700, 1900, inOutCubic));

      // De punto a planeta
      const focus = span(t, 1500, DURATION, outCubic);
      set(planet, 'transform', `scale(${mix(0.09, 1, focus).toFixed(3)})`);
      set(glint, 'opacity', focus.toFixed(2));

      // La vista se hace a la oscuridad
      const dark = span(time, 100, 1500, inOutSine);
      dusk.style.opacity = (1 - dark).toFixed(3);
      floodlights.forEach((el) => set(el, 'opacity', (1 - dark).toFixed(3)));
      stars.forEach((el, i) => set(el, 'opacity', span(time, 450 + i * 330, 1050 + i * 440, inOutSine).toFixed(3)));
    }

    function tick(now) {
      frame = 0;
      if (time < DURATION) {
        began ??= now;
        time = Math.min(DURATION, now - began);
      }
      draw();
      if (time < DURATION) request();
    }
    function request() { frame ||= requestAnimationFrame(tick); }

    function measure() {
      unit = scene.getBoundingClientRect().width / 1000 || 1;
      height = hero.offsetHeight || 1;
      request();
    }

    // Quien llega con la portada ya pasada (ancla, recarga) no necesita la apertura
    if (location.hash || scrollY > innerHeight / 2) time = DURATION;

    draw();
    measure();
    new ResizeObserver(measure).observe(hero);
    reduce.addEventListener('change', () => { time = DURATION; request(); });
    addEventListener('scroll', () => { if (scrollY <= height * 1.1) request(); }, { passive: true });
  }

  start();
})();
