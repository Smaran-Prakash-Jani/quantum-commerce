// S·02: a fabric-wrapped column speaker with an aluminium top and a light ring.
import * as THREE from 'three/webgpu';
import { lathe, arcPoints } from '../geo.js';
import { anodized, fabric, rubber, emissive, plastic } from '../materials.js';

const COLOURWAYS = {
  charcoal: { fabric: '#1e1e20', sheen: '#3c3c41', cap: '#2e2e31', ring: '#cfd6ff' },
  sand: { fabric: '#b3a690', sheen: '#efe6d6', cap: '#c8b79e', ring: '#fff1d6' },
};

export function build({ variant = 'charcoal' } = {}) {
  const c = COLOURWAYS[variant] ?? COLOURWAYS.charcoal;
  const group = new THREE.Group();
  const R = 5.2, H = 16;

  // fabric body with a soft rounded base
  const profile = [
    [0, 0.45],
    [R - 1.1, 0.45],
    ...arcPoints(R - 1.1, 1.55, 1.1, -Math.PI / 2, 0, 10),
    [R, H - 0.6],
    [R - 0.05, H - 0.42],
    [0, H - 0.42],
  ];
  const body = new THREE.Mesh(lathe(profile, 160), fabric(c.fabric, { repeat: [10, 6], sheen: c.sheen }));
  group.add(body);

  // aluminium crown
  const crown = new THREE.Mesh(
    lathe([[0, H - 0.5], [R - 0.12, H - 0.5], [R - 0.05, H - 0.42], [R - 0.05, H - 0.12], [R - 0.2, H], [0, H]], 160),
    anodized(c.cap, 0.34),
  );
  group.add(crown);

  // light ring sunk into the crown
  const groove = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.1, 16, 160), plastic('#0d0d0e', 0.4));
  groove.rotation.x = Math.PI / 2;
  groove.position.y = H - 0.075;
  group.add(groove);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.045, 12, 160), emissive(c.ring, 6));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = H + 0.03;
  group.add(ring);

  // three touch buttons
  [-0.9, 0, 0.9].forEach((x, i) => {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(i === 1 ? 0.32 : 0.24, i === 1 ? 0.32 : 0.24, 0.05, 48), anodized(c.cap, 0.18));
    b.position.set(x, H + 0.02, 1.6);
    group.add(b);
  });

  // rubber foot
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(R - 1.3, R - 1.3, 0.45, 96), rubber());
  foot.position.y = 0.225;
  group.add(foot);

  return {
    object: group,
    focus: new THREE.Vector3(0, 8, 0),
    lightScale: 0.55,
    views: {
      hero: { position: [-26, 30, 42], target: [0, 7.4, 0], fov: 28, fStop: 5.6 },
      top: { position: [12, 44, 30], target: [0, 10.5, 0], fov: 28, fStop: 5.6 },
    },
  };
}
