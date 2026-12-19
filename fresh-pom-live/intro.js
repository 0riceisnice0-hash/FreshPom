// Fresh Pom opening sketch with Paolo's orchard illustrations.
// Plays once on load with scroll locked, cannot be rewound, then hands over to the page.
//
//   ?v=arils   skip the flying pomegranates and start with the arils
//   ?speed=0.5 slow the whole sequence down for review
//   ?t=3.2     freeze on one moment (used for checking frames)
import { createOpeningBottle } from './intro-bottle.js';

export async function mountOpening(canvas, { iris = true } = {}) {
  const params = new URLSearchParams(location.search);
  const ARILS_ONLY = params.get('v') === 'arils';
  const ctx = canvas.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  const RUBY = css.getPropertyValue('--ruby').trim() || '#8e0b26';
  const STAGE = '#f6b9d5';
  const bottleLoading = createOpeningBottle();

  // ---------- timeline (seconds) ----------
  const T = {
    irisEnd: .75,
    bottleRise: ARILS_ONLY ? 1.75 : 3.36,
    spiralStart: ARILS_ONLY ? 1.25 : 3.16,
    enterFirst: ARILS_ONLY ? 3.55 : 5.38,
    enterSpread: 1.38,
    fillStart: ARILS_ONLY ? 3.71 : 5.52,
    fillEnd: ARILS_ONLY ? 5.46 : 7.36,
    capDrop: ARILS_ONLY ? 5.52 : 7.38,
    capThread: ARILS_ONLY ? 5.98 : 7.88,
    capLand: ARILS_ONLY ? 6.58 : 8.48,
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
  function load(src, minSize) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        const scale = minSize / Math.max(image.naturalWidth, image.naturalHeight);
        const sprite = document.createElement('canvas');
        sprite.width = Math.max(1, Math.round(image.naturalWidth * scale));
        sprite.height = Math.max(1, Math.round(image.naturalHeight * scale));
        sprite.getContext('2d').drawImage(image, 0, 0, sprite.width, sprite.height);
        resolve(sprite);
      };
      image.onerror = () => resolve(null);
      image.src = src;
    });
  }

  const BOTTLE_ASPECT = 404 / 1200;
  const frontCanvas = document.createElement('canvas');
  const frontCtx = frontCanvas.getContext('2d');
  let bottle;

  // ---------- stage size ----------
  let W = 0, H = 0, S = 0, dpr = 1;
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const ratio = Math.min(2, devicePixelRatio || 1);
    if (width === W && height === H && ratio === dpr) return;
    W = width; H = height; dpr = ratio; S = Math.min(W, H);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    frontCanvas.width = canvas.width;
    frontCanvas.height = canvas.height;
    frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bottle.resize(W, H, dpr);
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
  const fallbackAril = arilSprite(350, 42);
  const art = new URL('./assets/intro/', import.meta.url).href;
  const shade = document.createElement('canvas');
  shade.width = shade.height = 160;
  const light = shade.getContext('2d');

  function reflectedSprite(image, angle, x, y) {
    const size = shade.width;
    const h = size * image.height / image.width;
    const w = Math.min(size, size * image.width / image.height);
    const center = size / 2;
    light.clearRect(0, 0, size, size);
    light.globalCompositeOperation = 'source-over';
    light.drawImage(image, center - w / 2, center - Math.min(h, size) / 2, w, Math.min(h, size));
    // The glint follows a stationary light above and to the left of the stage.
    const dx = W * .22 - x;
    const dy = H * -.18 - y;
    const direction = Math.atan2(dy, dx) - angle;
    const lx = center + Math.cos(direction) * size * .28;
    const ly = center + Math.sin(direction) * size * .28;
    const reflection = light.createRadialGradient(lx, ly, 0, lx, ly, size * .46);
    reflection.addColorStop(0, 'rgba(255,216,218,.26)');
    reflection.addColorStop(.52, 'rgba(255,175,192,.09)');
    reflection.addColorStop(1, 'rgba(255,175,192,0)');
    light.globalCompositeOperation = 'source-atop';
    light.fillStyle = reflection;
    light.fillRect(0, 0, size, size);
    return shade;
  }

  // ---------- scene ----------
  let fruits = [], ornaments = [], arils = [];
  const fruitLayout = [
    [.08,.13,.09], [.19,.14,.14,1.74], [.39,.15,.12], [.61,.18,.09,1.83],
    [.74,.13,.09], [.89,.13,.11,1.91], [.08,.35,.09,2.02], [.27,.32,.10],
    [.48,.30,.09], [.69,.36,.11], [.90,.45,.11], [.22,.56,.13,1.92],
    [.36,.57,.10], [.76,.60,.14,1.87], [.06,.66,.09], [.52,.72,.12],
    [.15,.87,.12], [.32,.87,.11,2.06], [.64,.86,.13], [.91,.87,.11,2.04],
  ];
  const ornamentLayout = {
    leaf: [[.10,.05],[.30,.13],[.48,.11],[.65,.06],[.92,.24],[.36,.30],[.55,.36],[.85,.37],[.05,.52],[.24,.65],[.46,.86],[.56,.93],[.89,.75]],
    flower: [[.14,.23],[.53,.07],[.38,.44],[.15,.41],[.83,.23],[.88,.55],[.36,.75],[.12,.83],[.67,.81],[.86,.91]],
  };

  function build() {
    seed = 7;
    fruits = []; ornaments = []; arils = [];
    const perFruit = 15;
    if (!ARILS_ONLY) {
      fruits = fruitLayout.map(([x,y,size,split]) => ({
        x, y, size, split: split === undefined ? undefined : 1.94 + (split - 1.74) * 2.1,
        phase: between(0, Math.PI * 2),
        spin0: between(-2.6, 2.6), spin: between(-.40, .40),
        splitAngle: between(-.45, .45),
      }));
      for (const [kind, layout] of Object.entries(ornamentLayout)) {
        ornaments.push(...layout.map(([x,y]) => ({
          kind, x, y, phase: between(0, Math.PI * 2),
          size: between(.042, .081), spin: between(-2.1, 2.1),
        })));
      }
    }
    const splitFruit = fruits.filter((fruit) => fruit.split !== undefined);
    const count = ARILS_ONLY ? 105 : splitFruit.length * perFruit;
    for (let i = 0; i < count; i++) {
      const f = ARILS_ONLY ? null : splitFruit[Math.floor(i / perFruit)];
      const d = rand();
      const a = ARILS_ONLY ? between(0, Math.PI * 2)
        : f.phase + (i % perFruit) / perFruit * Math.PI * 2 + between(-.09, .09);
      const r0 = between(.16, .45), arm = i % 3;
      arils.push({
        fruit: f,
        sprite: img.arils[i % img.arils.length] || fallbackAril,
        size: between(.80, 1.18),
        burstAngle: a,
        burstReach: between(.095, .225),
        burstOffset: between(.14, .36),
        launchDelay: between(.025, .24),
        // Arils-only: arrive from beyond the edges.
        arriveAngle: a,
        arriveDelay: between(0, .55),
        // Spiral
        r0,
        theta0: arm * Math.PI * 2 / 3 + r0 * 9 + between(-.25, .25),
        tIn: T.enterFirst + Math.pow(d, .85) * T.enterSpread,
        depth: between(.25, .92),
        rot: between(0, Math.PI * 2), rotSpeed: between(-1.5, 1.5),
      });
    }
  }

  // Bottle placement at time t
  function bottleAt(t) {
    const bh = H * .6, bw = bh * BOTTLE_ASPECT;
    const restY = H * .965 - bh;
    const p = t < T.bottleRise ? 0 : spring(t - T.bottleRise);
    const y = lerp(H + H * .08, restY, p);
    return { y, bw, bh, visible: t >= T.bottleRise };
  }

  // Free-flight position of an aril before the vortex takes it.
  function freePos(a, t) {
    if (ARILS_ONLY) {
      const reach = Math.hypot(W, H) * .62;
      const p = easeOut(clamp((t - .15 - a.arriveDelay) / 1.75));
      const r = lerp(reach, S * (a.r0 + .1), p);
      return { x: W / 2 + Math.cos(a.arriveAngle) * r, y: H * .42 + Math.sin(a.arriveAngle) * r * .7, on: t > .15 + a.arriveDelay };
    }
    const f = a.fruit, dt = t - f.split - a.launchDelay;
    const c = fruitCentre(f, f.split);
    const r0 = a.burstOffset * f.size * S * .5;
    const ox = c.x + Math.cos(a.burstAngle) * r0, oy = c.y + Math.sin(a.burstAngle) * r0;
    // A strong release spreads the fan, then the arils hang long enough to read their paths.
    const travel = a.burstReach * S * (1 - Math.exp(-2.8 * Math.max(0, dt)));
    return {
      x: ox + Math.cos(a.burstAngle) * travel,
      y: oy + Math.sin(a.burstAngle) * travel + S * .031 * dt * dt,
      on: dt >= 0, reveal: smooth(0, .075, dt),
    };
  }

  function fruitCentre(f, t) {
    return {
      x: f.x * W + Math.sin(t * 1.32 + f.phase) * S * .022,
      y: f.y * H + (t - .8) * S * .052 + Math.cos(t * 1.5 + f.phase) * S * .022,
    };
  }

  // ---------- drawing ----------
  let img = {};
  function drawOrnaments(t) {
    const departure = smooth(1.94, 3.4, t);
    if (departure === 1) return;
    for (const item of ornaments) {
      const image = img[item.kind];
      if (!image) continue;
      const leaf = item.kind === 'leaf';
      const flutter = t * 4.2 + item.phase;
      const x = item.x * W + Math.sin(flutter * .57) * S * (leaf ? .047 : .022)
        + (item.x < .5 ? -1 : 1) * departure * S * .3;
      const y = item.y * H + (t - .8) * S * .083 + departure * S * .43;
      const h = item.size * S;
      const w = h * image.width / image.height;
      ctx.save();
      ctx.globalAlpha = 1 - departure;
      ctx.translate(x, y);
      ctx.rotate(leaf ? Math.sin(flutter) * .72 + item.spin * .5 : item.phase + t * item.spin);
      if (leaf) ctx.scale(.4 + .6 * Math.abs(Math.cos(flutter)), 1);
      ctx.drawImage(image, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  }

  function drawFruits(t) {
    if (!img.whole) return;
    for (const f of fruits) {
      const size = f.size * S;
      if (f.split === undefined || t < f.split) {
        const c = fruitCentre(f, t);
        const pre = f.split === undefined ? 0 : smooth(f.split - .15, f.split, t);
        const departure = f.split === undefined ? smooth(2.03, 3.55, t) : 0;
        if (departure === 1) continue;
        const angle = f.spin0 + f.spin * t;
        ctx.save();
        ctx.globalAlpha = 1 - departure;
        ctx.translate(c.x + (f.x < .5 ? -1 : 1) * departure * S * .29, c.y + departure * S * .35);
        ctx.rotate(angle);
        ctx.scale(1 + pre * .12, 1 - pre * .10);
        ctx.drawImage(reflectedSprite(img.whole, angle, c.x, c.y), -size / 2, -size / 2, size, size);
        ctx.restore();
      } else if (img.left && img.right) {
        const dt = t - f.split, life = 1.44;
        if (dt > life) continue;
        const c = fruitCentre(f, f.split);
        const fade = 1 - smooth(life * .32, life, dt);
        for (const side of [-1, 1]) {
          const half = side < 0 ? img.left : img.right;
          const push = (.19 + easeOut(clamp(dt / .53)) * .89) * size;
          const w = size * .71, h = w * half.height / half.width;
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.translate(c.x + Math.cos(f.splitAngle) * push * side, c.y + Math.sin(f.splitAngle) * push * side - dt * S * .042);
          ctx.rotate(f.splitAngle + side * dt * .91);
          ctx.drawImage(half, -w / 2, -h / 2, w, h);
          ctx.restore();
        }
      }
    }
  }

  function arilState(a, t, b) {
    const free = freePos(a, t);
    if (!free.on) return null;
    const mouth = b.mouth ?? { x: W / 2, y: H * .45 };
    // How firmly the vortex has hold of this aril.
    const gatherFrom = ARILS_ONLY ? 1.15 + a.arriveDelay : a.fruit.split + .88 + a.launchDelay;
    const w = smooth(gatherFrom, gatherFrom + 1.52, t);
    // Progress down the spiral, ending at the bottle mouth at tIn.
    const u = clamp((t - T.spiralStart) / (a.tIn - T.spiralStart));
    const r = a.r0 * S * (1 - easeIn(u)) * (1 + .06 * Math.sin(t * 3 + a.theta0));
    const theta = a.theta0 + t * 1.03 + u * u * 2.6;
    const cy = lerp(H * .3, mouth.y, easeIn(u));
    const vx = W / 2 + lerp(0, mouth.x - W / 2, u) + Math.cos(theta) * r * 1.3;
    const vy = cy + Math.sin(theta) * r * .42 - (1 - u) * r * .15;
    const depth = Math.sin(theta); // >0: behind the axis
    if (t < a.tIn) {
      return {
        x: lerp(free.x, vx, w), y: lerp(free.y, vy, w),
        scale: lerp(1, .82 + .3 * (1 - (depth + 1) / 2), w) * lerp(1, .7, u * u),
        alpha: free.reveal ?? 1, inside: false,
      };
    }
    // Inside the bottle: keep swirling while sinking, then melt into the juice.
    const v = t - a.tIn;
    const p = easeOut(clamp(v / .46));
    const ang = theta + v * 7;
    const s = bottle.insidePoint(p * a.depth, ang, smooth(0, .20, v));
    return { x: s.x, y: s.y, scale: .7 * (.85 + .25 * (1 - (Math.sin(ang) + 1) / 2)), alpha: 1 - smooth(.3, .95, v), inside: true };
  }

  function drawAril(g, a, st, t) {
    const size = S * .024 * a.size * st.scale;
    const width = size * a.sprite.width / a.sprite.height;
    g.save();
    g.globalAlpha = st.alpha;
    g.translate(st.x, st.y);
    g.rotate(a.rot + a.rotSpeed * t);
    g.drawImage(a.sprite, -width / 2, -size / 2, width, size);
    g.restore();
  }

  function drawBottleShadow(b) {
    const contact = 1 - smooth(H * .968, H * 1.11, b.y + b.bh);
    if (!contact) return;
    const width = b.bw * .62;
    ctx.save();
    ctx.translate(W / 2, H * .963);
    ctx.scale(1, .19);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, width);
    shadow.addColorStop(0, `rgba(96,18,51,${contact * .25})`);
    shadow.addColorStop(1, 'rgba(96,18,51,0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(-width, -width, width * 2, width * 2);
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

  function render(time) {
    const t = clamp(time, 0, T.end);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = STAGE;
    ctx.fillRect(0, 0, W, H);
    drawOrnaments(t);
    drawFruits(t);

    const b = bottleAt(t);
    if (b.visible) {
      drawBottleShadow(b);
      b.mouth = bottle.pose(
        b,
        easeInOut(clamp((t - T.fillStart) / (T.fillEnd - T.fillStart))),
        smooth(T.capDrop, T.capThread, t),
        smooth(T.capThread, T.capLand, t),
        t,
      );
    }
    // The browser composites the 3D bottle between the two illustration layers.
    // Copying WebGL into a 2D canvas here would synchronise the GPU on every scroll frame.
    const display = b.visible ? 'block' : 'none';
    if (bottle.canvas.style.display !== display) {
      bottle.canvas.style.display = display;
      frontCanvas.style.display = display;
    }
    if (b.visible) frontCtx.clearRect(0, 0, W, H);
    for (const a of arils) {
      const state = arilState(a, t, b);
      if (!state || state.alpha <= 0) continue;
      if (state.inside || (b.visible && state.scale < .95 && state.y < b.y + b.bh)) {
        drawAril(ctx, a, state, t);
      } else {
        drawAril(b.visible ? frontCtx : ctx, a, state, t);
      }
    }
    if (b.visible) bottle.draw();
    if (iris) drawIris(t);
  }

  const artwork = {
    whole: art + 'pomegranate.svg',
    left: art + 'pomegranate-left.svg',
    right: art + 'pomegranate-right.svg',
    leaf: art + 'leaf.svg',
    flower: art + 'flower.svg',
  };
  const [model, assets, sprites] = await Promise.all([
    bottleLoading,
    Promise.all(Object.entries(artwork).map(async ([name, src]) => [name, await load(src, 768)])),
    Promise.all(Array.from({ length: 8 }, (_, i) => load(art + 'aril-' + (i + 1) + '.svg', 128))),
  ]);
  bottle = model;
  const style = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
  for (const layer of [bottle.canvas, frontCanvas]) {
    layer.className = canvas.className;
    layer.style.cssText = style;
    layer.setAttribute('aria-hidden', 'true');
  }
  bottle.canvas.addEventListener('webglcontextlost', () => canvas.dispatchEvent(new Event('openingerror')));
  canvas.after(bottle.canvas, frontCanvas);
  img = { ...Object.fromEntries(assets), arils: sprites };
  resize();
  build();
  return {
    render, resize, end: T.end,
    dispose() {
      bottle.dispose();
      frontCanvas.remove();
    },
  };
}

async function runPreview(canvas) {
  const params = new URLSearchParams(location.search);
  const speed = Math.max(.1, Number(params.get('speed')) || 1);
  const freeze = params.has('t') ? Number(params.get('t')) : null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sequence;
  try {
    sequence = await mountOpening(canvas);
  } catch (error) {
    document.body.classList.remove('is-playing');
    canvas.hidden = true;
    return;
  }

  let time = freeze ?? (reduced ? sequence.end : 0);
  addEventListener('resize', () => {
    sequence.resize();
    sequence.render(time);
  });
  const release = () => document.body.classList.remove('is-playing');
  if (freeze !== null || reduced) {
    sequence.render(time);
    window.__frameReady = true;
    release();
    return;
  }

  let start;
  function tick(now) {
    start ??= now;
    const elapsed = (now - start) / 1000 * speed;
    const ramp = Math.max(0, Math.min(1, (elapsed - 5.96) / 1.07));
    time = Math.min(sequence.end, elapsed + .4 * ramp * ramp * (3 - 2 * ramp));
    try {
      sequence.render(time);
    } catch (error) {
      release();
      sequence.dispose();
      canvas.hidden = true;
      return;
    }
    if (time < sequence.end) requestAnimationFrame(tick);
    else release();
  }
  requestAnimationFrame(tick);
}

const preview = document.querySelector('.opening-stage');
if (preview) runPreview(preview);
