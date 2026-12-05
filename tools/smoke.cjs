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
  const state = () => page.evaluate(() => {
    const g = window.__game;
    const room = g.world.rooms[g.player.room];
    return { map: g.world.id, x: +g.player.x.toFixed(2), y: +g.player.y.toFixed(2), room: room ? room.id : null };
  });
  const clickWorld = async (x, y, z = 0) => {
    const c = await page.evaluate(([x, y, z]) => window.__game.worldToClient(x, y, z), [x, y, z]);
    await page.mouse.click(c.x, c.y);
  };
  const expect = (cond, msg) => { if (!cond) failures.push(msg); };
  // Clicks on furniture open its text box; close it so the next steps can move again.
  const closeDialog = () => page.keyboard.press('Escape');
  const dialog = () => page.evaluate(() => {
    const d = window.__game.game.dialog;
    return d ? { title: d.title, text: d.pages.flat().join(' ') } : null;
  });
  const failures = [];

  await page.goto(`http://localhost:${port}/`);
  await page.waitForTimeout(800);
  await shot('01-menu.png');

  // Main menu: keyboard to Options > Controls, pick Touch with the mouse (kept after a
  // reload), back to Keyboard & Mouse, Esc twice, then the mouse on "New Game".
  const menu = () => page.evaluate(() => ({ mode: window.__game.game.mode, screen: window.__game.game.menu.screen, controls: window.__game.game.settings.controls }));
  const clickMenu = async (id) => {
    const p = await page.evaluate((i) => window.__game.menuItemClient(i), id);
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(150);
  };
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  expect((await menu()).screen === 'options', 'Down + Enter should open Options');
  await shot('01-menu-options.png');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  let m = await menu();
  expect(m.screen === 'controls' && m.controls === 'keyboardMouse', 'Enter on Controls should open it (Keyboard & Mouse on a desktop)');
  await shot('01-menu-controls.png');
  await clickMenu('touch');
  expect((await menu()).controls === 'touch', 'clicking Touch should select the touch scheme');
  await shot('01-menu-controls-touch.png');
  await page.reload();
  await page.waitForTimeout(800);
  expect((await menu()).controls === 'touch', 'the control scheme should be remembered after a reload');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  await clickMenu('keyboardMouse');
  expect((await menu()).controls === 'keyboardMouse', 'clicking Keyboard & Mouse should select it again');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  expect((await menu()).screen === 'options', 'Esc should go back to Options');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  expect((await menu()).screen === 'main', 'Esc should go back to the main menu');
  const newGame = await page.evaluate(() => window.__game.menuItemClient('new_game'));
  await page.mouse.click(newGame.x, newGame.y);
  await page.waitForTimeout(900);
  expect((await menu()).mode === 'create', 'clicking New Game should open the character creator');

  // Character creator: Start without a name is refused; type a name; change fields.
  const creator = () => page.evaluate(() => {
    const c = window.__game.game.creator;
    return { name: c.a.name, tab: c.tab, hairStyle: c.a.hairStyle, earrings: c.a.earrings, editing: c.editing, message: c.message };
  });
  const clickCreator = async (kind, id) => {
    const p = await page.evaluate(([k, i]) => window.__game.creatorClient(k, i), [kind, id]);
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(150);
  };
  await clickCreator('button', 'start');
  let cr = await creator();
  expect(cr.message && (await menu()).mode === 'create', 'Start without a name should show a message');
  await clickCreator('field', 'name');
  await page.keyboard.type('Alex 2#!');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(150);
  cr = await creator();
  console.log('creator name', JSON.stringify(cr.name), 'editing', cr.editing);
  expect(cr.name === 'Alex 2', 'typing should set the name (unsupported characters dropped)');
  expect(!cr.editing, 'Enter should finish typing the name');
  await page.keyboard.press('Tab');
  await page.keyboard.press('KeyD');
  await page.waitForTimeout(150);
  cr = await creator();
  console.log('after Tab, D', cr);
  expect(cr.tab === 1 && cr.hairStyle !== 'short', 'Tab then D should change the hair style');
  await shot('01-creator.png');
  await clickCreator('tab', 'ears');
  const ear = await page.evaluate(() => window.__game.creatorClient('field', 'earrings'));
  await page.mouse.click(ear.x + 120, ear.y); // right half of the value: next option
  await page.waitForTimeout(150);
  cr = await creator();
  expect(cr.earrings === 'studs', 'clicking the right of a value should pick the next option');
  await clickCreator('button', 'randomize');
  await shot('01-creator-random.png');
  await clickCreator('button', 'start');
  await page.waitForTimeout(900);
  expect((await menu()).mode === 'play', 'Start should begin the game');
  const prot = await page.evaluate(() => window.__game.game.protagonist);
  expect(prot && prot.name === 'Alex 2' && prot.appearance.hairStyle, 'the protagonist should be saved');

  // Every option of every field renders without errors (portrait and in-game sprite).
  const renderErrors = await page.evaluate(async () => {
    const { FIELDS, defaultAppearance } = await import('./src/data/appearance.js');
    const { renderPortrait } = await import('./src/art/portrait/index.js');
    const { setCharacterAppearance, characterFrame } = await import('./src/art/character.js');
    const errs = [];
    for (const sex of ['male', 'female']) {
      for (const [key, f] of Object.entries(FIELDS)) {
        if (!f.options) continue;
        for (const o of f.options) {
          const a = { ...defaultAppearance(sex), [key]: o };
          try { renderPortrait(a); } catch (e) { errs.push(`portrait ${sex} ${key}=${o}: ${e.message}`); }
          try {
            setCharacterAppearance(a);
            for (const [facing, anim] of [['S', 'idle'], ['NE', 'idle'], ['E', 'walk'], ['SW', 'run']]) {
              if (!(characterFrame(facing, anim, 2).w > 8)) errs.push(`sprite ${sex} ${key}=${o} ${facing}: empty`);
            }
          } catch (e) { errs.push(`sprite ${sex} ${key}=${o}: ${e.message}`); }
        }
      }
    }
    setCharacterAppearance(window.__game.game.protagonist.appearance);
    return errs;
  });
  expect(!renderErrors.length, 'render errors: ' + renderErrors.join('; '));
  await shot('02-start.png');
  console.log('start', await state());

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  await page.waitForTimeout(100);
  console.log('after D', await state());
  await shot('03-keyboard.png');

  // Upstairs: click-to-move through the rooms.
  const upstairs = [[8, 6.5, 'hallway'], [3.5, 8.5, 'storage'], [8.5, 2.5, 'bathroom']];
  for (const [i, [x, y, room]] of upstairs.entries()) {
    await clickWorld(x, y);
    await page.waitForTimeout(4500);
    await closeDialog();
    const st = await state();
    console.log('walk to', [x, y], st);
    expect(st.room === room, `expected to reach ${room}, got ${st.room}`);
    await shot(`04-walk-${i + 1}.png`);
  }

  // Examine: click the bed (walks there and opens the text box), close it, then use E.
  await clickWorld(3.6, 2.5);
  await page.waitForTimeout(4000);
  await closeDialog();
  await clickWorld(2.0, 2.0, 10);
  await page.waitForTimeout(3500);
  let d = await dialog();
  console.log('click bed ->', d);
  expect(d && d.title === 'Bed', 'clicking the bed should open its text box');
  await page.waitForTimeout(1200);
  await shot('05-examine-click.png');
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(200);
  expect(!(await dialog()), 'E should close the text box once the text is complete');
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(300);
  d = await dialog();
  console.log('E near bed ->', d && d.title);
  expect(d && d.title, 'E next to furniture should open a text box');
  await closeDialog();
  await page.waitForTimeout(200);
  expect(!(await dialog()), 'Esc should close the text box');

  // Go down: back to the hallway, then click on the stairwell.
  await clickWorld(8, 6.5);
  await page.waitForTimeout(4000);
  await clickWorld(10, 8.5);
  await page.waitForTimeout(5000);
  let st = await state();
  console.log('stairs down', st);
  expect(st.map === 'house_f0', 'clicking the stairwell should lead to the ground floor');
  await shot('05-ground-arrival.png');
  await closeDialog();

  // Downstairs: click-to-move through the rooms.
  const downstairs = [[8.5, 4.0, 'kitchen'], [3.0, 5.5, 'living_room'], [2.5, 9.3, 'half_bath'], [7.0, 11.3, 'hall']];
  for (const [i, [x, y, room]] of downstairs.entries()) {
    await clickWorld(x, y);
    await page.waitForTimeout(5000);
    await closeDialog();
    st = await state();
    console.log('walk to', [x, y], st);
    expect(st.room === room, `expected to reach ${room}, got ${st.room}`);
    await shot(`06-ground-${i + 1}.png`);
  }

  // Go up: click on the staircase sprite (a step surface).
  await clickWorld(10, 9.6, 12);
  await page.waitForTimeout(5000);
  st = await state();
  console.log('stairs up (click)', st);
  expect(st.map === 'house_f1', 'clicking the staircase should lead upstairs');
  await shot('07-back-upstairs.png');

  // Keyboard: walk down the stairs with S (screen down = into the stairwell).
  await clickWorld(10, 6.2);
  await page.waitForTimeout(2500);
  await page.keyboard.down('KeyS');
  await page.waitForTimeout(800);
  await page.keyboard.up('KeyS');
  await page.waitForTimeout(800);
  st = await state();
  console.log('stairs down (keyboard)', st);
  expect(st.map === 'house_f0', 'holding S at the top of the stairs should go down');

  // Zoom with the mouse wheel.
  const zoom = () => page.evaluate(() => window.__game.view.k / window.__game.view.S);
  const z0 = await zoom();
  await page.mouse.move(480, 270);
  await page.mouse.wheel(0, -100);
  await page.waitForTimeout(150);
  await page.mouse.wheel(0, -100);
  await page.waitForTimeout(300);
  const z1 = await zoom();
  console.log('zoom', z0, '->', z1);
  expect(z1 > z0, 'wheel up should zoom in');
  await shot('08-zoom-in.png');
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(300);
  expect((await zoom()) === 1, 'wheel down should zoom back out to 1x');

  // Touch scheme: on-screen + / - buttons zoom.
  await page.evaluate(() => { window.__game.game.settings.controls = 'touch'; });
  await page.waitForTimeout(100);
  const zin = await page.evaluate(() => window.__game.zoomButtonClient('zoomIn'));
  await page.mouse.click(zin.x, zin.y);
  await page.waitForTimeout(150);
  await page.mouse.click(zin.x, zin.y);
  await page.waitForTimeout(300);
  const zt = await zoom();
  console.log('touch zoom buttons ->', zt);
  expect(zt > 1, 'the + button should zoom in (touch scheme)');
  await shot('09-touch-zoom.png');
  const zout = await page.evaluate(() => window.__game.zoomButtonClient('zoomOut'));
  await page.mouse.click(zout.x, zout.y);
  await page.waitForTimeout(200);
  expect((await zoom()) < zt, 'the - button should zoom out (touch scheme)');

  // Touch scheme: drag the left stick to the left -> the character moves left on screen,
  // and grabbing the stick is not a click on the world.
  const sc = await page.evaluate(() => window.__game.stickClient());
  const before = await page.evaluate(() => { const p = window.__game.player; return (p.x - p.y) * 16; });
  await page.mouse.move(sc.x, sc.y);
  await page.mouse.down();
  await page.mouse.move(sc.x - 60, sc.y, { steps: 4 });
  await page.waitForTimeout(500);
  await shot('10-touch-stick.png');
  const during = await page.evaluate(() => ({ sx: (window.__game.player.x - window.__game.player.y) * 16, moving: window.__game.player.moving, running: window.__game.player.running, target: window.__game.player.target }));
  await page.mouse.up();
  await page.waitForTimeout(200);
  const after = await page.evaluate(() => ({ stick: window.__game.game && window.__game.player.moving, mag: 0 }));
  console.log('stick drag: screen x', before.toFixed(1), '->', during.sx.toFixed(1), 'running', during.running, 'moving after release', after.stick);
  expect(during.sx < before - 10, 'dragging the stick left should move the character left on screen');
  expect(!during.target, 'grabbing the stick should not start a click-to-walk');
  expect(!after.stick, 'releasing the stick should stop the character');

  await browser.close();
  server.close();
  if (errors.length || failures.length) {
    if (errors.length) console.error('Page errors:\n' + errors.join('\n'));
    if (failures.length) console.error('Failed checks:\n' + failures.join('\n'));
    process.exit(1);
  }
  console.log('OK, screenshots in', outDir);
}

main().catch((e) => {
  console.error(e);
  server.close();
  process.exit(1);
});
