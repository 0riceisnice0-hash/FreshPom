import Lenis from './vendor/lenis/lenis.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const inOut = (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const outCubic = (t) => 1 - (1 - t) ** 3;
const range = (value, start, end) => clamp((value - start) / (end - start));

/* ---------------------------------------------------------------- Sizes */
// Fresh Pom catalogue prices, https://www.freshpom.co.uk/api/products
const sizes = {
    250: { name: '250 ml', price: '£5.99', note: 'Perfect for a quick boost' },
    500: { name: '500 ml', price: '£7.99', note: 'Great for sharing' },
    1000: { name: '1 litre', price: '£11.99', note: 'Ideal for the whole family' },
};
const stages = [...document.querySelectorAll('[data-live-product]')];
const marker = document.querySelector('[data-size-marker]');
let currentSize = '500';

function placeMarker() {
    if (!marker) return;
    const row = marker.parentElement.querySelector(`[data-size-radio][value="${currentSize}"]`)?.closest('.size-row');
    const name = row?.querySelector('.size-name');
    if (!name) return;
    // Layout offsets, not client rects, so the rows' scroll reveal does not shift the band.
    const left = row.offsetLeft + name.offsetLeft;
    const top = row.offsetTop + name.offsetTop;
    const band = name.offsetHeight * .34;
    marker.style.setProperty('--marker-x', `${left - 6}px`);
    marker.style.setProperty('--marker-y', `${top + name.offsetHeight - band - name.offsetHeight * .06}px`);
    marker.style.setProperty('--marker-w', `${name.offsetWidth + 12}px`);
    marker.style.setProperty('--marker-h', `${band}px`);
}

function setSize(volume) {
    const size = sizes[volume];
    if (!size) return;
    const changed = currentSize !== String(volume);
    currentSize = String(volume);
    for (const radio of document.querySelectorAll('[data-size-radio]')) radio.checked = radio.value === currentSize;
    for (const node of document.querySelectorAll('[data-size-price]')) {
        node.textContent = size.price;
        if (changed && !reduced) {
            node.animate([{ transform: 'translateY(.18em)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.22,.8,.26,1)' });
        }
    }
    for (const node of document.querySelectorAll('[data-size-name]')) node.textContent = size.name;
    for (const node of document.querySelectorAll('[data-size-note]')) node.textContent = size.note;
    for (const link of document.querySelectorAll('[data-choose]')) link.setAttribute('aria-current', String(link.dataset.choose === currentSize));
    for (const stage of stages) {
        if (stage.dataset.productSize === currentSize) continue;
        stage.dataset.productSize = currentSize;
        stage.dispatchEvent(new CustomEvent('freshpom:size', { detail: { volume: Number(currentSize) } }));
    }
    placeMarker();
}

document.addEventListener('change', (event) => {
    if (event.target.matches('[data-size-radio]')) setSize(event.target.value);
});
setSize('500');

/* ---------------------------------------------------------------- Header and shop menu */
const header = document.querySelector('[data-header]');
const shop = document.querySelector('[data-shop]');
const shopToggle = shop.querySelector('[data-shop-toggle]');
const shopPanel = shop.querySelector('[data-shop-panel]');
let closeTimer;
let hideTimer;

function openShop() {
    clearTimeout(closeTimer);
    clearTimeout(hideTimer);
    if (shopToggle.getAttribute('aria-expanded') === 'true') return;
    shopPanel.hidden = false;
    shopToggle.setAttribute('aria-expanded', 'true');
    shop.classList.add('is-open');
    requestAnimationFrame(() => requestAnimationFrame(() => shopPanel.classList.add('is-open')));
}
function closeShop() {
    clearTimeout(closeTimer);
    if (shopToggle.getAttribute('aria-expanded') !== 'true') return;
    shopToggle.setAttribute('aria-expanded', 'false');
    shop.classList.remove('is-open');
    shopPanel.classList.remove('is-open');
    hideTimer = setTimeout(() => { shopPanel.hidden = true; }, reduced ? 0 : 200);
}
shopToggle.addEventListener('click', () => (shopToggle.getAttribute('aria-expanded') === 'true' ? closeShop() : openShop()));
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    shop.addEventListener('pointerenter', openShop);
    shop.addEventListener('pointerleave', () => {
        closeTimer = setTimeout(() => { if (!shop.contains(document.activeElement)) closeShop(); }, 180);
    });
}
shop.addEventListener('focusout', (event) => { if (!shop.contains(event.relatedTarget)) closeShop(); });
shop.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    closeShop();
    shopToggle.focus();
});
// Keyboard focus arriving in a hidden header brings it back.
header.addEventListener('focusin', () => { if (header.dataset.state === 'hidden') header.dataset.state = 'solid'; });
shopPanel.addEventListener('click', (event) => {
    const choice = event.target.closest('[data-choose]');
    if (!choice) return;
    setSize(choice.dataset.choose);
    closeShop();
});

