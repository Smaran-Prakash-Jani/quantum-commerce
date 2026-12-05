// Q·01: over-ear headphones with metal fork yokes, a leather band pad and memory-foam cushions.
import * as THREE from 'three/webgpu';
import { roundedRectArc, extrudeX, sweep, roundedRect } from '../geo.js';
import { anodized, plastic, polished, leather, fabric } from '../materials.js';

const COLOURWAYS = {
  graphite: { shell: '#2b2b2e', plate: '#5d5f64', band: '#2b2b2e', cushion: '#1e1e20', fork: '#bfc0c3' },
  silver: { shell: '#d9d8d4', plate: '#c7c8cb', band: '#d4d3cf', cushion: '#b9b7b1', fork: '#d6d7da' },
  sand: { shell: '#cfc1aa', plate: '#c8b28d', band: '#cbbca4', cushion: '#b4a387', fork: '#cdb995' },
};

function cup(c, side) {
  // built for the left cup (outer face toward -x), mirrored for the right
  const g = new THREE.Group();
  const CW = 7.0, CH = 8.6;
  const shell = new THREE.Mesh(extrudeX(roundedRectArc(CW, CH, 3.4), 2.5, 0.75, { segments: 8, curveSegments: 48 }).translate(0, 4.3, 0), plastic(c.shell, 0.55, 0.15));
  shell.position.x = -10.5;
  g.add(shell);
  const plate = new THREE.Mesh(extrudeX(roundedRectArc(5.4, 7.0, 2.6), 0.35, 0.12, { segments: 4, curveSegments: 48 }).translate(0, 4.3, 0), anodized(c.plate, 0.3));
  plate.position.x = -10.75;
  g.add(plate);
  const ringShape = roundedRectArc(7.3, 8.9, 3.55);
  ringShape.holes.push(roundedRectArc(3.4, 5.2, 1.7));
  const cushion = new THREE.Mesh(extrudeX(ringShape, 2.1, 0.85, { segments: 8, curveSegments: 48 }).translate(0, 4.3, 0), leather(c.cushion));
  cushion.position.x = -8.15;
  g.add(cushion);
  const mesh = new THREE.Mesh(extrudeX(roundedRectArc(4.2, 6.0, 2.0), 0.1, 0).translate(0, 4.3, 0), fabric('#18181a', { repeat: [3, 3], sheen: '#333' }));
  mesh.position.x = -8.0;
  g.add(mesh);

  // fork yoke hugging the top half of the cup
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const a = Math.PI * (i / 40);
    pts.push(new THREE.Vector3(-9.25, 4.3 + Math.sin(a) * (CH / 2 + 0.55), Math.cos(a) * (CW / 2 + 0.45)));
  }
  const fork = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.2, 24, false), polished(c.fork, 0.18));
  g.add(fork);
  for (const z of [-(CW / 2 + 0.45), CW / 2 + 0.45]) {
    const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.5, 32), polished(c.fork, 0.18));
    pivot.rotation.x = Math.PI / 2;
    pivot.position.set(-9.25, 4.3, z * 0.97);
    g.add(pivot);
  }
  // slider bar rising from the fork into the band
  const slider = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.6, 1.1), polished(c.fork, 0.15));
  slider.position.set(-9.25, CH + 0.55 + 4.3 - 4.3 + 1.2, 0);
  g.add(slider);

  if (side === 'right') g.scale.x = -1;
  return g;
}

export function build({ variant = 'graphite' } = {}) {
  const c = COLOURWAYS[variant] ?? COLOURWAYS.graphite;
  const group = new THREE.Group();
  group.add(cup(c, 'left'), cup(c, 'right'));

  // headband arch
  const arch = [
    [-9.25, 10.6], [-9.35, 13.2], [-8.6, 16.4], [-6.3, 18.9], [-3.1, 20.2], [0, 20.55],
    [3.1, 20.2], [6.3, 18.9], [8.6, 16.4], [9.35, 13.2], [9.25, 10.6],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const curve = new THREE.CatmullRomCurve3(arch, false, 'centripetal');
  const band = new THREE.Mesh(sweep(roundedRect(0.75, 3.1, 0.34), curve, 240), plastic(c.band, 0.5, 0.2));
  group.add(band);
  // cushioned pad under the top of the band: the arch's crown pulled toward its centre
  const centre = new THREE.Vector3(0, 11.3, 0);
  const padPts = curve.getSpacedPoints(200).slice(52, 149).map((p) => p.clone().sub(centre).multiplyScalar(0.93).add(centre));
  const pad = new THREE.Mesh(sweep(roundedRect(0.8, 2.6, 0.38), new THREE.CatmullRomCurve3(padPts, false, 'centripetal'), 160), leather(c.cushion));
  group.add(pad);

  group.position.y = 0.15;

  return {
    object: group,
    focus: new THREE.Vector3(0, 10, 0),
    lightScale: 0.6,
    views: {
      hero: { position: [-32, 25, 44], target: [0, 9.6, 0], fov: 30, fStop: 5.6 },
      side: { position: [-32, 25, 44], target: [0, 9.6, 0], fov: 30, fStop: 5.6, spin: -55 },
    },
  };
}
