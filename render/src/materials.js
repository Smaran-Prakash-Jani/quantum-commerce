// Physically based materials shared by every product.
import * as THREE from 'three/webgpu';

export const anodized = (color, roughness = 0.36) =>
  new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness });

export const polished = (color = '#d9d9dc', roughness = 0.12) =>
  new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness });

/** Soft-touch or PBT plastic: matte, a hint of clearcoat to catch the key light. */
export const plastic = (color, roughness = 0.62, clearcoat = 0.08) =>
  new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness, clearcoat, clearcoatRoughness: 0.5 });

export const gloss = (color, roughness = 0.18) =>
  new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness, clearcoat: 1, clearcoatRoughness: 0.05 });

export const rubber = (color = '#141414') =>
  new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.9 });

export const leather = (color) =>
  new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.55, sheen: 0.3, sheenRoughness: 0.6, sheenColor: '#ffffff' });

/** Knit fabric: fully rough with sheen, stitched normal map and heathered yarn colour. */
export function fabric(color, { repeat = [24, 24], sheen = '#8a8a8a', normal = 0.8 } = {}) {
  const { albedo, normalMap } = knitTextures();
  const m = new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0,
    roughness: 1,
    sheen: 1,
    sheenRoughness: 0.7,
    sheenColor: sheen,
  });
  m.map = albedo.clone();
  m.map.repeat.set(repeat[0], repeat[1]);
  m.normalMap = normalMap.clone();
  m.normalMap.repeat.set(repeat[0], repeat[1]);
  m.normalScale = new THREE.Vector2(normal, normal);
  return m;
}

export const emissive = (color, intensity = 4) =>
  new THREE.MeshPhysicalMaterial({ color: '#000000', emissive: color, emissiveIntensity: intensity, roughness: 0.5 });

export const glass = (tint = '#ffffff', roughness = 0.04) =>
  new THREE.MeshPhysicalMaterial({ color: tint, metalness: 0, roughness, transmission: 1, ior: 1.5, thickness: 0.2 });

let _knit;
/** A tileable jersey knit: rows of V-shaped stitches, each yarn loop a slightly different shade. */
function knitTextures() {
  if (_knit) return _knit;
  const n = 256, cells = 32, cell = n / cells;
  const height = new Float32Array(n * n);
  const shade = new Float32Array(n * n);
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const loops = [];
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) loops.push([0.86 + rand() * 0.14, 0.86 + rand() * 0.14]);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const ci = Math.floor(x / cell), cj = Math.floor(y / cell);
      const u = (x % cell) / cell, v = (y % cell) / cell;
      let best = 0, tone = 0.9;
      for (let side = 0; side < 2; side++) {
        const cx = side ? 0.73 : 0.27;
        const ang = side ? -0.45 : 0.45;
        const dx = u - cx, dy = v - 0.5;
        const rx = dx * Math.cos(ang) - dy * Math.sin(ang);
        const ry = dx * Math.sin(ang) + dy * Math.cos(ang);
        const d = (rx / 0.2) ** 2 + (ry / 0.5) ** 2;
        const h = d < 1 ? Math.sqrt(1 - d) : 0;
        if (h > best) { best = h; tone = loops[cj * cells + ci][side]; }
      }
      height[y * n + x] = best;
      shade[y * n + x] = tone * (0.75 + 0.25 * best);
    }
  }
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const ac = mk(), nc = mk();
  const ag = ac.getContext('2d'), ng = nc.getContext('2d');
  const a = ag.createImageData(n, n), nm = ng.createImageData(n, n);
  const H = (x, y) => height[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const s = Math.round(shade[y * n + x] * 255);
      a.data[i] = a.data[i + 1] = a.data[i + 2] = s; a.data[i + 3] = 255;
      const dx = (H(x + 1, y) - H(x - 1, y)) * 2.2, dy = (H(x, y + 1) - H(x, y - 1)) * 2.2;
      const len = Math.hypot(dx, dy, 1);
      nm.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      nm.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      nm.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      nm.data[i + 3] = 255;
    }
  }
  ag.putImageData(a, 0, 0); ng.putImageData(nm, 0, 0);
  const albedo = new THREE.CanvasTexture(ac);
  albedo.colorSpace = THREE.SRGBColorSpace;
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.colorSpace = THREE.NoColorSpace;
  for (const t of [albedo, normalMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  _knit = { albedo, normalMap };
  return _knit;
}
