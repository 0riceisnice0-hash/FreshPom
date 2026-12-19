import {
    Box3, DirectionalLight, DoubleSide, Mesh, MeshPhysicalMaterial, RingGeometry,
    NeutralToneMapping, OrthographicCamera, Plane, Quaternion, Scene, SRGBColorSpace,
    Vector3, WebGLRenderer,
} from './vendor/three/three.module.min.js';
import { GLTFLoader } from './vendor/three/loaders/GLTFLoader.js';
import { buildStudio, glassMaterial, juiceMaterial } from './live-product.js';

const axis = new Vector3(0, 1, 0);
const tiltAxis = new Vector3(1, 0, 0);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (t) => Math.max(0, Math.min(1, t));
// Broad lights graze the two sidewalls, like the supplied bottle photograph.
const productLighting = [
    [5.3, 10, 7.5, '#fff0ee', -8, .6, -2.8],
    [4.1, 9, 5.0, '#fff2f0', 8, 1.2, -3.7],
    [6.5, 3.5, 3.3, '#fff7f2', -.5, 8.1, 2.5, [0, 0, 0]],
    [6.2, 7, 1.7, '#ffe3df', 0, 2.8, -10],
    [8.5, 5.2, .35, '#ffeae5', .2, .8, 8.5],
];

function radiusProfile(geometry, bottom, top) {
    const points = geometry.getAttribute('position');
    const rows = new Map();
    for (let index = 0; index < points.count; index++) {
        const y = points.getY(index);
        const key = Math.round(y * 10000) / 10000;
        const radius = Math.hypot(points.getX(index), points.getZ(index));
        rows.set(key, Math.max(rows.get(key) ?? 0, radius));
    }
    const profile = [...rows].sort((a, b) => a[0] - b[0]);
    return (level) => {
        const y = mix(bottom, top, level);
        const index = profile.findIndex(([height]) => height >= y);
        if (index <= 0) return profile[index === -1 ? profile.length - 1 : 0][1];
        const [low, a] = profile[index - 1];
        const [high, b] = profile[index];
        return mix(a, b, (y - low) / (high - low));
    };
}

