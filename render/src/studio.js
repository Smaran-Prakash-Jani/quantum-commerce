// The photo studio every product is shot in: a seamless sweep, three soft boxes and a dim
// environment for reflections. Units are centimetres.
import * as THREE from 'three/webgpu';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';
import { ProceduralEquirectTexture } from 'three-gpu-pathtracer';

/** A floor that curves up into a back wall, so the background has no horizon line. */
function sweepGeometry({ width = 900, floorFront = 320, floorBack = 90, radius = 110, wall = 420 } = {}) {
  const arc = (Math.PI / 2) * radius;
  const floorLen = floorFront + floorBack;
  const total = floorLen + arc + wall;
  return new ParametricGeometry(
    (u, v, target) => {
      const x = (u - 0.5) * width;
      const s = v * total;
      if (s <= floorLen) {
        target.set(x, 0, floorFront - s);
      } else if (s <= floorLen + arc) {
        const a = (s - floorLen) / radius; // 0 .. PI/2
        target.set(x, radius - Math.cos(a) * radius, -floorBack - Math.sin(a) * radius);
      } else {
        target.set(x, radius + (s - floorLen - arc), -floorBack - radius);
      }
    },
    8,
    160,
  );
}

function softbox(width, height, intensity, color, position, target) {
  const light = new THREE.RectAreaLight(color, intensity, width, height);
  light.position.copy(position);
  light.lookAt(target);
  light.visibleToCameraRays = false;
  return light;
}

/**
 * Builds the studio around a product.
 * @param {object} o
 * @param {THREE.Color|string} o.backdrop  sweep colour
 * @param {THREE.Vector3} o.focus  where the lights aim (the product's visual centre)
 * @param {number} o.scale  light rig scale, so small objects get proportionally smaller boxes
 */
export function buildStudio({ backdrop = '#111113', focus = new THREE.Vector3(0, 4, 0), scale = 1, key = 1, rim = 1, fill = 1, warm = '#fff4e8', envBoost = 1, look = 'dark' } = {}) {
  const light = look === 'light';
  if (light) backdrop = '#c9c5be';
  const group = new THREE.Group();

  const sweep = new THREE.Mesh(
    sweepGeometry(),
    new THREE.MeshPhysicalMaterial({ color: backdrop, roughness: 0.92, metalness: 0 }),
  );
  sweep.position.z = 0;
  group.add(sweep);

  const s = scale;
  // key: big overhead box, slightly front-left; gives the shadow its shape
  group.add(softbox(150 * s, 110 * s, (light ? 3 : 1.6) * key, warm, new THREE.Vector3(-60 * s, 160 * s, 50 * s), focus));
  // a soft spot from above pools light around the product so the floor falls off into shadow
  const spot = new THREE.SpotLight(warm, (light ? 40000 : 70000) * key * s * s, 0, THREE.MathUtils.degToRad(22), 1, 2);
  spot.position.set(-15 * s, 170 * s, 35 * s);
  spot.target.position.copy(focus);
  spot.radius = 14 * s;
  if (!light) group.add(spot, spot.target);
  // fill: wide and weak, front right
  group.add(softbox(160 * s, 90 * s, 0.9 * fill, '#ffffff', new THREE.Vector3(120 * s, 45 * s, 150 * s), focus));

  const env = studioEnvironment(envBoost, light);
  return { group, environment: env };
}

const smooth = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
/** 1 inside |x| < half, fading to 0 over `soft`. */
const band = (x, half, soft) => 1 - smooth(half - soft, half + soft, Math.abs(x));

/**
 * A studio "HDRI": dark surroundings with softbox panels, so metal and gloss pick up long clean
 * highlights the way they do in a product photo.
 */
export function studioEnvironment(boost = 1, light = false) {
  const env = new ProceduralEquirectTexture(1024, 512);
  const dir = new THREE.Vector3();
  const D = THREE.MathUtils.degToRad;
  env.generationCallback = (polar, uv, coord, color) => {
    dir.setFromSpherical(polar);
    const { x, y, z } = dir;
    const az = Math.atan2(x, z); // 0 = toward the camera side (+z)
    const el = Math.asin(Math.max(-1, Math.min(1, y)));
    // dim graded surroundings
    const g = light ? 0.25 + 0.35 * smooth(-0.2, 1, y) : 0.006 + 0.018 * smooth(-0.2, 1, y);
    let r = g, gg = g, b = g * 1.05;
    // overhead panel
    if (y > 0.2) {
      const u = x / y, v = z / y;
      const k = band(u + 0.15, 0.55, 0.12) * band(v - 0.1, 0.38, 0.1) * 3.2;
      r += k; gg += k; b += k * 0.97;
    }
    // left strip, a little behind
    const ls = band(az - D(-105), D(7), D(3)) * band(el - D(26), D(26), D(6)) * 6;
    // right rim strip, further behind
    const rs = band(az - D(125), D(5), D(2.5)) * band(el - D(25), D(28), D(6)) * 8;
    // low wide reflector card in front
    const fc = band(az - D(20), D(40), D(15)) * band(el - D(6), D(7), D(4)) * 0.35;
    // big diffuser behind the camera: gives front faces of dark metal a soft sheen
    const cam = band(az - D(-38), D(26), D(14)) * band(el - D(30), D(17), D(10)) * 0.9;
    // high panel at the back: long highlights on top surfaces
    const back = band(az - D(165), D(30), D(14)) * band(el - D(32), D(13), D(8)) * 2.4;
    const add = ls + fc + cam + back;
    r += (add + rs * 0.95) * boost; gg += (add + rs * 0.97) * boost; b += (add + rs) * boost;
    color.setRGB(r, gg, b);
  };
  env.update();
  return env;
}
