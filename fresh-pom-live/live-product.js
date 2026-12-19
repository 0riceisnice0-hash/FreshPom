import {
    BackSide, Box3, BufferAttribute, CanvasTexture, Color, CustomBlending, CylinderGeometry, DirectionalLight,
    DoubleSide, FrontSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, NeutralToneMapping, OneFactor,
    OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Scene, ShaderChunk, SphereGeometry,
    SRGBColorSpace, SrcAlphaFactor, TextureLoader, Vector3, WebGLRenderer, ZeroFactor,
} from './vendor/three/three.module.min.js';
import { GLTFLoader } from './vendor/three/loaders/GLTFLoader.js';

const asset = (path) => new URL(path, import.meta.url).href;
const labelArt = { front: asset('assets/hero/label-front.webp'), back: asset('assets/hero/label-back.webp') };

// Composition. The camera never moves: the bottle turns beneath fixed studio lights.
const framing = { distance: 2.03, aim: .51, rise: .16, fov: 37 };
const restYaw = -.06;
const sizeScale = { 250: .88, 500: 1, 1000: 1.065 };
const startupPainted = document.documentElement.classList.contains('startup-pending')
    ? new Promise((resolve) => addEventListener('freshpom:startup-ready', () => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
    }, { once: true }))
    : Promise.resolve();

// Interaction feel.
const coastTime = .34;          // seconds for spin velocity to fall by 1/e after release
const friction = .45;           // rad/s² of dry friction at the end of a coast
const followTime = .04;         // light smoothing while the pointer is held
const settleRate = 8.5;         // critically damped spring for tilt, reset and size (rad/s)
const tiltLimit = .13;          // rubber-band limit for the vertical "peek"
const maxSpin = 14;             // rad/s

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const wrapAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
const rubber = (value, limit) => Math.sign(value) * limit * (1 - 1 / (Math.abs(value) / limit + 1));

// Critically damped spring step (exact for a fixed dt, so it cannot jitter as it settles).
function spring(state, target, rate, dt) {
    const offset = state.value - target;
    const decay = Math.exp(-rate * dt);
    const next = (offset + (state.velocity + rate * offset) * dt) * decay;
    state.velocity = (state.velocity - (state.velocity + rate * offset) * rate * dt) * decay;
    state.value = target + next;
}

/* Studio: an HDR room lit by large emissive cards, prefiltered once with PMREM.
   Fixed in world space, so highlights stay put while the bottle turns. */
