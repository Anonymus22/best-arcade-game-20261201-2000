// Take the entry's screenshots: serve game/ locally, open each ?shot= scene
// in headless Chrome, and save it as a JPEG into screenshots/.
//   node scripts/shots.mjs            (uses shots.json, serves on port 8123)
//   node scripts/shots.mjs --port 9000
// The staged scenes are deterministic, so re-running gives the same frames.
import { execFile } from 'node:child_process';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const puppeteer = require('/home/hatch/workspace/makefun/render-tools/node_modules/puppeteer-core');

const here = fileURLToPath(new URL('..', import.meta.url));
const gameRoot = join(here, 'game');
const shotsDir = join(here, 'screenshots');
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));

const args = process.argv.slice(2);
const portIndex = args.indexOf('--port');
const port = portIndex === -1 ? 8123 : Number(args[portIndex + 1]);

const CHROME = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  let pathname = url.pathname;
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(join(gameRoot, normalize(decodeURIComponent(pathname))));
  if (file !== gameRoot && !file.startsWith(gameRoot + sep)) {
    response.writeHead(403).end('forbidden');
    return;
  }
  let data;
  try {
    data = readFileSync(file);
  } catch {
    response.writeHead(404).end('not found');
    return;
  }
  response.writeHead(200, {
    'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream',
    'content-length': data.length,
    'cache-control': 'no-store',
  });
  response.end(data);
});

await new Promise((resolveListen) => server.listen(port, '127.0.0.1', resolveListen));
console.log(`serving game/ on http://localhost:${port}`);

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--window-size=1280,720'],
});

try {
  for (const shot of shots) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.goto(`http://localhost:${port}/index.html${shot.query}`, { waitUntil: 'networkidle0', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 700));
    const path = join(shotsDir, shot.name);
    await page.screenshot({ path, type: 'jpeg', quality: 80 });
    const size = statSync(path).size;
    console.log(`${shot.name}: ${size.toLocaleString('en-US')} bytes${size > 262144 ? '  OVER 256 KiB!' : ''}${errors.length > 0 ? `  console errors: ${errors.join(' | ')}` : ''}`);
    if (errors.length > 0) process.exitCode = 1;
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
void execFile;