/* ---------------------------------------------------------------- Wordmark */
// Each letter arrives from its own place and leaves back towards it when the hero exits.
const origins = [
    { x: -1.5, y: -1.25, r: -38, s: .6 },
    { x: .25, y: -1.9, r: 28, s: 1.45 },
    { x: -.85, y: 1.75, r: -22, s: .5 },
    { x: 1.3, y: -1.35, r: 34, s: .7 },
    { x: 2.4, y: .55, r: 24, s: 1.3 },
    { x: -1.9, y: 1.15, r: -30, s: .7 },
    { x: .35, y: 2.05, r: 40, s: .45 },
    { x: 2.6, y: -.65, r: -26, s: 1.35 },
];
const jitter = [0, 25, -10, 18, 0, 34, -6, 12];

function restOf(glyph) {
    const style = getComputedStyle(glyph);
    const size = parseFloat(style.fontSize);
    const ry = parseFloat(style.getPropertyValue('--ry')) || 0;
    const rr = parseFloat(style.getPropertyValue('--rr')) || 0;
    return { size, y: ry * size, r: rr };
}

function hop(glyph, index, delay = 0) {
    if (reduced) return;
    const running = glyph.getAnimations().find((animation) => animation.id === 'hop');
    if (running && running.currentTime < 380) return;
    running?.cancel();
    const { size, y, r } = restOf(glyph);
    const lean = index % 2 ? 7 : -7;
    const at = (dy, rot, sx, sy) => `translateY(${y + dy * size}px) rotate(${r + rot}deg) scale(${sx},${sy})`;
    const animation = glyph.animate([
        { transform: at(0, 0, 1, 1), easing: 'cubic-bezier(.3,0,.5,1)' },
        { transform: at(.025, 0, 1.08, .88), offset: .16, easing: 'cubic-bezier(.15,.75,.3,1)' },
        { transform: at(-.3, lean, .93, 1.09), offset: .48, easing: 'cubic-bezier(.55,0,.75,.4)' },
        { transform: at(.02, -lean * .2, 1.07, .92), offset: .78, easing: 'cubic-bezier(.3,.6,.4,1)' },
        { transform: at(0, 0, 1, 1) },
    ], { duration: 620, delay });
    animation.id = 'hop';
}

function arrive(type) {
    const slots = [...type.querySelectorAll('.wm-slot')];
    const size = parseFloat(getComputedStyle(type).fontSize);
    slots.forEach((slot, index) => {
        const o = origins[index % origins.length];
        const delay = 160 + index * 82 + jitter[index % jitter.length];
        const target = slot.querySelector('.wm-arrive');
        target.animate([
            { transform: `translate(${o.x * size}px,${o.y * size}px) rotate(${o.r}deg) scale(${o.s})`, easing: 'cubic-bezier(.2,.7,.25,1)' },
            { transform: `translate(0,${-.075 * size}px) rotate(${-o.r * .07}deg) scale(1.035,.97)`, offset: .64, easing: 'cubic-bezier(.45,0,.55,1)' },
            { transform: `translate(0,${.022 * size}px) rotate(${o.r * .015}deg) scale(.985,1.02)`, offset: .84, easing: 'cubic-bezier(.45,0,.55,1)' },
            { transform: 'none' },
        ], { duration: 1150, delay, fill: 'backwards' });
        target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay, fill: 'backwards', easing: 'ease-out' });
    });
    type.classList.add('is-ready');
}