export function buildStudio(renderer, lighting) {
    const studio = new Scene();
    const room = new SphereGeometry(30, 64, 32);
    const tint = [];
    const top = new Color('#3d0f1c');
    const floor = new Color('#12030a');
    for (let i = 0; i < room.attributes.position.count; i++) {
        const y = room.attributes.position.getY(i) / 30;
        const colour = floor.clone().lerp(top, clamp(y * .5 + .5, 0, 1) ** 1.4);
        tint.push(colour.r, colour.g, colour.b);
    }
    room.setAttribute('color', new BufferAttribute(new Float32Array(tint), 3));
    studio.add(new Mesh(room, new MeshBasicMaterial({ vertexColors: true, side: BackSide })));

    // Softbox face: full brightness with a short feathered edge, like a diffusion panel.
    const face = document.createElement('canvas');
    face.width = face.height = 128;
    const paint = face.getContext('2d');
    const feather = (horizontal) => {
        const ramp = paint.createLinearGradient(0, 0, horizontal ? 128 : 0, horizontal ? 0 : 128);
        ramp.addColorStop(0, 'rgba(255,255,255,0)');
        ramp.addColorStop(.12, 'rgba(255,255,255,1)');
        ramp.addColorStop(.88, 'rgba(255,255,255,1)');
        ramp.addColorStop(1, 'rgba(255,255,255,0)');
        return ramp;
    };
    paint.fillStyle = feather(true);
    paint.fillRect(0, 0, 128, 128);
    paint.globalCompositeOperation = 'destination-in';
    paint.fillStyle = feather(false);
    paint.fillRect(0, 0, 128, 128);
    const faceTexture = new CanvasTexture(face);
    const card = (width, height, strength, colour, x, y, z, target = [0, y, 0]) => {
        const panel = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({
            color: new Color(colour).multiplyScalar(strength), side: DoubleSide,
            map: faceTexture, transparent: true, depthWrite: false,
        }));
        panel.position.set(x, y, z);
        panel.lookAt(...target);
        studio.add(panel);
    };
    const panels = lighting ?? [
        [4.2, 4.6, 55, '#fff6ef', -6.2, 3.4, 6.8], // Key softbox
        [1.1, 10, 45, '#fff6ef', -6.6, 0, 6.4], // Left strip
        [.8, 8, 30, '#fff1ec', 7.6, 1, 4.8], // Right strip
        [7, 4, 2.6, '#fff7f2', 0, 9, 1.5, [0, 0, 0]], // Overhead softbox
        [.6, 9, .5, '#ffe4e2', -7.2, 1.5, -5.5],
        [.6, 9, .5, '#ffe4e2', 7.2, 1.5, -5.5],
        [8, 7, 3.4, '#ffd9cf', 0, 1.5, -9], // Warm backlight through the juice
        [10, 2.2, .55, '#ffe9e4', 0, -2.6, 8, [0, 0, 0]], // Low bounce card
    ];
    for (const panel of panels) card(...panel);

    const pmrem = new PMREMGenerator(renderer);
    const target = pmrem.fromScene(studio, 0, .1, 100, { size: 512 });
    pmrem.dispose();
    faceTexture.dispose();
    studio.traverse((item) => {
        item.geometry?.dispose();
        item.material?.dispose();
    });
    return target;
}

/* Transmission samples a buffer that three.js clears to white at 50% alpha when the canvas is
   transparent. Unmix that clear so clear glass shows the page behind it, not milk. */
function clearGlass(shader) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <transmission_pars_fragment>', ShaderChunk.transmission_pars_fragment
        .replace('vec4 getTransmissionSample(', 'vec4 getTransmissionSampleRaw(')
        .replace('vec3 volumeAttenuation(', `vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
            vec4 raw = getTransmissionSampleRaw( fragCoord, roughness, ior );
            float coverage = clamp( 2.0 * raw.a - 1.0, 0.0, 1.0 );
            return vec4( max( raw.rgb - ( 1.0 - coverage ), 0.0 ), coverage );
        }
        vec3 volumeAttenuation(`));
}

export function juiceMaterial(glow = 1, shoulderLight = 0) {
    const material = new MeshPhysicalMaterial({
        name: 'Fresh Pom juice',
        color: '#2c0308',
        roughness: .5,
        specularIntensity: 0,
        envMapIntensity: .25,
    });
    // Ruby transmittance per unit of depth, from attenuation colour #a90a39 over 1 unit.
    const attenuation = new Color('#a90a39');
    const sigma = new Vector3(-Math.log(attenuation.r), -Math.log(attenuation.g), -Math.log(attenuation.b));
    material.onBeforeCompile = (shader) => {
        shader.uniforms.juiceSigma = { value: sigma };
        shader.uniforms.juiceGlow = { value: glow };
        shader.uniforms.juiceShoulderLight = { value: shoulderLight };
        shader.vertexShader = shader.vertexShader
            .replace('void main() {', 'varying float juiceRadius;\nvarying float juiceHeight;\nvoid main() {\njuiceRadius = length( position.xz );\njuiceHeight = position.y;');
        shader.fragmentShader = shader.fragmentShader
            .replace('void main() {', 'uniform vec3 juiceSigma;\nuniform float juiceGlow;\nuniform float juiceShoulderLight;\nvarying float juiceRadius;\nvarying float juiceHeight;\nvoid main() {')
            .replace('#include <opaque_fragment>', `
            #ifdef ENVMAP_TYPE_CUBE_UV
            {
                // Light from the studio behind the bottle, refracted into the juice and absorbed
                // along the path: thin at the edges (bright, glowing), deep in the middle.
                vec3 viewDir = normalize( vViewPosition );
                float facing = saturate( dot( normal, viewDir ) );
                vec3 through = inverseTransformDirection( refract( -viewDir, normal, 1.0 / 1.34 ), viewMatrix );
                vec3 behind = textureCubeUV( envMap, envMapRotation * through, 0.42 ).rgb * envMapIntensity;
                float depth = 2.0 * juiceRadius * max( pow( facing, 0.6 ), 0.04 );
                float shoulder = 1.0 + juiceShoulderLight * smoothstep(0.68, 2.40, juiceHeight);
                outgoingLight += behind * exp( -juiceSigma * depth ) * juiceGlow * shoulder;
            }
            #endif
            #include <opaque_fragment>`);
    };
    return material;
}

