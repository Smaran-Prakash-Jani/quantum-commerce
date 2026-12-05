// The homepage shot: a desk arranged with most of the range.
import * as THREE from 'three/webgpu';
import * as keyboard from './keyboard.js';
import * as mouse from './mouse.js';
import * as speaker from './speaker.js';
import * as headphones from './headphones.js';
import * as powerbank from './powerbank.js';
import * as lamp from './lamp.js';
import * as hub from './hub.js';

function place(mod, variant, [x, z], deg = 0) {
  const { object } = mod.build({ variant });
  const holder = new THREE.Group();
  holder.add(object);
  holder.position.set(x, 0, z);
  holder.rotation.y = THREE.MathUtils.degToRad(deg);
  return holder;
}

export function build({ view } = {}) {
  // the portrait card shot keeps to the right-hand group; speaker and headphones would only peek in at the edge
  const compact = view === 'card';
  const group = new THREE.Group();
  group.add(place(keyboard, 'graphite', [0, 6]));
  const m = mouse.build({ variant: 'graphite' }).object;
  m.rotation.y = THREE.MathUtils.degToRad(-6);
  m.position.set(25, 0, 8);
  group.add(m);
  if (!compact) {
    group.add(place(speaker, 'charcoal', [-27, -9]));
    group.add(place(headphones, 'sand', [-47, 5], 32));
  }
  const pb = powerbank.build({ variant: 'sand' }).object;
  pb.rotation.y = THREE.MathUtils.degToRad(-16);
  pb.position.set(39, 0, -7);
  group.add(pb);
  group.add(place(hub, 'graphite', [5, -11], 4));
  group.add(place(lamp, 'black', [27, -27], -14));

  return {
    object: group,
    focus: new THREE.Vector3(-4, 6, -6),
    lightScale: 1.2,
    views: {
      hero: { position: [-10, 41, 100], target: [-10, 11, -6], fov: 30, fStop: 8 },
      wide: { position: [-6, 50, 112], target: [-5, 6, -8], fov: 30, fStop: 8 },
      // portrait 4:5 for the portfolio card: keyboard, hub, lamp, mouse and power bank
      card: { position: [-15.6, 86.2, 123.2], target: [13.5, 14, -10], fov: 30, fStop: 8 },
    },
  };
}
