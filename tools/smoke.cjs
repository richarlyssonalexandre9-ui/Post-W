// Smoke test: serves the game, opens it in headless Chromium, plays a little and
// saves screenshots. Fails if the page logs errors.
//
//   node tools/smoke.cjs [output-dir]
//
// Uses the Playwright that is pre-installed in the cloud environment.

const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const outDir = path.resolve(process.argv[2] || path.join(root, 'tools', 'out'));
fs.mkdirSync(outDir, { recursive: true });

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p);
  if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

async function main() {
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  const shot = (name) => page.screenshot({ path: path.join(outDir, name) });
  const pos = () => page.evaluate(() => ({ x: window.__game.player.x, y: window.__game.player.y, room: window.__game.world.rooms[window.__game.player.room].id }));

  await page.goto(`http://localhost:${port}/`);
  await page.waitForTimeout(800);
  await shot('01-title.png');

  await page.mouse.click(480, 270);
  await page.waitForTimeout(300);
  await shot('02-start.png');
  console.log('start', await pos());

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  await page.waitForTimeout(100);
  console.log('after D', await pos());
  await shot('03-keyboard.png');

  // Click-to-move into the hallway, then into the storage room.
  for (const [i, target] of [[8, 6.5], [3.5, 8.5], [8.5, 2.5]].entries()) {
    const c = await page.evaluate(([x, y]) => window.__game.worldToClient(x, y), target);
    await page.mouse.click(c.x, c.y);
    await page.waitForTimeout(4500);
    console.log('walk to', target, await pos());
    await shot(`04-walk-${i + 1}.png`);
  }

  await browser.close();
  server.close();
  if (errors.length) {
    console.error('Page errors:\n' + errors.join('\n'));
    process.exit(1);
  }
  console.log('OK, screenshots in', outDir);
}

main().catch((e) => {
  console.error(e);
  server.close();
  process.exit(1);
});