export function glassMaterial() {
    const material = new MeshPhysicalMaterial({
        name: 'Clear PET',
        color: '#ffffff',
        metalness: 0,
        roughness: .035,
        transmission: 1,
        thickness: .03,
        ior: 1.5,
        specularIntensity: 1,
        envMapIntensity: .8,
        side: FrontSide,
    });
    material.onBeforeCompile = clearGlass;
    return material;
}

/* Reflections on the far wall of the bottle, added as light. Only the half of the surface
   behind the bottle axis draws, so the near wall's inside face cannot double the highlights. */
function farWallMaterial() {
    const material = new MeshPhysicalMaterial({
        color: '#000000',
        roughness: .04,
        ior: 1.5,
        specularIntensity: 1,
        envMapIntensity: .8,
        side: BackSide,
        depthWrite: false,
        blending: CustomBlending,
        blendSrc: OneFactor,
        blendDst: OneFactor,
        blendSrcAlpha: ZeroFactor,
        blendDstAlpha: OneFactor,
    });
    material.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
            .replace('void main() {', 'varying float axisDepth;\nvoid main() {')
            .replace('#include <project_vertex>', `#include <project_vertex>
            axisDepth = mvPosition.z - ( modelViewMatrix * vec4( 0.0, position.y, 0.0, 1.0 ) ).z;`);
        shader.fragmentShader = shader.fragmentShader
            .replace('void main() {', 'varying float axisDepth;\nvoid main() {\nif ( axisDepth > 0.0 ) discard;');
    };
    return material;
}

function labelMaterial(texture, renderer) {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return new MeshPhysicalMaterial({
        name: 'Gloss laminated label',
        map: texture,
        // A touch of the artwork as emission keeps the print vivid as it turns off the key.
        emissiveMap: texture,
        emissive: '#ffffff',
        emissiveIntensity: .2,
        roughness: .42,
        clearcoat: .2,
        clearcoatRoughness: .06,
        specularIntensity: .3,
        envMapIntensity: .3,
        alphaTest: .5,
        alphaToCoverage: true,
        side: FrontSide,
    });
}

// A label wrapped round the bottle wall, like a real sticker, rather than projected from the front.
function wrappedLabel(material, { radius, height, centre, aspect, facing }) {
    const sweep = (height * aspect) / radius;
    const geometry = new CylinderGeometry(radius, radius, height, 128, 1, true, facing - sweep / 2, sweep);
    const mesh = new Mesh(geometry, material);
    mesh.position.y = centre;
    return mesh;
}