const wordmarks = [...document.querySelectorAll('[data-wordmark] .wordmark-type')];
for (const type of wordmarks) {
    type.querySelectorAll('.wm-glyph').forEach((glyph, index) => {
        glyph.addEventListener('pointerenter', (event) => { if (event.pointerType !== 'touch') hop(glyph, index); });
    });
}
const heroType = document.querySelector('.hero .wordmark-type');
const footerType = document.querySelector('.wordmark-footer');
if (reduced) {
    wordmarks.forEach((type) => type.classList.add('is-ready'));
} else {
    const fontReady = document.fonts.load('800 100px Bricolage').catch(() => {});
    const displayReady = Promise.race([fontReady, new Promise((resolve) => setTimeout(resolve, 450))]);
    const startupReady = document.documentElement.classList.contains('startup-pending')
        ? new Promise((resolve) => addEventListener('freshpom:startup-ready', resolve, { once: true }))
        : Promise.resolve();
    Promise.all([displayReady, startupReady]).then(() => arrive(heroType));
    new IntersectionObserver((entries, observer) => {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        arrive(footerType);
    }, { threshold: .45 }).observe(footerType);
}
// Keyboard visitors meet the logo link first, so the letters greet its focus with a wave.
document.querySelector('.brand').addEventListener('focus', (event) => {
    if (!event.target.matches(':focus-visible')) return;
    heroType.querySelectorAll('.wm-glyph').forEach((glyph, index) => hop(glyph, index, index * 55));
});

/* ---------------------------------------------------------------- Smooth scroll */
if (!reduced) {
    window.freshPomLenis = new Lenis({ autoRaf: true, smoothWheel: true, syncTouch: false, lerp: .1, anchors: true });
}

/* ---------------------------------------------------------------- Scroll engine */
const heroRun = document.querySelector('[data-hero-run]');
const hero = document.querySelector('[data-hero]');
const heroGround = document.querySelector('[data-hero-ground]');
const heroRing = document.querySelector('[data-hero-ring]');
const heroBottle = document.querySelector('[data-hero-bottle]');
const firstSection = document.querySelector('[data-scene]');
const heroSlots = [...heroType.querySelectorAll('.wm-slot')];
const heroExits = [...hero.querySelectorAll('[data-exit]')];
const fruitPaths = {
    far: { x: -.05, y: -.34, r: -18, s: .85, depth: 8 },
    back: { x: .2, y: -.52, r: 26, s: 1.12, depth: 18 },
    front: { x: -.24, y: .62, r: -24, s: 1.45, depth: 30 },
    near: { x: .16, y: .7, r: 30, s: 1.75, depth: 46 },
};
const fruits = [...hero.querySelectorAll('[data-fruit]')].map((element) => ({
    element, img: element.querySelector('img'), path: fruitPaths[element.dataset.fruit],
}));

let vw = innerWidth;
let vh = innerHeight;
let heroTravel = 0;
let heroOverlap = 0;
let heroFontSize = 0;
let firstSectionTop = 0;
let revealCentre = { x: 0, y: 0, r: 1 };
let bottleBounds = { left: 0, top: 0 };
let lastY = -1;
let lastDirectionY = 0;
let dirty = true;
let scheduledFrame = 0;
const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
const pieces = { lines: [], rises: [], masks: [], floats: [] };

function pageTop(element) {
    return element.getBoundingClientRect().top + scrollY;
}

function measure() {
    vw = innerWidth;
    vh = innerHeight;
    if (heroRun.classList.contains('is-linked')) {
        heroTravel = heroRun.offsetHeight - vh;
        heroOverlap = -parseFloat(getComputedStyle(heroRun).marginBottom) - vh;
    }
    heroFontSize = parseFloat(getComputedStyle(heroType).fontSize);
    firstSectionTop = pageTop(firstSection);
    const bottle = heroBottle.getBoundingClientRect();
    const heroBox = hero.getBoundingClientRect();
    bottleBounds = { left: bottle.left - heroBox.left, top: bottle.top - heroBox.top };
    // The orchard window opens from the spot the bottle stood on.
    const cx = bottleBounds.left + bottle.width / 2;
    const cy = bottleBounds.top + bottle.height * .58;
    revealCentre = { x: cx, y: cy, r: Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)) + 40 };

    const transformed = document.querySelectorAll('.lines .line > span, [data-rise], [data-float], [data-mask], [data-mask] img');
    transformed.forEach((element) => { element.style.transform = ''; element.style.clipPath = ''; });
    pieces.lines = [...document.querySelectorAll('.lines')].map((heading) => ({
        top: pageTop(heading), spans: [...heading.querySelectorAll('.line > span')],
    }));
    pieces.rises = [...document.querySelectorAll('[data-rise]')].map((element) => ({ element, top: pageTop(element) }));
    pieces.masks = [...document.querySelectorAll('[data-mask]')].map((element) => {
        const rect = element.getBoundingClientRect();
        const img = element.querySelector('img');
        return { element, img, top: rect.top + scrollY, height: rect.height, depth: parseFloat(img.dataset.depth || '.1') };
    });
    pieces.floats = [...document.querySelectorAll('[data-float]')].map((element) => {
        const rect = element.getBoundingClientRect();
        return {
            element, centre: rect.top + scrollY + rect.height / 2,
            speed: parseFloat(element.dataset.float || '0'), turn: parseFloat(element.dataset.turn || '0'), drift: parseFloat(element.dataset.drift || '0'),
        };
    });
    placeMarker();
    dirty = true;
    wake();
}

