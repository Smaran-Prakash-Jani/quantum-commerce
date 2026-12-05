// P·20: a 20,000 mAh power bank with charge LEDs and two USB-C ports.
import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from '../geo.js';
import { plastic, anodized, emissive } from '../materials.js';

const COLOURWAYS = {
  graphite: { body: '#2c2c2f', band: '#5b5d62', led: '#ffffff' },
  sand: { body: '#cdbfa7', band: '#c4ae89', led: '#ffffff' },
};

export function build({ variant = 'graphite' } = {}) {
  const c = COLOURWAYS[variant] ?? COLOURWAYS.graphite;
  const group = new THREE.Group();
  const WID = 7.2, TH = 2.6, LEN = 14.4;
  const body = new THREE.Mesh(new RoundedBoxGeometry(WID, TH, LEN, 8, 1.05), plastic(c.body, 0.6, 0.12));
  body.position.y = TH / 2;
  group.add(body);
  // aluminium end cap with the ports
  const cap = new THREE.Mesh(new RoundedBoxGeometry(WID + 0.04, TH + 0.04, 1.6, 8, 1.05), anodized(c.band, 0.32));
  cap.position.set(0, TH / 2, LEN / 2 - 0.75);
  group.add(cap);
  const port = plastic('#0b0b0c', 0.45);
  for (const x of [-1.5, 0.2]) {
    const p = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.36, 0.1, 3, 0.17), port);
    p.position.set(x, TH / 2, LEN / 2 + 0.03);
    group.add(p);
  }
  const a = new THREE.Mesh(new RoundedBoxGeometry(1.35, 0.55, 0.1, 3, 0.05), port);
  a.position.set(2.1, TH / 2, LEN / 2 + 0.03);
  group.add(a);
  // four charge LEDs on top, three lit
  for (let i = 0; i < 4; i++) {
    const led = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 24), i < 3 ? emissive(c.led, 6) : plastic('#3a3a3c', 0.4));
    led.position.set(-0.75 + i * 0.5, TH + 0.005, LEN / 2 - 2.6);
    group.add(led);
  }
  group.rotation.y = THREE.MathUtils.degToRad(28);

  return {
    object: group,
    focus: new THREE.Vector3(0, 1.3, 0),
    lightScale: 0.35,
    views: {
      hero: { position: [-17, 15, 24], target: [0, 1.2, 0], fov: 30, fStop: 4 },
      end: { position: [8, 6, 22], target: [1.8, 1.3, 4], fov: 30, fStop: 2.8 },
    },
  };
}
