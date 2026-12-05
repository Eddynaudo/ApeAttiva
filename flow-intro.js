/* =====================================================================
   Ape Attiva · intro video a scorrimento
   Il video (generato con Google Flow / Veo) è scomposto in fotogrammi:
   scorrendo la pagina si avanza nel film, fotogramma per fotogramma.
   Cartella fotogrammi: data-src (es. "video/flow/") con manifest.json
   ===================================================================== */
(() => {
  'use strict';
  const sec = document.querySelector('.flv');
  if (!sec) return;
  const stage = sec.querySelector('.flv-stage');
  const cv = sec.querySelector('canvas');
  const ctx = cv.getContext('2d', { alpha: false });
  const chs = [...sec.querySelectorAll('.flv-ch')];
  const num = sec.querySelector('.flv-num');
  const bars = [...sec.querySelectorAll('.flv-nav li b')];
  const label = sec.querySelector('.flv-nav span');
  const hint = sec.querySelector('.flv-hint');
  const load = sec.querySelector('.flv-load');
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const base = sec.dataset.src || 'video/flow/';

  // capitoli: [inizio, fine] in percentuale di scorrimento
  const R = chs.map(c => (c.dataset.at || '0,1').split(',').map(Number));
  const NOMI = chs.map(c => c.dataset.nome || '');

  let man = null, set = null, imgs = [], loaded = [], N = 0;
  let target = 0, cur = 0, raf = 0, lastDrawn = -1, W = 0, H = 0, dpr = 1;

  const mobile = () => innerWidth <= 760 || (innerHeight > innerWidth && innerWidth <= 1180);

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    lastDrawn = -1; draw(true);
  }

  function nearest(i) {
    if (loaded[i]) return i;
    for (let d = 1; d < N; d++) {
      if (i - d >= 0 && loaded[i - d]) return i - d;
      if (i + d < N && loaded[i + d]) return i + d;
    }
    return -1;
  }

  function draw(force) {
    if (!N) return;
    const i = nearest(Math.max(0, Math.min(N - 1, Math.round(cur))));
    if (i < 0 || (i === lastDrawn && !force)) return;
    const im = imgs[i];
    const s = Math.max(cv.width / im.naturalWidth, cv.height / im.naturalHeight);
    const w = im.naturalWidth * s, h = im.naturalHeight * s;
    // in verticale l'ape resta al centro; focus regolabile da manifest
    const fx = set.focusX ?? .5, fy = set.focusY ?? .5;
    ctx.drawImage(im, (cv.width - w) * fx, (cv.height - h) * fy, w, h);
    lastDrawn = i;
  }

  function progress() {
    const r = sec.getBoundingClientRect();
    const tot = sec.offsetHeight - innerHeight;
    return Math.max(0, Math.min(1, -r.top / tot));
  }

  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  function testi(p) {
    let attivo = 0;
    chs.forEach((c, k) => {
      const [a, b] = R[k], fade = .045;
      let o = 0;
      if (p >= a && p <= b) o = 1;
      if (p > a - fade && p < a) o = (p - (a - fade)) / fade;
      if (p > b && p < b + fade) o = 1 - (p - b) / fade;
      if (k === 0 && p <= a) o = 1;                         // il primo capitolo è visibile subito
      if (k === chs.length - 1 && p >= b) o = 1;            // l'ultimo resta
      o = Math.max(0, Math.min(1, o));
      const y = (1 - ease(o)) * 26;
      c.style.opacity = o.toFixed(3);
      c.style.transform = mobile() ? `translateY(${y}px)` : `translateY(calc(-50% + ${y}px))`;
      c.classList.toggle('on', o > .5);
      if (o > .5) attivo = k;
    });
    if (num) {
      const n = chs[attivo].dataset.num || '';
      if (num.textContent !== n) num.textContent = n;
      num.style.opacity = n ? (+chs[attivo].style.opacity * .9).toFixed(2) : 0;
    }
    bars.forEach((b, k) => {
      const [a, e] = R[k];
      b.style.transform = `scaleX(${Math.max(0, Math.min(1, (p - a) / Math.max(.001, e - a))).toFixed(3)})`;
    });
    if (label) label.textContent = NOMI[attivo];
    if (hint) hint.style.opacity = p > .02 ? 0 : 1;
  }

  function tick() {
    raf = 0;
    const p = progress();
    target = p * (N - 1);
    cur += (target - cur) * .16;                        // movimento morbido
    if (Math.abs(target - cur) < .01) cur = target;
    draw();
    testi(p);
    document.documentElement.classList.toggle('flv-on', sec.getBoundingClientRect().bottom > 70);
    if (cur !== target) raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  // ordine di caricamento: prima una copertura grossolana, poi i dettagli
  function ordine(n) {
    const seen = new Uint8Array(n), out = [];
    for (let step = 32; step >= 1; step = step >> 1)
      for (let i = 0; i < n; i += step) if (!seen[i]) { seen[i] = 1; out.push(i); }
    if (!seen[n - 1]) out.push(n - 1);
    return out;
  }

  function carica() {
    const q = ordine(N); let attivi = 0, fatti = 0, k = 0;
    const pad = man.pad || 3;
    const next = () => {
      while (attivi < 6 && k < q.length) {
        const i = q[k++]; attivi++;
        const im = new Image(); im.decoding = 'async';
        im.onload = () => { loaded[i] = 1; attivi--; fatti++; if (i === Math.round(cur) || lastDrawn < 0) draw(true); upd(); next(); };
        im.onerror = () => { attivi--; fatti++; upd(); next(); };
        im.src = `${base}${set.dir}/${String(i + 1).padStart(pad, '0')}.${man.ext || 'webp'}`;
        imgs[i] = im;
      }
    };
    const upd = () => { if (!load) return; const pc = Math.round(fatti / N * 100); load.textContent = pc < 100 ? `CARICAMENTO ${pc}%` : ''; load.classList.toggle('done', pc >= 100); };
    next();
  }

  async function avvia() {
    try { man = await fetch(base + 'manifest.json', { cache: 'no-cache' }).then(r => r.json()); }
    catch (_) { return; }
    set = mobile() && man.mobile ? man.mobile : man.desktop;
    N = man.count; imgs = new Array(N); loaded = new Array(N).fill(0);
    size(); carica(); kick();
  }

  if (!ridotto) {
    addEventListener('scroll', kick, { passive: true });
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => {
      const prima = set; const nuovo = man && (mobile() && man.mobile ? man.mobile : man.desktop);
      if (man && nuovo !== prima) { set = nuovo; loaded.fill(0); carica(); }
      size(); kick();
    }, 150); });
    sec.querySelectorAll('.flv-nav li').forEach((li, k) => li.addEventListener('click', () => {
      const tot = sec.offsetHeight - innerHeight;
      scrollTo({ top: sec.offsetTop + (R[k][0] + .01) * tot, behavior: 'smooth' });
    }));
    avvia();
  } else {
    // movimento ridotto: un solo fotogramma finale e testi in colonna
    fetch(base + 'manifest.json').then(r => r.json()).then(m => {
      man = m; set = m.desktop; N = m.count;
      const im = new Image(); im.onload = () => { imgs = [im]; loaded = [1]; N = 1; size(); };
      im.src = `${base}${set.dir}/${String(m.count).padStart(m.pad || 3, '0')}.${m.ext || 'webp'}`;
    }).catch(() => {});
    chs.forEach(c => { c.style.opacity = 1; });
  }
})();