function updateHeader(y) {
    const focused = document.activeElement;
    if (shop.classList.contains('is-open') || (header.contains(focused) && focused.matches(':focus-visible'))) {
        header.dataset.state = y < 30 ? 'top' : 'solid';
        return;
    }
    const exitEnd = heroTravel ? heroTravel - heroOverlap : vh * .6;
    if (y < Math.max(30, exitEnd * .7)) {
        header.dataset.state = 'top';
    } else if (y > lastDirectionY + 6) {
        header.dataset.state = 'hidden';
        lastDirectionY = y;
    } else if (y < lastDirectionY - 6) {
        header.dataset.state = 'solid';
        lastDirectionY = y;
    }
}

function updateHero(y) {
    if (!heroTravel) return;
    // Act one (0 to exitEnd): the letters, copy and fruit leave while the bottle holds its position.
    // Act two (exitEnd to heroTravel): the orchard is pinned underneath and a window opens from where the bottle stood.
    const exitEnd = heroTravel - heroOverlap;
    const p = clamp(y / exitEnd);
    const reveal = range(y, exitEnd, heroTravel);
    hero.classList.toggle('is-leaving', p > .015);

    heroSlots.forEach((slot, index) => {
        const o = origins[index];
        const local = range(p, index * .02, .62 + index * .02);
        const e = inOut(local);
        if (!local) {
            slot.style.transform = '';
            slot.style.opacity = '';
            return;
        }
        slot.style.transform = `translate(${o.x * 1.25 * heroFontSize * e}px,${o.y * 1.25 * heroFontSize * e}px) rotate(${o.r * 1.2 * e}deg) scale(${mix(1, o.s, e)})`;
        slot.style.opacity = String(1 - smooth(range(local, .3 + o.s * .1, .74 + o.s * .1)));
    });
    for (const element of heroExits) {
        const order = Number(element.dataset.exit);
        const local = order === 4 ? range(p, 0, .14) : range(p, .03 + order * .05, .45 + order * .05);
        const e = inOut(local);
        element.style.transform = local ? `translateY(${-70 * e}px)` : '';
        element.style.opacity = local ? String(1 - e) : '';
        if (order === 4) element.inert = local >= 1;
    }
    for (const { element, path } of fruits) {
        const e = inOut(range(p, .02, .9));
        element.style.transform = e ? `translate(${path.x * vw * e}px,${path.y * vh * e}px) rotate(${path.r * e}deg) scale(${mix(1, path.s, e)})` : '';
    }

    heroBottle.inert = p > .015;
    if (reveal <= 0) {
        heroGround.style.maskImage = '';
        heroBottle.style.maskImage = '';
        heroRing.style.opacity = '0';
        hero.style.visibility = '';
        hero.style.pointerEvents = '';
    } else if (reveal >= 1) {
        hero.style.visibility = 'hidden';
        heroBottle.style.maskImage = '';
    } else {
        // Opens briskly from the bottle's spot, then eases out as it reaches the corners.
        const radius = (1 - (1 - reveal) ** 2.2) * revealCentre.r;
        heroGround.style.maskImage = `radial-gradient(circle at ${revealCentre.x}px ${revealCentre.y}px, transparent ${radius}px, #000 ${radius + 1.5}px)`;
        heroBottle.style.maskImage = `radial-gradient(circle at ${revealCentre.x - bottleBounds.left}px ${revealCentre.y - bottleBounds.top}px, transparent ${radius}px, #000 ${radius + 1.5}px)`;
        // A thin cream rim frames the window, fading as it reaches the screen edges.
        heroRing.style.width = heroRing.style.height = `${radius * 2}px`;
        heroRing.style.transform = `translate(${revealCentre.x - radius}px,${revealCentre.y - radius}px)`;
        heroRing.style.opacity = String(1 - smooth(range(reveal, .45, .85)));
        hero.style.visibility = '';
        hero.style.pointerEvents = 'none';
    }
}

