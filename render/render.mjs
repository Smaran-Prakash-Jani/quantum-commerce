// Renders product shots with the GPU path tracer in headless Chromium.
//   node render.mjs keyboard:graphite:hero speaker:sand:hero ...   (or a jobs file with --jobs jobs.json)
// Options: --spp 1024 --size 1600 --out out/ --exposure 1
import { createServer } from 'vite';
import { writeFile, mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import os from 'node:os';

const require = createRequire(import.meta.url);
const PW = process.env.PLAYWRIGHT_CORE ?? path.join(os.homedir(), 'orbit-desktop/node_modules/playwright-core');
const SHELL = process.env.CHROME_SHELL ?? path.join(os.homedir(), '.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell');
const { chromium } = require(PW);

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(`--${k}`); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const spp = Number(opt('spp', 1024));
const size = opt('size', '1600');
const [w, h] = size.includes('x') ? size.split('x').map(Number) : [Number(size), Number(size)];
const outDir = opt('out', 'out');
const exposure = opt('exposure', '1');
const jobsFile = opt('jobs', null);

let jobs = args.map((a) => { const [product, variant, view = 'hero'] = a.split(':'); return { product, variant, view }; });
if (jobsFile) jobs = JSON.parse(await readFile(jobsFile, 'utf8'));

await mkdir(outDir, { recursive: true });
const server = await createServer({ configFile: path.resolve('vite.config.js'), root: process.cwd() });
await server.listen();
const base = 'http://127.0.0.1:5199/';

const browser = await chromium.launch({
  executablePath: SHELL,
  args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-gpu'],
});

let failed = 0;
for (const job of jobs) {
  const page = await browser.newPage({ viewport: { width: Math.min(w, 1600), height: Math.min(h, 1600) } });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`  [${m.type()}] ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => console.log('  [pageerror]', e.message));
  const qs = new URLSearchParams({ product: job.product, view: job.view, w: String(job.w ?? w), h: String(job.h ?? h), spp: String(job.spp ?? spp), exposure: String(job.exposure ?? exposure) });
  if (job.variant) qs.set('variant', job.variant);
  if (job.look) qs.set('look', job.look);
  for (const [k, v] of Object.entries(job.params ?? {})) qs.set(k, String(v));
  const name = job.name ?? `${job.product}-${job.variant ?? 'default'}-${job.view}`;
  const t0 = Date.now();
  await page.goto(base + '?' + qs.toString());
  let last = '';
  for (;;) {
    const st = await page.evaluate(() => window.__status);
    const line = `${st?.stage} ${st?.samples != null ? Math.round(st.samples) + 'spp' : ''}`;
    if (st?.stage === 'done' || st?.stage === 'error') {
      if (st.stage === 'error') { console.log(`✗ ${name}: ${st.message}`); failed++; }
      break;
    }
    if (line !== last && process.stdout.isTTY) { process.stdout.write(`\r  ${name}: ${line}      `); last = line; }
    if (Date.now() - t0 > 20 * 60 * 1000) { console.log(`✗ ${name}: timeout`); failed++; break; }
    await new Promise((r) => setTimeout(r, 500));
  }
  const data = await page.evaluate(() => window.__result);
  if (data) {
    await writeFile(path.join(outDir, `${name}.png`), Buffer.from(data.split(',')[1], 'base64'));
    console.log(`✓ ${name}  ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
  await page.close();
}

await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
