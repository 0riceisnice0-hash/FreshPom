// Fresh Pom opening sketch, following Paolo's outline of 6 December 2026.
// Plays once on load with scroll locked, cannot be rewound, then hands over to the page.
//
//   ?v=arils   skip the flying pomegranates and start with the arils
//   ?speed=0.5 slow the whole sequence down for review
//   ?t=3.2     freeze on one moment (used for checking frames)
(() => {
  const params = new URLSearchParams(location.search);
  const ARILS_ONLY = params.get('v') === 'arils';
  const SPEED = Math.max(.1, Number(params.get('speed')) || 1);
  const FREEZE = params.has('t') ? Number(params.get('t')) : null;
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.querySelector('.opening-stage');
  const ctx = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const RUBY = css.getPropertyValue('--ruby').trim() || '#8e0b26';
  const STAGE = css.getPropertyValue('--stage').trim() || '#f6e7da';

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  // ---------- timeline (seconds) ----------
  const T = {
    irisEnd: .75,
    bottleRise: ARILS_ONLY ? 1.35 : 2.0,
    spiralStart: ARILS_ONLY ? .9 : 1.7,
    enterFirst: ARILS_ONLY ? 2.25 : 2.95,
    enterSpread: 1.2,
    fillStart: ARILS_ONLY ? 2.35 : 3.05,
    fillEnd: ARILS_ONLY ? 3.85 : 4.55,
    capDrop: ARILS_ONLY ? 3.9 : 4.6,
    capLand: ARILS_ONLY ? 4.18 : 4.88,
  };
  T.end = T.capLand + .45;

  // ---------- helpers ----------
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const easeInOut = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t;
  // Under-damped spring from 0 to 1: the playful, slightly bouncy rise.
  const spring = (t, k = 7.5, w = 13) => t <= 0 ? 0 : 1 - Math.exp(-k * t) * Math.cos(w * t);
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const between = (a, b) => a + rand() * (b - a);

  // ---------- images ----------
  const load = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });

  // Bottle cut-out (404 × 1200). Cap sits above y 80; the mouth is just below it.
  const B = { w: 404, h: 1200, capBottom: 80, mouth: { x: 202, y: 92 }, label: { x: 205, y: 690, rx: 168, ry: 176 } };
  // Inner half-width of the bottle at a given image y, for keeping arils inside.
  const halfWidth = (y) => y < 230 ? 78 : y < 400 ? lerp(78, 178, easeInOut((y - 230) / 170)) : 178;

  // ---------- stage size ----------
  let W = 0, H = 0, S = 0, dpr = 1;
  const inside = document.createElement('canvas');
  const ictx = inside.getContext('2d');
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight; S = Math.min(W, H);
    for (const c of [canvas, inside]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  }

  // ---------- aril sprite ----------
  function arilSprite(hue, light) {
    const n = 64, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d');
    g.translate(n / 2, n / 2);
    g.beginPath();
    // Slightly faceted teardrop, like a real aril.
    g.moveTo(0, -27);
    g.bezierCurveTo(17, -22, 25, -2, 21, 12);
    g.bezierCurveTo(16, 26, -16, 26, -21, 12);
    g.bezierCurveTo(-25, -2, -17, -22, 0, -27);
    const body = g.createRadialGradient(-6, -8, 2, 0, 2, 30);
    body.addColorStop(0, `hsl(${hue} 92% ${light + 22}%)`);
    body.addColorStop(.55, `hsl(${hue} 90% ${light}%)`);
    body.addColorStop(1, `hsl(${hue - 4} 85% ${light - 16}%)`);
    g.fillStyle = body; g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)';
    g.beginPath(); g.ellipse(-8, -10, 5, 8, -.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath(); g.ellipse(8, 8, 3, 2, .3, 0, Math.PI * 2); g.fill();
    return c;
  }
  const sprites = [arilSprite(350, 42), arilSprite(354, 38), arilSprite(346, 46), arilSprite(352, 34)];

  // ---------- scene ----------
  let fruits = [], arils = [];
  function build() {
    seed = 7;
    fruits = []; arils = [];
    const FRUITS = 8, PER = 52;
    if (!ARILS_ONLY) {
      for (let i = 0; i < FRUITS; i++) {
        const side = i % 4; // left, top, right, bottom
        const along = between(.1, .9);
        const from = [
          { x: -.25, y: along }, { x: along, y: -.3 }, { x: 1.25, y: along }, { x: along, y: 1.3 },
        ][side];
        const start = .12 + i * .075 + between(0, .08);
        const dur = between(1.05, 1.35);
        const ang = (i / FRUITS) * Math.PI * 2 + between(-.3, .3);
        const to = { x: .5 + Math.cos(ang) * between(.22, .34), y: .42 + Math.sin(ang) * between(.2, .3) };
        fruits.push({
          from, to,
          ctrl: { x: lerp(from.x, to.x, .5) + between(-.25, .25), y: lerp(from.y, to.y, .5) + between(-.3, .1) },
          start, split: start + dur,
          size: between(.15, .24),
          spin0: between(-1, 1), spin: between(-3.2, 3.2),
          splitAngle: between(-.6, .6),
        });
      }
    }
    const count = ARILS_ONLY ? 420 : FRUITS * PER;
    for (let i = 0; i < count; i++) {
      const f = ARILS_ONLY ? null : fruits[Math.floor(i / PER)];
      const d = rand();
      const a = between(0, Math.PI * 2);
      const r0 = between(.12, .5), arm = i % 3;
      arils.push({
        fruit: f,
        sprite: sprites[i % sprites.length],
        size: between(.75, 1.25),
        burstAngle: a,
        burstSpeed: between(.25, .85), // in S per second
        burstOffset: between(0, .35),
        // Arils-only: arrive from beyond the edges.
        arriveAngle: a,
        arriveDelay: between(0, .55),
        // Spiral
        r0,
        theta0: arm * Math.PI * 2 / 3 + r0 * 9 + between(-.25, .25),
        tIn: T.enterFirst + Math.pow(d, .85) * T.enterSpread,
        depth: between(.25, .92),
        rot: between(0, Math.PI * 2), rotSpeed: between(-4, 4),
      });
    }
  }

  // Bottle placement at time t
  function bottleAt(t) {
    const bh = H * .6, k = bh / B.h, bw = B.w * k;
    const restY = H * .965 - bh;
    const p = t < T.bottleRise ? 0 : spring(t - T.bottleRise);
    const y = lerp(H + H * .08, restY, p);
    // Squash and stretch from the spring's velocity.
    const v = t < T.bottleRise ? 0 : (spring(t - T.bottleRise + .01) - p) / .01;
    const stretch = 1 + clamp(v * .018, -.06, .07);
    return { x: W / 2 - bw / 2, y, k, bw, bh, stretch, visible: t >= T.bottleRise };
  }
  const toScreen = (b, ix, iy) => ({ x: b.x + ix * b.k, y: b.y + iy * b.k });

  // Free-flight position of an aril before the vortex takes it.
  function freePos(a, t) {
    if (ARILS_ONLY) {
      const reach = Math.hypot(W, H) * .62;
      const p = easeOut(clamp((t - .15 - a.arriveDelay) / 1.1));
      const r = lerp(reach, S * (a.r0 + .1), p);
      return { x: W / 2 + Math.cos(a.arriveAngle) * r, y: H * .42 + Math.sin(a.arriveAngle) * r * .7, on: t > .15 + a.arriveDelay };
    }
    const f = a.fruit, dt = t - f.split;
    const c = fruitCentre(f, f.split);
    const r0 = a.burstOffset * f.size * S * .5;
    const ox = c.x + Math.cos(a.burstAngle) * r0, oy = c.y + Math.sin(a.burstAngle) * r0;
    // Exponential drag so the burst slows and hangs before the vortex gathers it.
    const drag = 3.2, travel = (1 - Math.exp(-drag * dt)) / drag * a.burstSpeed * S;
    return { x: ox + Math.cos(a.burstAngle) * travel, y: oy + Math.sin(a.burstAngle) * travel + 60 * dt * dt * (S / 900), on: dt >= 0 };
  }

  function fruitCentre(f, t) {
    const p = easeInOut(clamp((t - f.start) / (f.split - f.start)));
    const q = (a, b, c) => (1 - p) * (1 - p) * a + 2 * (1 - p) * p * b + p * p * c;
    return { x: q(f.from.x, f.ctrl.x, f.to.x) * W, y: q(f.from.y, f.ctrl.y, f.to.y) * H, p };
  }

  // ---------- drawing ----------
  let img = {};
  function drawFruits(t) {
    if (!img.whole) return;
    for (const f of fruits) {
      if (t < f.start) continue;
      const size = f.size * S;
      if (t < f.split) {
        const c = fruitCentre(f, t);
        // A little squash right before it bursts.
        const pre = smooth(f.split - .18, f.split, t);
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(f.spin0 + f.spin * (t - f.start));
        ctx.scale(1 + pre * .12, 1 - pre * .1);
        ctx.drawImage(img.whole, -size / 2, -size / 2 * img.whole.height / img.whole.width, size, size * img.whole.height / img.whole.width);
        ctx.restore();
      } else if (img.open) {
        const dt = t - f.split, life = .5;
        if (dt > life) continue;
        const c = fruitCentre(f, f.split);
        const fade = 1 - smooth(life * .45, life, dt);
        const hw = size * .95, hh = hw * img.open.height / img.open.width;
        for (const side of [-1, 1]) {
          const push = easeOut(clamp(dt / .5)) * size * .55;
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.translate(c.x + Math.cos(f.splitAngle) * push * side, c.y + Math.sin(f.splitAngle) * push * side + 300 * dt * dt * (S / 900));
          ctx.rotate(f.splitAngle + side * dt * 2.4);
          ctx.scale(side * (1 - dt * .3), 1 - dt * .3);
          ctx.drawImage(img.open, -hw / 2, -hh * .6, hw, hh);
          ctx.restore();
        }
      }
    }
  }

  function arilState(a, t, b) {
    const free = freePos(a, t);
    if (!free.on) return null;
    const mouth = b.visible ? toScreen(b, B.mouth.x, B.mouth.y) : { x: W / 2, y: H * .45 };
    // How firmly the vortex has hold of this aril.
    const gatherFrom = ARILS_ONLY ? .6 + a.arriveDelay : a.fruit.split + .12;
    const w = smooth(gatherFrom, gatherFrom + .75, t);
    // Progress down the spiral, ending at the bottle mouth at tIn.
    const u = clamp((t - T.spiralStart) / (a.tIn - T.spiralStart));
    const r = a.r0 * S * (1 - easeIn(u)) * (1 + .06 * Math.sin(t * 3 + a.theta0));
    const theta = a.theta0 + t * 2.6 + u * u * 10;
    const cy = lerp(H * .3, mouth.y, easeIn(u));
    const vx = W / 2 + lerp(0, mouth.x - W / 2, u) + Math.cos(theta) * r * 1.3;
    const vy = cy + Math.sin(theta) * r * .42 - (1 - u) * r * .15;
    const depth = Math.sin(theta); // >0: behind the axis
    if (t < a.tIn) {
      return {
        x: lerp(free.x, vx, w), y: lerp(free.y, vy, w),
        scale: lerp(1, .82 + .3 * (1 - (depth + 1) / 2), w) * lerp(1, .7, u * u),
        alpha: 1, inside: false,
      };
    }
    // Inside the bottle: keep swirling while sinking, then melt into the juice.
    const v = t - a.tIn;
    const p = easeOut(clamp(v / .6));
    const iy = lerp(B.mouth.y + 8, lerp(B.mouth.y + 40, 1150, a.depth), p);
    const ang = theta + v * 7;
    const ix = B.mouth.x + Math.cos(ang) * halfWidth(iy) * .8;
    const s = toScreen(b, ix, iy);
    return { x: s.x, y: s.y, scale: .7 * (.85 + .25 * (1 - (Math.sin(ang) + 1) / 2)), alpha: 1 - smooth(.3, .95, v), inside: true };
  }

  function drawAril(g, a, st, t) {
    const size = S * .024 * a.size * st.scale;
    g.save();
    g.globalAlpha = st.alpha;
    g.translate(st.x, st.y);
    g.rotate(a.rot + a.rotSpeed * t);
    g.drawImage(a.sprite, -size / 2, -size / 2, size, size);
    g.restore();
  }

  function bottleTransform(g, b) {
    // Squash/stretch anchored at the base.
    g.translate(b.x + b.bw / 2, b.y + b.bh);
    g.scale(1 / Math.sqrt(b.stretch), b.stretch);
    g.translate(-(b.x + b.bw / 2), -(b.y + b.bh));
  }

  function drawBottleBody(b, t, insideArils) {
    if (!b.visible || !img.bottle) return;
    const { k } = b;
    const capY = b.y + B.capBottom * k;

    // Empty glass: the bottle photo washed out to a pale, clear shell.
    ctx.save();
    bottleTransform(ctx, b);
    ctx.beginPath(); ctx.rect(0, capY, W, H * 2); ctx.clip();
    ctx.filter = 'grayscale(1) brightness(3) contrast(.4)';
    ctx.globalAlpha = .2;
    ctx.drawImage(img.bottle, b.x, b.y, b.bw, b.bh);
    ctx.filter = 'grayscale(1) brightness(.85) contrast(7)';
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = .3;
    ctx.drawImage(img.bottle, b.x, b.y, b.bw, b.bh);
    ctx.filter = 'none';
    ctx.restore();

    // Inside layer: juice and swirling arils, masked to the bottle shape.
    ictx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ictx.clearRect(0, 0, W, H);
    ictx.save();
    bottleTransform(ictx, b);
    const L = easeInOut(clamp((t - T.fillStart) / (T.fillEnd - T.fillStart)));
    if (L > 0) {
      const top = lerp(1185, B.mouth.y + 6, L);
      const settle = 1 - smooth(T.fillEnd - .2, T.fillEnd + .5, t);
      const amp = (6 + 10 * (1 - L)) * settle;
      ictx.save();
      ictx.beginPath();
      ictx.moveTo(b.x - 10, b.y + b.bh + 10);
      for (let ix = -10; ix <= B.w + 10; ix += 8) {
        // Two travelling waves: the swirl sloshing round the bottle.
        const wave = Math.sin(ix * .03 + t * 9) * amp + Math.sin(ix * .011 - t * 5.3) * amp * .6;
        ictx.lineTo(b.x + ix * k, b.y + (top + wave) * k);
      }
      ictx.lineTo(b.x + (B.w + 10) * k, b.y + b.bh + 10);
      ictx.closePath();
      ictx.clip();
      ictx.drawImage(img.bottle, b.x, b.y, b.bw, b.bh);
      ictx.restore();
    }
    ictx.restore();
    for (const [a, st] of insideArils) drawAril(ictx, a, st, t);
    // Mask everything to the glass, below the cap.
    ictx.save();
    ictx.globalCompositeOperation = 'destination-in';
    bottleTransform(ictx, b);
    ictx.drawImage(img.bottle, b.x, b.y, b.bw, b.bh);
    ictx.globalCompositeOperation = 'destination-out';
    ictx.fillRect(0, 0, W, capY);
    ictx.restore();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(inside, 0, 0);
    ctx.restore();

    // Printed label, always there.
    ctx.save();
    bottleTransform(ctx, b);
    const lab = toScreen(b, B.label.x, B.label.y);
    ctx.beginPath(); ctx.ellipse(lab.x, lab.y, B.label.rx * k, B.label.ry * k, 0, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(img.bottle, b.x, b.y, b.bw, b.bh);
    ctx.restore();
  }

  function drawCap(b, t) {
    if (!b.visible || !img.bottle || t < T.capDrop) return;
    const { k } = b;
    const fall = clamp((t - T.capDrop) / (T.capLand - T.capDrop));
    const lift = (1 - easeIn(fall)) * (b.y + 80 * k + H * .05);
    // Small hop and squash on landing.
    const after = t - T.capLand;
    const hop = after > 0 ? Math.exp(-9 * after) * Math.abs(Math.sin(after * 18)) * 10 * k : 0;
    const squash = after > 0 ? 1 - Math.exp(-10 * after) * Math.cos(after * 22) * .12 : 1;
    ctx.save();
    bottleTransform(ctx, b);
    const cx = b.x + b.bw / 2, base = b.y + B.capBottom * k - lift - hop;
    ctx.translate(cx, base);
    ctx.scale(1 / squash, squash);
    ctx.drawImage(img.bottle, 0, 0, B.w, B.capBottom + 4, -b.bw / 2, -B.capBottom * k, b.bw, (B.capBottom + 4) * k);
    ctx.restore();
  }

  function drawIris(t) {
    if (t >= T.irisEnd) return;
    const r = easeInOut(clamp(t / T.irisEnd)) * Math.hypot(W, H) * .55;
    ctx.save();
    ctx.fillStyle = RUBY;
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.moveTo(W / 2 + r, H / 2);
    ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.restore();
  }

  function frame(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = STAGE;
    ctx.fillRect(0, 0, W, H);
    drawFruits(t);
    const b = bottleAt(t);
    const outside = [], insideList = [];
    for (const a of arils) {
      const st = arilState(a, t, b);
      if (!st || st.alpha <= 0) continue;
      (st.inside ? insideList : outside).push([a, st]);
    }
    // Arils behind the vortex axis go under the bottle, the rest over it.
    const behind = [], front = [];
    for (const item of outside) (b.visible && item[1].scale < .95 && item[1].y < b.y + b.bh ? behind : front).push(item);
    for (const [a, st] of behind) drawAril(ctx, a, st, t);
    drawBottleBody(b, t, insideList);
    for (const [a, st] of front) drawAril(ctx, a, st, t);
    drawCap(b, t);
    drawIris(t);
  }

  // ---------- run ----------
  function release() {
    document.body.classList.remove('is-playing');
    removeEventListener('wheel', block, { passive: false });
    removeEventListener('touchmove', block, { passive: false });
    removeEventListener('keydown', blockKeys);
  }
  const block = (e) => e.preventDefault();
  const blockKeys = (e) => { if ([' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) e.preventDefault(); };
  addEventListener('wheel', block, { passive: false });
  addEventListener('touchmove', block, { passive: false });
  addEventListener('keydown', blockKeys);

  Promise.all([load('assets/bottle.webp'), load('assets/fruit-whole.webp'), load('assets/fruit-open.webp')]).then(([bottle, whole, open]) => {
    img = { bottle, whole, open };
    resize(); build();
    addEventListener('resize', () => { resize(); if (done || FREEZE !== null) frame(done ? T.end : FREEZE); });
    let done = false;
    if (FREEZE !== null) { frame(FREEZE); window.__frameReady = true; return; }
    if (REDUCED) { frame(T.end); done = true; release(); return; }
    let t0 = null;
    const tick = (now) => {
      if (t0 === null) t0 = now;
      const t = (now - t0) / 1000 * SPEED;
      frame(Math.min(t, T.end));
      if (t >= T.end) { done = true; release(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
})();
