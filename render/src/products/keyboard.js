// K·75: a 75% aluminium mechanical keyboard with blank PBT keycaps and a volume knob.
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry, roundedRectArc, extrudeUp, lathe, merge, baked } from '../geo.js';
import { anodized, plastic, rubber } from '../materials.js';

const U = 1.905; // one key unit, cm

// [width in units, kind] per row; 'gap' entries are empty space
const ROWS = [
  [[1, 'accent'], [0.5, 'gap'], [1], [1], [1], [1], [0.25, 'gap'], [1, 'mod'], [1, 'mod'], [1, 'mod'], [1, 'mod'], [0.25, 'gap'], [1], [1], [1], [1], [0.5, 'gap'], [1, 'knob']],
  [[1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [2, 'mod'], [1, 'mod']],
  [[1.5, 'mod'], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1.5, 'mod'], [1, 'mod']],
  [[1.75, 'mod'], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [2.25, 'accent'], [1, 'mod']],
  [[2.25, 'mod'], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1], [1.75, 'mod'], [1, 'mod'], [1, 'mod']],
  [[1.25, 'mod'], [1.25, 'mod'], [1.25, 'mod'], [6.25], [1, 'mod'], [1, 'mod'], [1, 'mod'], [1, 'mod'], [1, 'mod'], [1, 'mod']],
];

function keycap(units) {
  const w = units * U - 0.1;
  const d = 1.8;
  const h = 0.86;
  const g = new RoundedBoxGeometry(w, h, d, 3, 0.11);
  const pos = g.attributes.position;
  const taper = 0.27;
  const topW = w / 2 - taper, topD = d / 2 - taper;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = (y + h / 2) / h; // 0 bottom .. 1 top
    x *= 1 - (taper / (w / 2)) * t;
    z *= 1 - (taper / (d / 2)) * t;
    // shallow cylindrical dish across the top surface
    const top = Math.pow(t, 10);
    const xn = Math.max(-1, Math.min(1, x / Math.min(topW, 0.75)));
    y -= 0.055 * top * (1 - xn * xn);
    // cherry-style back tilt: the top leans slightly toward the typist
    y += 0.04 * top * (z / topD);
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  g.translate(0, h / 2, 0);
  return g;
}

const COLOURWAYS = {
  graphite: { caseColor: '#5b5d62', caseRough: 0.4, key: '#2b2b2e', mod: '#3c3c40', accent: '#e4572e', knob: '#c9c9cc' },
  silver: { caseColor: '#c6c7ca', caseRough: 0.33, key: '#ebe9e4', mod: '#c3c2bf', accent: '#2c2c2f', knob: '#3b3c40' },
};

export function build({ variant = 'graphite' } = {}) {
  const c = COLOURWAYS[variant] ?? COLOURWAYS.graphite;
  const group = new THREE.Group();

  const keysW = 16 * U;
  const keysD = 6.25 * U;
  const border = 1.15;
  const W = keysW + border * 2;
  const D = keysD + border * 2;
  const H = 2.5;

  // case: a bevelled frame around a recessed plate
  const outer = roundedRectArc(W, D, 0.75);
  const hole = roundedRectArc(keysW + 0.35, keysD + 0.35, 0.3);
  outer.holes.push(hole);
  const caseMat = anodized(c.caseColor, c.caseRough);
  group.add(new THREE.Mesh(extrudeUp(outer, H, 0.16, { segments: 6, curveSegments: 32 }), caseMat));
  // bottom fill under the plate so the frame reads as one solid body
  group.add(new THREE.Mesh(extrudeUp(roundedRectArc(keysW + 0.6, keysD + 0.6, 0.35), 1.6, 0.05), caseMat));
  // plate
  const plate = new THREE.Mesh(new THREE.BoxGeometry(keysW + 0.3, 0.15, keysD + 0.3), anodized('#1d1d1f', 0.5));
  plate.position.y = 1.65;
  group.add(plate);

  // keycaps, merged per colour
  const buckets = { key: [], mod: [], accent: [] };
  let knob = null;
  const capBase = 2.05;
  ROWS.forEach((row, ri) => {
    const z = -keysD / 2 + (ri === 0 ? 0.5 : ri + 0.75) * U;
    let x = -keysW / 2;
    for (const [units, kind] of row) {
      if (kind === 'gap') { x += units * U; continue; }
      const cx = x + (units * U) / 2;
      if (kind === 'knob') {
        knob = new THREE.Vector3(cx, capBase, z);
      } else {
        buckets[kind ?? 'key'].push(baked(keycap(units), { position: [cx, capBase, z] }));
      }
      x += units * U;
    }
  });
  group.add(new THREE.Mesh(merge(buckets.key), plastic(c.key, 0.66)));
  group.add(new THREE.Mesh(merge(buckets.mod), plastic(c.mod, 0.66)));
  group.add(new THREE.Mesh(merge(buckets.accent), plastic(c.accent, 0.6)));

  // volume knob
  if (knob) {
    const r = 0.86;
    const k = new THREE.Mesh(
      lathe([[0, 0], [r - 0.06, 0], [r, 0.06], [r, 1.02], [r - 0.08, 1.1], [0, 1.1]], 96),
      anodized(c.knob, 0.25),
    );
    k.position.copy(knob);
    k.position.y = 2.2;
    group.add(k);
  }

  // rubber feet
  for (const fx of [-W / 2 + 2.5, W / 2 - 2.5]) {
    for (const fz of [-D / 2 + 1.6, D / 2 - 1.6]) {
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.25, 32), rubber());
      f.position.set(fx, -0.12, fz);
      group.add(f);
    }
  }

  // typing angle: back edge raised
  const tilt = THREE.MathUtils.degToRad(4.5);
  group.rotation.x = tilt;
  group.position.y = Math.sin(tilt) * (D / 2) + 0.25;

  return {
    object: group,
    focus: new THREE.Vector3(0, 2.5, 0),
    lightScale: 0.6,
    views: {
      hero: { position: [-44, 35, 57], target: [-0.5, 1.4, 0.5], fov: 30, fStop: 5.6 },
      top: { position: [0, 66, 30], target: [0, 1.5, 0.3], fov: 30 },
      detail: { position: [18, 9, 18], target: [10, 2.6, -2], fov: 26, fStop: 2.8 },
    },
  };
}