export async function createOpeningBottle() {
    const canvas = document.createElement('canvas');
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = NeutralToneMapping;
    renderer.localClippingEnabled = true;
    let environment;

    try {
        const address = new URL('./assets/product.glb', import.meta.url);
        const { scene: model } = await new GLTFLoader().loadAsync(address.href);
        const rig = model.children.find((node) => node.name.startsWith('Bottle'));
        const cap = rig?.children.find((node) => node.name.startsWith('Screw'));
        const liquid = rig?.children.find((node) => node.name.startsWith('Settled'));
        if (!cap || !liquid) throw new Error('The bottle model is missing its cap or juice mesh.');
        const scene = new Scene();
        scene.add(model);
        environment = buildStudio(renderer, productLighting);
        scene.environment = environment.texture;

        const glass = glassMaterial();
        glass.roughness = .15;
        glass.envMapIntensity = .64;
        const clearTransmission = glass.onBeforeCompile;
        glass.onBeforeCompile = (shader) => {
            clearTransmission(shader);
            shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
                reflectedLight.directSpecular *= 0.26;`);
        };
        const closure = new MeshPhysicalMaterial({
            color: '#f4f0ea', roughness: .33, clearcoat: .35, specularIntensity: .55, envMapIntensity: .4,
        });
        closure.onBeforeCompile = (shader) => {
            shader.vertexShader = 'varying vec3 capSurface;\n' + shader.vertexShader.replace(
                '#include <begin_vertex>', '#include <begin_vertex>\ncapSurface = position;',
            );
            shader.fragmentShader = 'varying vec3 capSurface;\n' + shader.fragmentShader.replace(
                '#include <color_fragment>', `#include <color_fragment>
                float seamAngle = atan(capSurface.x, capSurface.z);
                float seam = 1.0 - smoothstep(0.012, 0.044, abs(sin((seamAngle + 0.34) * 0.5)));
                float skirt = smoothstep(0.045, 0.059, capSurface.y) * (1.0 - smoothstep(0.144, 0.17, capSurface.y));
                diffuseColor.rgb *= 1.0 - 0.21 * seam * skirt;`,
            );
        };
        for (const mesh of rig.children) {
            if (/wall|thread/i.test(mesh.name)) mesh.material = glass;
            if (mesh === cap) mesh.material = closure;
            if (/label/i.test(mesh.name)) {
                // Keep the existing printed artwork readable against the glass reflections.
                mesh.material.roughness = .55;
                mesh.material.clearcoat = .08;
                mesh.material.specularIntensity = .2;
                mesh.material.emissiveIntensity = .78;
                mesh.material.envMapIntensity = .36;
            }
        }
        const key = new DirectionalLight('#fff4ed', 1.85);
        key.position.set(-5, 7, 9);
        const fill = new DirectionalLight('#ffe1e9', .60);
        fill.position.set(4, 2, 6);
        scene.add(key, fill);

        const bounds = new Box3().setFromObject(rig);
        const bodyHeight = bounds.max.y - bounds.min.y;
        const closedPosition = cap.position.clone();
        const closedRotation = cap.quaternion.clone();
        const capTurn = new Quaternion();
        const capTilt = new Quaternion();
        const fluidPlane = new Plane(new Vector3(0, -1, 0), 0);
        liquid.material = juiceMaterial(.73, .31);
        liquid.material.envMapIntensity = .115;
        liquid.material.clippingPlanes = [fluidPlane];
        liquid.geometry.computeBoundingBox();
        const bottom = liquid.geometry.boundingBox.min.y + .005;
        const top = liquid.geometry.boundingBox.max.y - .005;
        const radiusAt = radiusProfile(liquid.geometry, bottom, top);
        const neckTop = closedPosition.y + .09;
        const disc = new RingGeometry(0, 1, 72, 12).rotateX(-Math.PI / 2);
        const positions = disc.getAttribute('position');
        const radii = Array.from({ length: positions.count }, (_, i) => Math.hypot(positions.getX(i), positions.getZ(i)));
        const surface = new Mesh(disc, new MeshPhysicalMaterial({
            color: '#79102d', roughness: .27, side: DoubleSide, envMapIntensity: .55,
        }));
        rig.add(surface);

        const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 16000);
        camera.position.set(0, 430, 6400);
        camera.lookAt(0, 0, 0);
        let width, height, originX;
        const p = new Vector3();
        const project = (x, y, z = 0) => {
            p.set(x, y, z).applyMatrix4(rig.matrixWorld).project(camera);
            return { x: originX + (p.x + 1) * width / 2, y: (1 - p.y) * height / 2 };
        };

        function resize(w, h, dpr) {
            // The bottle and the cap always occupy the centre column. Keep transparent margins in the 2D canvas.
            width = Math.min(w, Math.ceil(h * .46));
            height = h;
            originX = (w - width) / 2;
            renderer.setPixelRatio(dpr);
            renderer.setSize(width, h, false);
            canvas.style.left = `${originX}px`;
            canvas.style.width = `${width}px`;
            camera.left = -width / 2;
            camera.right = width / 2;
            camera.top = h / 2;
            camera.bottom = -h / 2;
            camera.updateProjectionMatrix();
        }

        function pose(bottle, fillLevel, approach, thread, time) {
            const scale = bottle.bh / bodyHeight;
            model.scale.setScalar(scale);
            model.position.y = (height / 2 - bottle.y - bottle.bh) / .9977 - bounds.min.y * scale;

            cap.visible = approach > 0;
            cap.position.copy(closedPosition);
            cap.position.x += (1 - approach) * .14;
            // Start beyond the top of the picture so the cap has a continuous first visible frame.
            cap.position.y += (1 - approach) * (bottle.y / scale + .28) + (1 - thread) * .113;
            capTurn.setFromAxisAngle(axis, (1 - thread) * Math.PI * 3);
            capTilt.setFromAxisAngle(tiltAxis, (1 - approach) * -.22);
            cap.quaternion.copy(closedRotation).multiply(capTurn).multiply(capTilt);

            const level = clamp(fillLevel);
            liquid.visible = level > 0;
            surface.visible = level > 0 && level < .994;
            surface.position.y = mix(bottom, top, level);
            surface.scale.set(radiusAt(level), 1, radiusAt(level));
            if (surface.visible) {
                const strength = .011 * clamp(level * 12) * clamp((1 - level) * 7);
                for (let index = 0; index < positions.count; index++) {
                    const radius = radii[index];
                    const ripple = Math.sin(radius * 13 - time * 11) * (1 - radius) * strength;
                    positions.setY(index, ripple + radius ** 8 * .006);
                }
                positions.needsUpdate = true;
                disc.computeVertexNormals();
            }
            scene.updateMatrixWorld(true);
            fluidPlane.constant = level === 1 ? 1e5 : surface.getWorldPosition(p).y;
            return project(0, neckTop, .024);
        }

        await renderer.compileAsync(scene, camera);
        return {
            canvas, resize, pose,
            insidePoint(depth, angle, spread) {
                const y = mix(neckTop, bottom + .025, depth);
                const radius = radiusAt(clamp((y - bottom) / (top - bottom))) * .82 * spread;
                return project(Math.cos(angle) * radius, y, Math.sin(angle) * radius + .024);
            },
            draw() {
                if (renderer.getContext().isContextLost()) throw new Error('The bottle renderer lost its WebGL context.');
                renderer.render(scene, camera);
            },
            dispose() {
                environment.dispose();
                renderer.dispose();
                canvas.remove();
            },
        };
    } catch (error) {
        environment?.dispose();
        renderer.dispose();
        throw error;
    }
}
