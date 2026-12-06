/*
 * Orchard scroll sequence.
 * The approved film is pre-extracted to 1,092 AVIF frames and drawn to a canvas, so scrubbing never
 * waits on a video decoder. Scroll position maps to a target frame through a monotone curve that
 * gives the fruit, aril funnel, pour and cap more room than the quieter stretches. The displayed
 * frame eases toward that target every animation frame without overshooting, and the nearest
 * decoded frame is always drawn, so the canvas is never blank.
 */
const root = document.querySelector('[data-orchard]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const FRAMES = 1092;
const LAST = FRAMES - 1;
const SOURCE_W = 1920;
const SOURCE_H = 1080;

// [screens of pinned scroll, film frame]. The first 0.45 screens play under the hero's reveal window, so the
// near-empty opening frames pass almost at once and the sun, creatures, grass and trees arrive while it opens.
const KNOTS = [
    [0, 0], [.05, 20], [.45, 135], [.95, 190], [1.6, 365], [2.75, 525], [4, 876], [4.55, 960], [5, 1057], [5.28, LAST], [5.5, LAST],
];
const TRAVEL = KNOTS[KNOTS.length - 1][0];

// Vertical focus of the cover crop, only noticeable on screens wider than 16:9. It holds the fruit and the
// aril funnel near the top, then tilts down with the stream to the base of the bottle as the juice lands.
const FOCUS = [[0, .3], [150, .2], [480, .2], [526, .72], [LAST, .72]];

const SETTLE = .055;         // seconds: time constant of the displayed frame's approach to its target
const FETCHES = 6;           // concurrent frame downloads
const DECODES = 6;           // concurrent full-size decodes
const CACHE = 22;            // full-size bitmaps kept around the playhead (about 180 MB at 1920 by 1080)
const THUMB_STEP = 8;        // every eighth frame is also kept as a small bitmap so a frame is always at hand
const THUMB_W = 512;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (a, b, t) => a + (b - a) * t;
const range = (value, start, end) => clamp((value - start) / (end - start));
const inOut = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/* Monotone cubic interpolation (Fritsch and Carlson) so the scroll speed of the film changes smoothly between knots. */
function monotone(points) {
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const n = xs.length;
    const d = [];
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    const m = [d[0]];
    for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
    m.push(d[n - 2]);
    for (let i = 0; i < n - 1; i++) {
        if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
        const a = m[i] / d[i];
        const b = m[i + 1] / d[i];
        const s = a * a + b * b;
        if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return (x) => {
        if (x <= xs[0]) return ys[0];
        if (x >= xs[n - 1]) return ys[n - 1];
        let i = 0;
        while (x > xs[i + 1]) i++;
        const h = xs[i + 1] - xs[i];
        const t = (x - xs[i]) / h;
        const t2 = t * t;
        const t3 = t2 * t;
        return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
    };
}
const frameAt = monotone(KNOTS);
const focusAt = monotone(FOCUS);

if (root) start();

function start() {
    const stage = root.querySelector('.orchard-stage');
    const film = root.querySelector('.orchard-film');
    const canvas = film.querySelector('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });
    const path = root.dataset.framePath;
    const url = (i) => `${path}f${String(i).padStart(4, '0')}.avif`;
    const debug = /orchard-debug/.test(location.search);

    /* ------------------------------------------------------------ Beats */
    const beats = [...root.querySelectorAll('.beat')].map((element) => {
        const [a, b, c, d] = element.dataset.frames.split(',').map(Number);
        const [ax, ay] = element.dataset.anchor.split(',').map(Number);
        const [alignX, alignY] = element.dataset.align.split(' ');
        const title = element.querySelector('.beat-title');
        const words = splitWords(title);
        return {
            element, a, b, c, d, ax, ay, alignX, alignY, words,
            w: 0, h: 0, x: NaN, y: NaN, state: '',
        };
    });

    // Wrap each word of a heading in a mask. Line breaks written into the heading are kept; non-breaking spaces stay inside a word.
    function splitWords(heading) {
        const words = [];
        const parts = [...heading.childNodes];
        heading.setAttribute('aria-label', heading.textContent.replace(/\s+/g, ' ').trim());
        heading.textContent = '';
        for (const node of parts) {
            if (node.nodeName === 'BR') { heading.append(node); continue; }
            for (const word of node.textContent.split(/[ \t\r\n]+/)) {
                if (!word) continue;
                if (heading.lastChild && heading.lastChild.nodeName !== 'BR') heading.append(' ');
                const mask = document.createElement('span');
                mask.className = 'beat-word';
                mask.setAttribute('aria-hidden', 'true');
                const inner = document.createElement('span');
                inner.textContent = word;
                inner.style.setProperty('--i', words.length);
                mask.append(inner);
                heading.append(mask);
                words.push(inner);
            }
        }
        return words;
    }

    /* ------------------------------------------------------------ Loading */
    const blobs = new Array(FRAMES);
    const requested = new Uint8Array(FRAMES);
    const failures = new Uint8Array(FRAMES);
    const thumbs = new Array(FRAMES);
    const bitmaps = new Map();
    const decoding = new Set();
    let fetching = 0;
    let fullLoad = false;
    let loaded = 0;

    // Coarse to fine: the opening, the ending and a sparse spread first so the film scrubs immediately.
    const order = [];
    const seen = new Uint8Array(FRAMES);
    const queue = (i) => { if (i >= 0 && i < FRAMES && !seen[i]) { seen[i] = 1; order.push(i); } };
    for (let i = 0; i <= 12; i++) queue(i);
    queue(LAST);
    for (const step of [64, 32, 16, THUMB_STEP, 4, 2, 1]) for (let i = 0; i < FRAMES; i += step) queue(i);
    let orderIndex = 0;

    function nextFetch() {
        if (active) {
            // Dense frames around the playhead, reaching further in the direction of travel.
            const centre = Math.round(displayed);
            for (let k = 0; k < 72; k++) {
                const i = centre + (k < 60 ? direction * k : -direction * (k - 59));
                if (i >= 0 && i < FRAMES && !requested[i]) return i;
            }
        }
        while (orderIndex < order.length) {
            const i = order[orderIndex];
            if (!fullLoad && i % THUMB_STEP && i > 12 && i !== LAST) return -1;
            orderIndex++;
            if (!requested[i]) return i;
        }
        return -1;
    }

    function pump() {
        while (fetching < FETCHES) {
            // Before the page has loaded, only the opening frames and the last one (a few small files) are fetched.
            const i = started ? nextFetch() : order.slice(0, 14).find((k) => !requested[k]) ?? -1;
            if (i < 0) break;
            requested[i] = 1;
            fetching++;
            fetch(url(i))
                .then((response) => { if (!response.ok) throw new Error(response.status); return response.blob(); })
                .then((blob) => {
                    blobs[i] = blob;
                    loaded++;
                    if (i % THUMB_STEP === 0 || i === LAST) makeThumb(i);
                    wake();
                })
                .catch(() => {
                    // Allow two retries, then leave the gap: the nearest loaded frame covers it.
                    if (++failures[i] < 3) requested[i] = 0;
                })
                .finally(() => { fetching--; pump(); });
        }
    }

    function makeThumb(i) {
        createImageBitmap(blobs[i], { resizeWidth: THUMB_W, resizeHeight: THUMB_W * SOURCE_H / SOURCE_W, resizeQuality: 'medium' })
            .then((bitmap) => { thumbs[i] = bitmap; needsDraw = true; wake(); })
            .catch(() => {});
    }

    // Frames worth holding: where the displayed frame is, where it will settle, and the frames it will pass
    // through on the way, spaced as far apart as it is currently moving per screen refresh. Then frames
    // beyond the target in the direction of travel, and a few behind for a reversal.
    function wanted() {
        const from = Math.round(displayed);
        const to = Math.round(target);
        // Strides are powers of two on a fixed grid, so frames decoded at one speed stay useful at another.
        const stride = speed < 1.5 ? 1 : 2 ** Math.min(5, Math.floor(Math.log2(speed)));
        const base = (direction > 0 ? Math.floor(from / stride) : Math.ceil(from / stride)) * stride;
        const list = [];
        // A decode takes a refresh or two, so the path starts one step ahead of the picture.
        for (let k = 1; list.length < CACHE - 8; k++) {
            const next = base + direction * stride * k;
            if (direction > 0 ? next >= to : next <= to) break;
            list.push(next);
            if (k === 4) list.push(to);
        }
        list.push(to, from);
        const toBase = (direction > 0 ? Math.floor(to / stride) : Math.ceil(to / stride)) * stride;
        for (let k = 1; list.length < CACHE - 4 && k <= 12; k++) {
            const ahead = toBase + direction * stride * k;
            if (ahead < 0 || ahead > LAST) break;
            list.push(ahead);
        }
        for (let k = 1; k <= 3; k++) list.push(from - direction * k);
        return [...new Set(list)].filter((i) => i >= 0 && i <= LAST);
    }

    function decode() {
        if (!active) return;
        const list = wanted();
        const keep = new Set(list);
        for (const i of list) {
            if (decoding.size >= DECODES) break;
            if (bitmaps.has(i) || decoding.has(i) || !blobs[i]) continue;
            decoding.add(i);
            const began = performance.now();
            createImageBitmap(blobs[i])
                .then((bitmap) => {
                    if (log) decodeTimes.push(Math.round(performance.now() - began));
                    bitmaps.set(i, bitmap);
                    if (Math.abs(i - shownTarget()) <= Math.abs(drawn - shownTarget())) needsDraw = true;
                    evict(keep);
                })
                .catch(() => {})
                .finally(() => { decoding.delete(i); wake(); });
        }
    }

    function evict(keep) {
        if (bitmaps.size <= CACHE) return;
        const centre = displayed;
        const spare = [...bitmaps.keys()].filter((i) => !keep.has(i) && i !== drawn)
            .sort((p, q) => Math.abs(q - centre) - Math.abs(p - centre));
        while (bitmaps.size > CACHE && spare.length) {
            const i = spare.shift();
            bitmaps.get(i).close();
            bitmaps.delete(i);
        }
    }

    /* ------------------------------------------------------------ Drawing */
    let vw = 0;
    let vh = 0;
    let dpr = 1;
    let rect = { x: 0, y: 0, w: 0, h: 0 };
    let drawn = -1;
    let drawnKind = '';
    let needsDraw = true;

    function shownTarget() { return Math.round(displayed); }

    // The sharp frame nearest in time wins unless a small one is much closer. While the film moves quickly,
    // "near" widens to the distance it travels per refresh, because those frames would be skipped anyway.
    function pick(frame) {
        if (bitmaps.has(frame)) return [frame, bitmaps.get(frame), 'full'];
        const reach = Math.max(3, Math.round(speed * 2) + 1);
        let full = -1;
        for (let k = 1; k <= 30; k++) {
            // Look first on the side the film has already passed, so motion never steps backwards.
            const behind = frame - direction * k;
            const ahead = frame + direction * k;
            if (bitmaps.has(behind)) { full = behind; break; }
            if (bitmaps.has(ahead)) { full = ahead; break; }
        }
        let thumb = -1;
        for (let k = 0; k <= LAST; k++) {
            if (thumbs[frame - direction * k]) { thumb = frame - direction * k; break; }
            if (thumbs[frame + direction * k]) { thumb = frame + direction * k; break; }
            if (frame - k < 0 && frame + k > LAST) break;
        }
        if (full >= 0 && (thumb < 0 || Math.abs(full - frame) <= reach || Math.abs(full - frame) <= Math.abs(thumb - frame))) {
            return [full, bitmaps.get(full), 'full'];
        }
        if (thumb >= 0) return [thumb, thumbs[thumb], 'thumb'];
        return null;
    }

    function coverRect(frame) {
        const scale = Math.max(vw / SOURCE_W, vh / SOURCE_H);
        const w = SOURCE_W * scale;
        const h = SOURCE_H * scale;
        return { x: (vw - w) / 2, y: (vh - h) * focusAt(frame), w, h };
    }

    function draw(frame) {
        const choice = pick(frame);
        const nextRect = coverRect(frame);
        const moved = Math.abs(nextRect.y - rect.y) > .25 || nextRect.w !== rect.w;
        rect = nextRect;
        if (moved) placeBeats();
        if (!choice) return;
        const [index, image, kind] = choice;
        // Never step against the direction of travel: keep the current picture until a frame on the right side is ready.
        if (drawn >= 0 && !moved && (index - drawn) * direction < 0 && (frame - drawn) * direction >= 0) return;
        if (!needsDraw && !moved && index === drawn && kind === drawnKind) return;
        needsDraw = false;
        ctx.drawImage(image, rect.x * dpr, rect.y * dpr, rect.w * dpr, rect.h * dpr);
        drawn = index;
        drawnKind = kind;
        root.dataset.frame = index;
        root.dataset.frameKind = kind;
    }

    function resize() {
        vw = stage.clientWidth;
        vh = stage.clientHeight;
        dpr = Math.min(devicePixelRatio || 1, 2);
        canvas.width = Math.round(vw * dpr);
        canvas.height = Math.round(vh * dpr);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        rect = { x: 0, y: 0, w: 0, h: 0 };
        for (const beat of beats) {
            beat.w = beat.element.offsetWidth;
            beat.h = beat.element.offsetHeight;
        }
        needsDraw = true;
        draw(Math.round(displayed));
        placeBeats();
    }

    /* Each beat sits at its anchor in film coordinates, kept inside a safe margin of the viewport. */
    function placeBeats() {
        const edge = clamp(vw * .052, 40, 100);
        const top = Math.max(32, vh * .06);
        const bottom = Math.max(32, vh * .05);
        for (const beat of beats) {
            let x = rect.x + beat.ax * rect.w;
            let y = rect.y + beat.ay * rect.h;
            if (beat.alignX === 'right') x -= beat.w;
            else if (beat.alignX === 'center') x -= beat.w / 2;
            if (beat.alignY === 'bottom') y -= beat.h;
            else if (beat.alignY === 'center') y -= beat.h / 2;
            x = Math.round(clamp(x, edge, Math.max(edge, vw - edge - beat.w)));
            y = Math.round(clamp(y, top, Math.max(top, vh - bottom - beat.h)));
            if (x !== beat.x || y !== beat.y) {
                beat.x = x;
                beat.y = y;
                beat.element.style.transform = `translate3d(${x}px,${y}px,0)`;
            }
        }
    }

    /* A beat is on between the middle of its entry frames and the middle of its exit frames. The change of
       state plays as a short timed transition (orchard.css), so wherever scrolling stops, every beat is either
       fully set or fully away, never caught half way through its mask. Words rise in from below going forwards
       and lift away upwards; scrolling back runs the same moves in reverse. */
    function updateBeats(frame) {
        for (const beat of beats) {
            const { a, b, c, d, element } = beat;
            const state = frame < (a + b) / 2 ? 'before' : frame > (c + d) / 2 ? 'after' : 'on';
            if (state === beat.state) continue;
            beat.state = state;
            element.dataset.state = state;
        }
    }

    /* ------------------------------------------------------------ Playback */
    let target = 0;
    let displayed = 0;
    let direction = 1;
    let speed = 0;
    let previous = 0;
    let active = false;
    let running = 0;
    let lastTime = 0;
    const log = debug ? [] : null;
    const decodeTimes = [];

    function readTarget() {
        const top = root.getBoundingClientRect().top;
        const screens = clamp(-top / Math.max(1, vh), 0, TRAVEL);
        return frameAt(screens);
    }

    function tick(now) {
        running = 0;
        const dt = lastTime ? Math.min(.064, (now - lastTime) / 1000) : 1 / 60;
        lastTime = now;
        target = readTarget();
        const gap = target - displayed;
        if (Math.abs(gap) > .5) {
            displayed += gap * (1 - Math.exp(-dt / SETTLE));
            direction = Math.sign(gap);
        } else {
            displayed = target;
        }
        speed = mix(speed, Math.abs(displayed - previous), .35);
        previous = displayed;
        const frame = Math.round(displayed);
        // A short, deliberate zoom-out while the hero's reveal mask opens on the orchard.
        const settle = 1 - inOut(range(-root.getBoundingClientRect().top / vh, 0, .55));
        film.style.transform = settle > 0 ? `scale(${(1 + settle * .08).toFixed(4)})` : '';
        draw(frame);
        updateBeats(displayed);
        decode();
        pump();
        root.dataset.target = Math.round(target);
        if (log) log.push([Math.round(now), +target.toFixed(2), +displayed.toFixed(2), drawn, drawnKind === 'full' ? 1 : 0, +(performance.now() - now).toFixed(2)]);
        const settled = displayed === target && drawn === frame && drawnKind === 'full';
        if (active || !settled) wake();
        else lastTime = 0;
    }

    function wake() {
        if (!running && live) running = requestAnimationFrame(tick);
    }

    /* ------------------------------------------------------------ Modes */
    let live = false;

    function setMode() {
        live = !reduced.matches;
        root.classList.toggle('is-live', live);
        root.style.setProperty('--orchard-travel', TRAVEL);
        if (!live) {
            for (const beat of beats) {
                beat.element.style.transform = '';
                beat.x = NaN;
                beat.y = NaN;
                beat.state = '';
                delete beat.element.dataset.state;
            }
            film.style.transform = '';
            return;
        }
        resize();
        target = displayed = previous = readTarget();
        wake();
    }

    new IntersectionObserver(([entry]) => {
        active = entry.isIntersecting;
        if (active) {
            fullLoad = true;
            pump();
        } else {
            // Far from the orchard: free the full-size bitmaps. Downloaded files and small frames are kept.
            for (const [i, bitmap] of bitmaps) if (i !== drawn) { bitmap.close(); bitmaps.delete(i); }
        }
        wake();
    }, { rootMargin: '100% 0px' }).observe(root);

    // Loading waits for the page's own load (the hero's model and images come first), then starts with
    // the opening frames and a sparse spread so the film scrubs as soon as the visitor reaches it.
    let started = false;
    const begin = () => { started = true; if (!reduced.matches) pump(); };
    const whenIdle = () => (window.requestIdleCallback ? requestIdleCallback(begin, { timeout: 1200 }) : setTimeout(begin, 300));
    if (document.readyState === 'complete') whenIdle();
    else addEventListener('load', whenIdle, { once: true });

    new ResizeObserver(() => { if (live) { resize(); wake(); } }).observe(stage);
    document.fonts?.ready.then(() => { if (live) resize(); });
    reduced.addEventListener('change', setMode);
    setMode();
    if (live) pump();

    if (debug) {
        window.freshPomOrchard = {
            log, decodeTimes,
            scrollFor(frame) {
                let lo = 0;
                let hi = TRAVEL;
                for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (frameAt(mid) < frame) lo = mid; else hi = mid; }
                return root.getBoundingClientRect().top + scrollY + hi * vh;
            },
            state: () => ({ target, displayed, drawn, drawnKind, loaded, cached: bitmaps.size, thumbs: thumbs.filter(Boolean).length }),
        };
    }
}
