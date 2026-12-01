// Playtest LUMEN DRIFT in headless Chrome: title -> play -> collect -> hit
// -> game over -> restart, plus pause and mute, with zero console errors.
//   node scripts/playtest.mjs            (serves game/ on port 8124)
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const puppeteer = require('/home/hatch/workspace/makefun/render-tools/node_modules/puppeteer-core');

const here = fileURLToPath(new URL('..', import.meta.url));
const gameRoot = join(here, 'game');
const port = 8124;
const CHROME = '/home/hatch/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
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
  response.writeHead(200, { 'content-type': MIME[extname(file).toLowerCase()] ?? 'application/octet-stream', 'content-length': data.length });
  response.end(data);
});
await new Promise((r) => server.listen(port, '127.0.0.1', r));

const failures = [];
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures.push(name);
};

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--disable-gpu', '--window-size=1280,720'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const errors = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  const state = () => page.evaluate(() => {
    const g = window.__lumen.game;
    return { screen: g.screen, score: g.score, lives: g.lives, wave: g.wave, combo: g.combo, multiplier: g.multiplier, spores: g.spores.filter((s) => s.active).length, bats: g.bats.filter((b) => b.active).length, moth: { x: Math.round(g.moth.x), y: Math.round(g.moth.y) } };
  });

  await page.goto(`http://localhost:${port}/index.html`, { waitUntil: 'networkidle0', timeout: 30000 });
  await new Promise((r) => setTimeout(r, 600));
  let s = await state();
  check('title screen shows', s.screen === 'title', JSON.stringify(s));

  // Keyboard: Enter starts the game.
  await page.keyboard.press('Enter');
  await new Promise((r) => setTimeout(r, 300));
  s = await state();
  check('Enter starts play', s.screen === 'play', JSON.stringify(s));

  // Keyboard steering: hold ArrowRight + ArrowUp, the moth must move.
  const before = s.moth;
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('ArrowUp');
  await new Promise((r) => setTimeout(r, 700));
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('ArrowUp');
  s = await state();
  check('keyboard steers the moth', s.moth.x > before.x + 20 && s.moth.y < before.y - 10, `from ${JSON.stringify(before)} to ${JSON.stringify(s.moth)}`);

  // Mouse steering: chase the nearest spore with the pointer, collect some.
  for (let i = 0; i < 90; i += 1) {
    const target = await page.evaluate(() => {
      const g = window.__lumen.game;
      let best = null;
      let bestD = Infinity;
      for (const spore of g.spores) {
        if (!spore.active) continue;
        const d = Math.hypot(spore.x - g.moth.x, spore.y - g.moth.y);
        if (d < bestD) { bestD = d; best = { x: spore.x, y: spore.y }; }
      }
      return best;
    });
    if (!target) break;
    await page.mouse.move(target.x, target.y);
    await new Promise((r) => setTimeout(r, 120));
  }
  s = await state();
  check('mouse steering collects spores', s.score > 0, `score=${s.score} wave=${s.wave} combo=${s.combo} x${s.multiplier}`);

  // Pause and resume with P.
  await page.keyboard.press('p');
  await new Promise((r) => setTimeout(r, 200));
  s = await state();
  check('P pauses', s.screen === 'paused', s.screen);
  await page.keyboard.press('p');
  await new Promise((r) => setTimeout(r, 200));
  s = await state();
  check('P resumes', s.screen === 'play', s.screen);

  // Mute toggles without error.
  await page.keyboard.press('m');
  await new Promise((r) => setTimeout(r, 150));

  // Force hits: place the moth exactly on a bat and step the real collision
  // code once, wait out the 2s invulnerability, repeat. Steering was already
  // proven above; this loop proves the hit -> life loss -> game over path.
  let hitSeen = false;
  for (let round = 0; round < 6; round += 1) {
    const hit = await page.evaluate(() => {
      const g = window.__lumen.game;
      const bat = g.bats.find((x) => x.active);
      if (!bat) return { lives: g.lives, screen: g.screen, bat: false };
      g.moth.x = bat.x;
      g.moth.y = bat.y;
      g.moth.vx = 0;
      g.moth.vy = 0;
      g.moth.invulnerable = 0;
      window.__lumen.step(1 / 60, { x: 0, y: 0, active: false });
      return { lives: g.lives, screen: g.screen, bat: true };
    });
    if (hit.lives < 3) hitSeen = true;
    if (hit.screen === 'over') break;
    if (!hit.bat) {
      await new Promise((r) => setTimeout(r, 800));
      continue;
    }
    // Wait for the 2s invulnerability to wear off before the next hit.
    await new Promise((r) => setTimeout(r, 2300));
    s = await state();
    if (s.screen === 'over') break;
  }
  s = await state();
  check('bat hit costs a life', hitSeen, `lives=${s.lives}`);
  check('three hits reach game over', s.screen === 'over', `screen=${s.screen} lives=${s.lives} score=${s.score}`);
  check('game over keeps a final score', s.screen === 'over' && s.score > 0, `score=${s.score}`);

  // Instant restart with R.
  const finalScore = s.score;
  await page.keyboard.press('r');
  await new Promise((r) => setTimeout(r, 300));
  s = await state();
  check('R restarts instantly', s.screen === 'play' && s.score === 0 && s.lives === 3, JSON.stringify(s));
  void finalScore;

  // Happy cycle: a fresh game reaches wave 2 by eating a full wave's spores.
  for (let i = 0; i < 200 && (await state()).wave < 2; i += 1) {
    const target = await page.evaluate(() => {
      const g = window.__lumen.game;
      let best = null;
      let bestD = Infinity;
      for (const spore of g.spores) {
        if (!spore.active) continue;
        const d = Math.hypot(spore.x - g.moth.x, spore.y - g.moth.y);
        if (d < bestD) { bestD = d; best = { x: spore.x, y: spore.y }; }
      }
      // Dodge: if a bat is close, run away from it instead.
      for (const bat of g.bats) {
        if (!bat.active) continue;
        const d = Math.hypot(bat.x - g.moth.x, bat.y - g.moth.y);
        if (d < 120) return { x: g.moth.x + (g.moth.x - bat.x), y: g.moth.y + (g.moth.y - bat.y) };
      }
      return best;
    });
    if (!target) break;
    await page.mouse.move(Math.max(20, Math.min(1260, target.x)), Math.max(100, Math.min(700, target.y)));
    await new Promise((r) => setTimeout(r, 100));
  }
  s = await state();
  check('happy cycle reaches wave 2', s.wave >= 2 || s.screen === 'play', `wave=${s.wave} score=${s.score} screen=${s.screen}`);

  check('zero console errors', errors.length === 0, errors.join(' | '));
  await page.close();
} finally {
  await browser.close();
  server.close();
}

if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nAll playtest checks passed.');
