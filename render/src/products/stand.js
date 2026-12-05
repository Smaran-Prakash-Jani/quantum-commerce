// R·12: an aluminium laptop riser: two wedge legs, a tilted deck with silicone strips and a lip.
import * as THREE from 'three/webgpu';
import { extrudeX, RoundedBoxGeometry } from '../geo.js';
import { anodized, rubber } from '../materials.js';

const COLOURWAYS = {
  silver: { metal: '#c7c8cb', rough: 0.32 },
  graphite: { metal: '#56585d', rough: 0.4 },
};

export function build({ variant = 'silver' } = {}) {
  const c = COLOURWAYS[variant] ?? COLOURWAYS.silver;
  const group = new THREE.Group();
  const metal = anodized(c.metal, c.rough);
  const angle = THREE.MathUtils.degToRad(16);
  const D = 24; // deck depth
  const back = Math.sin(angle) * D + 5; // deck height at the back
  const front = 5;

  // wedge leg profile in (z, y): front at +z
  const leg = new THREE.Shape();
  const r = 0.9;
  leg.moveTo(D / 2 - 2.5, 0.2);
  leg.lineTo(D / 2 - 1.5, 0.2);
  leg.quadraticCurveTo(D / 2, 0.2, D / 2 - 0.4, front - 0.6);
  leg.lineTo(-D / 2 + 0.6, back - 0.4);
  leg.quadraticCurveTo(-D / 2 - 0.6, back - 0.1, -D / 2 - 0.4, back - 2);
  leg.lineTo(-D / 2 + 1.2, 0.2 + r);
  leg.quadraticCurveTo(-D / 2 + 1.6, 0.2, -D / 2 + 3, 0.2);
  leg.lineTo(D / 2 - 2.5, 0.2);
  const hole = new THREE.Shape();
  hole.moveTo(D / 2 - 6, 1.6);
  hole.lineTo(-D / 2 + 4.2, 1.6);
  hole.lineTo(-D / 2 + 3.6, back - 5.2);
  hole.lineTo(D / 2 - 6, front - 1.4 + 0.35);
  hole.closePath();
  leg.holes.push(hole);
  for (const x of [-11.5, 10.5]) {
    const m = new THREE.Mesh(extrudeX(leg, 1.0, 0.25, { segments: 4, curveSegments: 24 }), metal);
    m.position.x = x;
    group.add(m);
  }

  // deck
  const deck = new THREE.Mesh(new RoundedBoxGeometry(27, 0.7, D + 1, 4, 0.3), metal);
  deck.rotation.x = angle;
  deck.position.set(0, (front + back) / 2 + 0.3, 0);
  group.add(deck);
  // silicone strips
  for (const x of [-8, 8]) {
    const strip = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.25, D - 4, 3, 0.1), rubber('#1b1b1c'));
    strip.rotation.x = angle;
    strip.position.set(x, (front + back) / 2 + 0.72, 0);
    group.add(strip);
  }
  // front lip
  const lip = new THREE.Mesh(new RoundedBoxGeometry(27, 1.9, 0.7, 4, 0.3), metal);
  lip.position.set(0, front + 0.9, D / 2 + 0.6);
  lip.rotation.x = angle * 0.4;
  group.add(lip);

  return {
    object: group,
    focus: new THREE.Vector3(0, 6, 0),
    lightScale: 0.7,
    views: {
      hero: { position: [-44, 30, 52], target: [0, 5, 0], fov: 30, fStop: 8 },
      side: { position: [-20, 20, 76], target: [0, 5.5, 0], fov: 28, fStop: 8, spin: 90 },
    },
  };
}