function updateSections(y) {
    for (const { top, spans } of pieces.lines) {
        const progress = range(y + vh - top, vh * .06, vh * .4);
        spans.forEach((span, index) => {
            const e = outCubic(range(progress, index * .2, .8 + index * .2));
            span.style.transform = e >= 1 ? '' : `translateY(${(1 - e) * 106}%) rotate(${(1 - e) * 3}deg)`;
        });
    }
    for (const { element, top } of pieces.rises) {
        const e = outCubic(range(y + vh - top, vh * .04, vh * .34));
        element.style.transform = e >= 1 ? '' : `translateY(${(1 - e) * 46}px)`;
        element.style.opacity = e >= 1 ? '' : String(e);
    }
    for (const { element, img, top, height, depth } of pieces.masks) {
        const e = inOut(range(y + vh - top, 0, Math.min(vh * .75, height)));
        const centre = (top + height / 2 - y - vh / 2) / vh;
        element.style.clipPath = e >= 1 ? '' : `inset(${(1 - e) * 100}% 0 0 0)`;
        img.style.transform = `translateY(${centre * depth * -100}%) scale(${1 + depth * 1.6 + (1 - e) * .14})`;
    }
    for (const { element, centre, speed, turn, drift } of pieces.floats) {
        const d = (centre - y - vh / 2) / vh;
        if (Math.abs(d) > 1.6) continue;
        element.style.transform = `translate(${d * drift}px,${d * speed * vh}px) rotate(${d * turn}deg)`;
    }
}

function frame() {
    scheduledFrame = 0;
    const y = window.freshPomLenis ? window.freshPomLenis.animatedScroll : scrollY;
    const heroVisible = y < heroTravel;
    const pointerMoving = heroVisible && (Math.abs(pointer.x - pointer.tx) > .001 || Math.abs(pointer.y - pointer.ty) > .001);
    if (pointerMoving) {
        pointer.x = mix(pointer.x, pointer.tx, .08);
        pointer.y = mix(pointer.y, pointer.ty, .08);
        for (const { img, path } of fruits) {
            img.style.translate = `${pointer.x * path.depth}px ${pointer.y * path.depth * .7}px`;
        }
    }
    if (dirty || y !== lastY) {
        updateHeader(y);
        if (heroVisible || lastY < heroTravel || dirty) updateHero(y);
        if (dirty || Math.max(y, lastY) + vh >= firstSectionTop) updateSections(y);
        lastY = y;
        dirty = false;
    }
    if (pointerMoving) wake();
}

function wake() {
    if (!scheduledFrame) scheduledFrame = requestAnimationFrame(frame);
}

if (reduced) {
    const onScroll = () => {
        const y = scrollY;
        header.dataset.state = y < 30 ? 'top' : 'solid';
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
} else {
    heroRun.classList.add('is-linked');
    addEventListener('scroll', wake, { passive: true });
    addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch' || scrollY >= heroTravel) return;
        pointer.tx = (event.clientX / vw - .5) * 2;
        pointer.ty = (event.clientY / vh - .5) * 2;
        wake();
    }, { passive: true });
    measure();
    new ResizeObserver(() => measure()).observe(document.body);
    addEventListener('resize', measure);
    addEventListener('load', measure);
    document.fonts.ready.then(measure);
}

// A deep link (for example /#find) jumps before the linked hero adds its scroll room, so jump again once laid out.
if (location.hash.length > 1) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) {
        requestAnimationFrame(() => {
            if (window.freshPomLenis) window.freshPomLenis.scrollTo(target, { immediate: true, force: true });
            else target.scrollIntoView();
        });
    }
}