function contactShadow(radius) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    context.fillStyle = '#000';
    context.fillRect(0, 0, size, size);
    context.globalCompositeOperation = 'lighter';
    const paint = (stops, cx = .5, cy = .5, scaleY = 1) => {
        context.save();
        context.translate(size * cx, size * cy);
        context.scale(1, scaleY);
        const gradient = context.createRadialGradient(0, 0, 0, 0, 0, size / 2);
        for (const [offset, alpha] of stops) gradient.addColorStop(offset, `rgba(255,255,255,${alpha})`);
        context.fillStyle = gradient;
        context.fillRect(-size / 2, -size / 2, size, size);
        context.restore();
    };
    paint([[0, .26], [.45, .15], [.75, .045], [1, 0]]);                 // broad soft penumbra
    paint([[0, .5], [.3, .48], [.38, .3], [.48, .06], [.58, 0]]);       // soft contact under the base
    const texture = new CanvasTexture(canvas);
    const material = new MeshBasicMaterial({
        color: '#22030c',
        alphaMap: texture,
        transparent: false,
        depthWrite: false,
        blending: CustomBlending,
        blendSrc: SrcAlphaFactor,
        blendDst: OneMinusSrcAlphaFactor,
        blendSrcAlpha: OneFactor,
        blendDstAlpha: OneMinusSrcAlphaFactor,
        toneMapped: false,
    });
    const plane = new Mesh(new PlaneGeometry(radius * 4.6, radius * 4.6), material);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = .002;
    plane.renderOrder = -1;
    return plane;
}

