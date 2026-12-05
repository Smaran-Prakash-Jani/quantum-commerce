// L·04: a linear LED desk lamp; the light bar is the arm.
import * as THREE from 'three/webgpu';
import { lathe, roundedRectArc, sweep } from '../geo.js';
import { anodized, emissive, rubber } from '../materials.js';

const COLOURWAYS = {
  black: { metal: '#222224', rough: 0.5, accent: '#b9babd' },
  aluminium: { metal: '#c3c4c7', rough: 0.34, accent: '#2a2a2c' },
};

export function build({ variant = 'black' } = {}) {
  const c = COLOURWAYS[variant] ?? COLOURWAYS.black;
  const group = new THREE.Group();
  const metal = anodized(c.metal, c.rough);

  // weighted base
  const base = new THREE.Mesh(lathe([[0, 0.15], [7.6, 0.15], [7.9, 0.4], [7.9, 1.25], [7.5, 1.6], [0, 1.6]], 160), metal);
  group.add(base);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 7.3, 0.15, 96), rubber());
  foot.position.y = 0.075;
  group.add(foot);
  // touch dimmer ring on the base
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 16, 64), anodized(c.accent, 0.25));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(3.6, 1.62, 3.6);
  group.add(ring);

  // stem
  const stemH = 31;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, stemH, 48), metal);
  stem.position.set(0, 1.6 + stemH / 2, 0);
  group.add(stem);
  // hinge
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.3, 48), anodized(c.accent, 0.3));
  hinge.rotation.x = Math.PI / 2;
  hinge.position.set(0, 1.6 + stemH + 0.6, 0);
  group.add(hinge);

  // light bar: a rounded slab reaching out over the desk, tipped down slightly
  const arm = new THREE.Group();
  const len = 40;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 1.3, 2.2), metal);
  const rounded = sweep(roundedRectArc(1.3, 2.2, 0.55), new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(len, 0, 0)), 4);
  bar.geometry = rounded;
  arm.add(bar);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(len - 6, 0.08, 1.2), emissive('#fff3e2', 9));
  diffuser.position.set(len / 2 + 1.5, -0.66, 0);
  arm.add(diffuser);
  arm.position.set(0.4, 1.6 + stemH + 0.6, 0);
  arm.rotation.z = THREE.MathUtils.degToRad(-5);
  arm.rotation.y = THREE.MathUtils.degToRad(180 + 28); // reach to the left and forward
  group.add(arm);

  return {
    object: group,
    focus: new THREE.Vector3(-14, 16, 8),
    lightScale: 1,
    views: {
      hero: { position: [-54, 36, 82], target: [-14, 16.5, 6], fov: 30, fStop: 8 },
      detail: { position: [-30, 16, 34], target: [0, 5, 0], fov: 30, fStop: 4 },
    },
  };
}
