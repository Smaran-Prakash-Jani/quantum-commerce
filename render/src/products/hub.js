// H·08: an eight-port aluminium USB-C hub with a braided cable.
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry, roundedRectArc, extrudeUp } from '../geo.js';
import { anodized, plastic, fabric, emissive, polished } from '../materials.js';

const COLOURWAYS = {
  graphite: { metal: '#5a5c61', rough: 0.4, cable: '#232325' },
  silver: { metal: '#c6c7ca', rough: 0.32, cable: '#d9d7d2' },
};

export function build({ variant = 'graphite' } = {}) {
  const c = COLOURWAYS[variant] ?? COLOURWAYS.graphite;
  const group = new THREE.Group();
  const LEN = 12.4, HGT = 1.55, DEP = 4.4;
  const body = new THREE.Mesh(new RoundedBoxGeometry(LEN, HGT, DEP, 6, 0.6), anodized(c.metal, c.rough));
  body.position.y = HGT / 2 + 0.05;
  group.add(body);

  // ports on the front face (+z)
  const port = plastic('#0b0b0c', 0.45);
  const fz = DEP / 2 + 0.005;
  const y = HGT / 2 + 0.05;
  const add = (w, h, r, x) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.1, 3, r), port);
    m.position.set(x, y, fz - 0.04);
    group.add(m);
  };
  add(1.0, 0.36, 0.17, -4.9); // usb-c
  add(1.0, 0.36, 0.17, -3.6);
  add(1.35, 0.55, 0.05, -2.0); // usb-a
  add(1.35, 0.55, 0.05, -0.4);
  add(1.55, 0.58, 0.08, 1.4); // hdmi
  add(2.5, 0.22, 0.05, 3.6); // sd
  add(1.25, 0.16, 0.04, 5.3); // micro sd
  const led = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 16), emissive('#ffffff', 10));
  led.rotation.x = Math.PI / 2;
  led.position.set(-5.75, y + 0.38, fz);
  group.add(led);

  // braided cable leaving the back and curling across the desk
  const pts = [[2, 0.62, -DEP / 2 - 0.2], [2.4, 0.55, -DEP / 2 - 2.2], [4.5, 0.5, -7], [9, 0.5, -8.5], [14, 0.5, -6], [16.5, 0.5, -1]].map((p) => new THREE.Vector3(...p));
  const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.24, 24), fabric(c.cable, { repeat: [80, 1], sheen: '#777', normal: 0.6 }));
  group.add(cable);
  const strain = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 1.1, 32), anodized(c.metal, c.rough));
  strain.rotation.x = Math.PI / 2;
  strain.position.set(2, 0.62, -DEP / 2 - 0.45);
  group.add(strain);
  const plug = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.6, 2.2, 4, 0.28), anodized(c.metal, c.rough));
  plug.position.set(16.6, 0.36, 0.2);
  group.add(plug);
  const tip = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.26, 0.8, 3, 0.12), polished('#cfd0d3', 0.2));
  tip.position.set(16.6, 0.36, 1.6);
  group.add(tip);

  return {
    object: group,
    focus: new THREE.Vector3(2, 0.8, 0),
    lightScale: 0.35,
    views: {
      hero: { position: [-15, 13, 22], target: [1.5, 0.7, -0.5], fov: 30, fStop: 4 },
      front: { position: [-4, 7, 26], target: [0, 0.9, 0], fov: 30, fStop: 4 },
    },
  };
}