function mountProduct(root) {
    const canvas = root.querySelector('canvas');
    const reset = root.querySelector('[data-product-reset]');
    const status = root.querySelector('[data-product-status]');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (!canvas || !root.dataset.model) return;

    let renderer, scene, camera, pivot, shadow, height = 1;
    let visible = false, loading = false, contextLost = false, frame = 0, lastTime = 0, sizeDirty = true;
    let fitDistance = 1, environment, environmentLost = false;

    // Motion state. yaw spins freely with inertia; tilt is a rubber-banded peek that springs home.
    const yaw = { value: restYaw, velocity: 0, target: restYaw };
    const tilt = { value: 0, velocity: 0, target: 0 };
    const scale = { value: sizeScale[root.dataset.productSize] ?? 1, velocity: 0 };
    let scaleTarget = scale.value;
    let mode = 'rest';              // rest | drag | coast | home
    let drag;

    const setReady = () => {
        if (root.dataset.renderState === 'ready') return;
        root.dataset.renderState = 'ready';
        canvas.tabIndex = 0;
        canvas.removeAttribute('aria-hidden');
        canvas.setAttribute('role', 'group');
        canvas.setAttribute('aria-label', '3D bottle viewer. Drag or use the left and right arrow keys to turn the bottle. Home resets the view.');
        if (reset) reset.disabled = false;
    };

    function fallback() {
        root.dataset.renderState = 'fallback';
        canvas.removeAttribute('tabindex');
        canvas.setAttribute('aria-hidden', 'true');
        if (reset) reset.disabled = true;
    }

    function wake() {
        if (renderer && camera && visible && !contextLost && !frame) frame = requestAnimationFrame(tick);
    }

    function resize() {
        const width = canvas.clientWidth;
        const heightPx = canvas.clientHeight;
        if (!width || !heightPx) return false;
        const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2_600_000 / (width * heightPx)));
        renderer.setPixelRatio(ratio);
        renderer.setSize(width, heightPx, false);
        camera.aspect = width / heightPx;
        camera.updateProjectionMatrix();
        fitDistance = Math.max(1, .63 / camera.aspect);
        sizeDirty = false;
        return true;
    }

    function place() {
        const s = scale.value;
        pivot.scale.setScalar(s);
        pivot.rotation.set(tilt.value, yaw.value, 0, 'XYZ');
        shadow.scale.setScalar(s);
        const clearance = 1 + Math.max(0, s - 1) * .58;
        const distance = height * framing.distance * fitDistance * clearance;
        const aimY = height * framing.aim * s;
        camera.position.set(0, aimY + height * framing.rise, distance);
        camera.lookAt(0, aimY, 0);
    }

    function step(dt) {
        const instant = motion.matches;
        if (mode === 'drag') {
            const follow = instant ? 1 : 1 - Math.exp(-dt / followTime);
            yaw.value += (yaw.target - yaw.value) * follow;
            tilt.value += (tilt.target - tilt.value) * follow;
            tilt.velocity = 0;
            // Holding still: stop drawing until the pointer moves again.
            if (Math.abs(yaw.target - yaw.value) < 1e-5 && Math.abs(tilt.target - tilt.value) < 1e-5) {
                yaw.value = yaw.target;
                tilt.value = tilt.target;
                return scale.value !== scaleTarget && settleScale(dt, instant);
            }
        } else {
            if (mode === 'coast') {
                // Air drag (exponential) plus a little dry friction, so the spin comes to a
                // definite, smooth stop instead of creeping at sub-pixel speeds.
                const start = yaw.velocity;
                const dragged = start * Math.exp(-dt / coastTime);
                const end = Math.sign(dragged) * Math.max(0, Math.abs(dragged) - friction * dt);
                yaw.value += (start + end) * .5 * dt;
                yaw.velocity = end;
                if (!end) mode = 'rest';
            } else if (mode === 'home') {
                if (instant) { yaw.value = yaw.target; yaw.velocity = 0; }
                else spring(yaw, yaw.target, settleRate * .85, dt);
                if (Math.abs(yaw.value - yaw.target) < 2e-4 && Math.abs(yaw.velocity) < 2e-3) {
                    yaw.value = yaw.target; yaw.velocity = 0; mode = 'rest';
                }
            }
            if (instant) { tilt.value = 0; tilt.velocity = 0; }
            else if (tilt.value || tilt.velocity) {
                spring(tilt, 0, settleRate, dt);
                if (Math.abs(tilt.value) < 1e-4 && Math.abs(tilt.velocity) < 2e-3) tilt.value = tilt.velocity = 0;
            }
        }
        settleScale(dt, instant);
        return mode !== 'rest' || tilt.value !== 0 || scale.value !== scaleTarget;
    }

    function settleScale(dt, instant) {
        if (scale.value === scaleTarget) return false;
        if (instant) { scale.value = scaleTarget; scale.velocity = 0; }
        else spring(scale, scaleTarget, settleRate, dt);
        if (Math.abs(scale.value - scaleTarget) < 1e-4 && Math.abs(scale.velocity) < 1e-3) {
            scale.value = scaleTarget; scale.velocity = 0;
        }
        return scale.value !== scaleTarget;
    }

    function useEnvironment() {
        const previous = environment;
        environment = buildStudio(renderer);
        scene.traverse((item) => {
            if (item.isMesh && item.material.isMeshPhysicalMaterial) item.material.envMap = environment.texture;
        });
        if (!environmentLost) previous?.dispose();
        environmentLost = false;
    }

    function tick(time) {
        frame = 0;
        if (!renderer || contextLost) return;
        if (sizeDirty && !resize()) return;
        if (environmentLost) useEnvironment();
        const dt = lastTime ? clamp((time - lastTime) / 1000, 1 / 250, 1 / 24) : 1 / 60;
        lastTime = time;
        const moving = step(dt);
        place();
        renderer.render(scene, camera);
        setReady();
        const state = moving ? 'moving' : 'still';
        if (root.dataset.motion !== state) root.dataset.motion = state;
        if (moving) wake();
        else lastTime = 0;
    }

    async function load() {
        try {
            renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
            renderer.setClearColor(0x000000, 0);
            renderer.outputColorSpace = SRGBColorSpace;
            renderer.toneMapping = NeutralToneMapping;
            renderer.toneMappingExposure = 1;
            const loader = new TextureLoader();
            const [{ scene: model }, front, back] = await Promise.all([
                new GLTFLoader().loadAsync(root.dataset.model),
                loader.loadAsync(labelArt.front),
                loader.loadAsync(labelArt.back),
            ]);

            const glass = glassMaterial();
            const farWall = farWallMaterial();
            const juice = juiceMaterial();
            const cap = new MeshPhysicalMaterial({
                name: 'White cap', color: '#f4f0ea', roughness: .36, clearcoat: .35, clearcoatRoughness: .2, specularIntensity: .5, envMapIntensity: .3,
            });
            let labelParent;
            const discard = [];
            const walls = [];
            // Accept either the original export (with its projected sticker, which is replaced)
            // or the lean assets/hero/bottle.glb that ships without it.
            model.traverse((item) => {
                if (!item.isMesh) return;
                const name = `${item.material?.name ?? ''} ${item.name}`;
                if (/sticker|label/i.test(name)) {
                    labelParent = item.parent;
                    discard.push(item);
                } else if (/juice/i.test(name)) {
                    item.material = juice;
                } else if (/closure|cap|seal|ring/i.test(name)) {
                    item.material = cap;
                } else if (/PET|wall|thread|glass/i.test(name)) {
                    item.material = glass;
                    if (/wall/i.test(item.name)) {
                        labelParent ??= item.parent;
                        walls.push(item);
                    }
                }
            });
            for (const wall of walls) {
                const far = new Mesh(wall.geometry, farWall);
                far.position.copy(wall.position);
                far.quaternion.copy(wall.quaternion);
                far.scale.copy(wall.scale);
                wall.parent.add(far);
            }
            for (const item of discard) {
                item.parent.remove(item);
                item.geometry.dispose();
                item.material.map?.dispose();
                item.material.dispose();
            }
            const holder = labelParent ?? model;
            holder.add(
                wrappedLabel(labelMaterial(front, renderer), { radius: .5232, height: 1.0, centre: 1.27, aspect: front.image.width / front.image.height, facing: 0 }),
                wrappedLabel(labelMaterial(back, renderer), { radius: .5232, height: .84, centre: 1.22, aspect: back.image.width / back.image.height, facing: Math.PI }),
            );

            const bounds = new Box3().setFromObject(model);
            height = bounds.max.y - bounds.min.y;
            if (bounds.isEmpty() || !Number.isFinite(height) || height <= 0) throw new Error('Invalid product bounds');
            const centre = bounds.getCenter(new Vector3());
            model.position.set(-centre.x, -bounds.min.y, -centre.z);

            scene = new Scene();
            pivot = new Group();
            pivot.add(model);
            shadow = contactShadow(.5);
            // Two fixed lamps matching the key and fill cards: they give the label a believable
            // falloff as it turns away, and a moving clearcoat glint.
            const key = new DirectionalLight('#fff4ec', 3.2);
            key.position.set(-6.2, 6, 6.8);
            const fill = new DirectionalLight('#ffeef0', .8);
            fill.position.set(7.6, 3, 4.8);
            scene.add(pivot, shadow, key, fill);
            // Per-material env maps (rather than scene.environment) so each surface keeps its own intensity.
            useEnvironment();
            const view = new PerspectiveCamera(framing.fov, 1, .03, height * 20);
            await renderer.compileAsync(scene, view);
            camera = view;
            wake();
        } catch (error) {
            console.warn('Fresh Pom live bottle unavailable:', error);
            renderer?.dispose();
            renderer = null;
            fallback();
        }
    }

    // Pointer: the bottle follows the hand, then coasts with the release velocity.
    canvas.addEventListener('pointerdown', (event) => {
        if (root.dataset.renderState !== 'ready' || event.button !== 0 || drag) return;
        drag = {
            id: event.pointerId, x: event.clientX, y: event.clientY, pitch: 0,
            perPixel: 5.4 / Math.max(320, canvas.clientWidth), samples: [[event.timeStamp, yaw.value]],
        };
        yaw.target = yaw.value;
        yaw.velocity = 0;
        tilt.target = tilt.value;
        mode = 'drag';
        root.dataset.dragging = '';
        canvas.setPointerCapture(event.pointerId);
        wake();
    });
    canvas.addEventListener('pointermove', (event) => {
        if (!drag || drag.id !== event.pointerId) return;
        const moves = event.getCoalescedEvents?.() ?? [];
        for (const move of moves.length ? moves : [event]) {
            yaw.target += (move.clientX - drag.x) * drag.perPixel;
            drag.pitch += (move.clientY - drag.y) * drag.perPixel * .55;
            drag.x = move.clientX;
            drag.y = move.clientY;
            drag.samples.push([move.timeStamp, yaw.target]);
        }
        const since = event.timeStamp - 90;
        while (drag.samples.length > 2 && drag.samples[0][0] < since) drag.samples.shift();
        tilt.target = rubber(drag.pitch, tiltLimit);
        wake();
    });
    const release = (event) => {
        if (!drag || drag.id !== event.pointerId) return;
        const samples = drag.samples;
        const [firstTime, firstYaw] = samples[0];
        const [lastSampleTime, lastYaw] = samples[samples.length - 1];
        const span = (lastSampleTime - firstTime) / 1000;
        const stale = event.timeStamp - lastSampleTime > 70;
        let velocity = span > .008 && !stale ? (lastYaw - firstYaw) / span : 0;
        velocity = clamp(velocity, -maxSpin, maxSpin);
        // Carry on from where the bottle is drawn, including the little lag behind the pointer.
        yaw.value += (yaw.target - yaw.value) * .5;
        yaw.velocity = motion.matches ? 0 : velocity;
        mode = yaw.velocity ? 'coast' : 'rest';
        if (!yaw.velocity && Math.abs(yaw.target - yaw.value) > 1e-4) {
            yaw.velocity = 0;
            mode = 'home';
        }
        tilt.target = 0;
        drag = undefined;
        delete root.dataset.dragging;
        wake();
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('lostpointercapture', release);

    function nudge(direction) {
        // Arrow keys: an eighth of a turn that eases to a stop.
        const turn = Math.PI / 8;
        if (motion.matches) {
            yaw.value += direction * turn;
            mode = 'rest';
        } else {
            yaw.target = (mode === 'home' ? yaw.target : yaw.value) + direction * turn;
            mode = 'home';
        }
        wake();
    }

    function resetView() {
        // Return by the shortest way round to the composed angle.
        yaw.target = yaw.value - wrapAngle(yaw.value - restYaw);
        yaw.velocity = mode === 'coast' ? yaw.velocity : 0;
        mode = 'home';
        tilt.target = 0;
        if (status) status.textContent = 'Bottle view reset.';
        wake();
    }

    root.addEventListener('keydown', (event) => {
        if (root.dataset.renderState !== 'ready' || (event.target !== root && event.target !== canvas)) return;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            nudge(event.key === 'ArrowRight' ? 1 : -1);
        } else if (event.key === 'Home') {
            event.preventDefault();
            resetView();
        }
    });
    reset?.addEventListener('click', resetView);
    root.addEventListener('freshpom:size', (event) => {
        const volume = event.detail?.volume ?? root.dataset.productSize;
        scaleTarget = sizeScale[volume] ?? 1;
        wake();
    });
    canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault();
        contextLost = true;
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        fallback();
    });
    canvas.addEventListener('webglcontextrestored', () => {
        contextLost = false;
        sizeDirty = true;
        // The prefiltered studio lives in a render target, which does not survive a lost context.
        environmentLost = Boolean(scene);
        wake();
    });

    root.dataset.renderState = 'loading';
    if (reset) reset.disabled = true;
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !loading) {
            loading = true;
            startupPainted.then(() => {
                if (visible) load();
                else loading = false;
            });
        } else if (visible) {
            lastTime = 0;
            wake();
        } else if (frame) {
            cancelAnimationFrame(frame);
            frame = 0;
        }
    }, { rootMargin: '150px 0px' }).observe(root);
    new ResizeObserver(() => {
        sizeDirty = true;
        wake();
    }).observe(canvas);
    motion.addEventListener('change', wake);
}

document.querySelectorAll('[data-live-product]').forEach(mountProduct);
