// Renders one product shot. Driven by URL params, e.g.
//   /?product=keyboard&variant=graphite&view=hero&w=1600&h=1600&spp=1024
// Sets window.__status while working and window.__result (a PNG data URL) when done.
import * as THREE from 'three/webgpu';
import { WebGPUPathTracer } from 'three-gpu-pathtracer/webgpu';
import { PhysicalCamera } from 'three-gpu-pathtracer';
import { buildStudio } from './studio.js';

const products = import.meta.glob('./products/*.js');

const q = new URLSearchParams(location.search);
const name = q.get('product') ?? 'keyboard';
const variant = q.get('variant') ?? undefined;
const viewName = q.get('view') ?? 'hero';
const W = Number(q.get('w') ?? 1200);
const H = Number(q.get('h') ?? 1200);
const spp = Number(q.get('spp') ?? 256);
const exposure = Number(q.get('exposure') ?? 1);

window.__status = { stage: 'init' };

async function main() {
  const mod = await products[`./products/${name}.js`]();
  const product = mod.build({ variant, view: viewName });
  const view = product.views[viewName] ?? product.views.hero;
  if (view.spin) product.object.rotation.y += THREE.MathUtils.degToRad(view.spin);

  const renderer = new THREE.WebGPURenderer({ antialias: false, trackTimestamp: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = exposure * (product.exposure ?? 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  document.body.appendChild(renderer.domElement);
  await renderer.init();

  const scene = new THREE.Scene();
  const look = q.get('look') ?? 'dark';
  const studio = buildStudio({ focus: product.focus, scale: product.lightScale ?? 1, look, ...(product.studio ?? {}) });
  scene.add(studio.group);
  scene.add(product.object);
  scene.environment = studio.environment;
  scene.background = studio.environment;
  scene.environmentIntensity = product.envIntensity ?? 1;

  const camera = new PhysicalCamera(view.fov ?? 30, W / H, 1, 2000);
  camera.position.set(...view.position);
  const target = new THREE.Vector3(...view.target);
  camera.lookAt(target);
  camera.focusDistance = camera.position.distanceTo(target);
  camera.fStop = view.fStop ?? 8;
  camera.apertureBlades = 7;
  camera.updateMatrixWorld();

  const pt = new WebGPUPathTracer(renderer);
  pt.maxSamples = spp;
  pt.minSamples = 1;
  pt.renderDelay = 0;
  pt.fadeDuration = 0;
  pt.dynamicLowRes = false;
  pt.filterGlossyFactor = 0.5;
  pt.maxBounces = 10;
  pt.adaptiveFrameBudget = false;
  pt.frameBudget = Number(q.get('budget') ?? 3000000);
  pt.addEventListener('progress', (e) => {
    window.__status = { stage: e.stage, progress: e.progress, samples: e.samples?.avg ?? e.samples };
  });
  await pt.setScene(scene, camera);

  let done = false;
  pt.addEventListener('complete', () => { done = true; });
  const t0 = performance.now();
  const queue = renderer.backend.device.queue;
  let n = 0;
  while (!done) {
    pt.renderSample();
    await queue.onSubmittedWorkDone();
    if (++n % 8 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  // draw the finished image and read it back in the same task
  pt.renderTo(null);
  await renderer.backend.device.queue.onSubmittedWorkDone();
  pt.renderTo(null);
  window.__result = renderer.domElement.toDataURL('image/png');
  window.__status = { stage: 'done', ms: Math.round(performance.now() - t0) };
}

main().catch((e) => {
  console.error(e);
  window.__status = { stage: 'error', message: String(e?.stack ?? e) };
});
