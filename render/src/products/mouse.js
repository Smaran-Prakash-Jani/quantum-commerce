// M·03: a seamless soft-touch wireless mouse with a steel scroll wheel.
import * as THREE from 'three/webgpu';
import { extrudeUp } from '../geo.js';
import { plastic, polished, rubber } from '../materials.js';

const COLOURWAYS = {
  graphite: { body: '#2a2a2c', base: '#161617', wheel: '#c4c5c8' },
  white: { body: '#e8e6e1', base: '#bdbbb6', wheel: '#d0d1d4' },
};

const L = 11.8, W = 6.2, HT = 3.5, BASE = 0.32;

// half-width of the footprint at a position along the length (zn = -1 front .. 1 back)
const halfWidth = (zn) => (W / 2) * (0.84 + 0.16 * Math.sin(((zn + 1) / 2) * Math.PI * 0.9)) * Math.sqrt(Math.max(0, 1 - zn * zn * 0.98));

function bodyGeometry() {
  const g = new THREE.SphereGeometry(1, 160, 120);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const zn = z; // -1 front, 1 back
    // a hump that peaks a little behind the middle, where the palm rests
    const hump = HT * (1 - 0.5 * (zn - 0.3) ** 2) * (y >= 0 ? 1 : 0.18);
    const sx = (W / 2) * (0.84 + 0.16 * Math.sin(((zn + 1) / 2) * Math.PI * 0.9));
    let ny = BASE + y * hump;
    // gently flared sides near the base
    const flare = 1 + 0.06 * Math.max(0, 1 - Math.abs(y) * 3);
    ny = Math.max(ny, BASE);
    p.setXYZ(i, x * sx * flare, ny, z * (L / 2));
  }
  g.computeVertexNormals();
  return g;
}

export function build({ variant = 'graphite' } = {}) {
  const c = COLOURWAYS[variant] ?? COLOURWAYS.graphite;
  const group = new THREE.Group();
  group.add(new THREE.Mesh(bodyGeometry(), plastic(c.body, 0.58, 0.12)));

  // base plate: the footprint outline, slightly inset
  const shape = new THREE.Shape();
  const N = 120;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const zn = Math.cos(a);
    const hw = (W / 2) * (0.84 + 0.16 * Math.sin(((zn + 1) / 2) * Math.PI * 0.9)) * 1.0;
    const px = Math.sin(a) * hw * 0.97, pz = zn * (L / 2) * 0.97;
    if (i === 0) shape.moveTo(px, -pz); else shape.lineTo(px, -pz);
  }
  const base = new THREE.Mesh(extrudeUp(shape, BASE + 0.05, 0.05), rubber(c.base));
  group.add(base);

  // scroll wheel in a slot near the front of the hump
  const wz = -L / 2 + 3.3;
  const surfaceY = BASE + HT * (1 - 0.5 * (-(0.57) - 0.3) ** 2) * Math.sqrt(1 - 0.57 * 0.57);
  const slot = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.3, 8, 24), plastic('#0c0c0d', 0.5));
  slot.rotation.x = Math.PI / 2;
  slot.scale.set(1, 1, 0.5);
  slot.position.set(0, surfaceY - 0.1, wz);
  group.add(slot);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.5, 64), polished(c.wheel, 0.28));
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, surfaceY - 0.42, wz);
  group.add(wheel);

  group.rotation.y = THREE.MathUtils.degToRad(Number(new URLSearchParams(location.search).get('rot') ?? 62));

  return {
    object: group,
    focus: new THREE.Vector3(0, 2, 0),
    lightScale: 0.4,
    views: {
      hero: { position: [-18, 15, 22], target: [0, 1.6, 0], fov: 30, fStop: 4 },
      top: { position: [-18, 15, 22], target: [0, 1.6, 0], fov: 30, fStop: 4, spin: 38 },
    },
  };
}
