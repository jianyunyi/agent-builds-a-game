const { chromium } = require('playwright');
const { mkdir } = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

(async () => {
  const check = path.join(__dirname, 'check');
  await mkdir(check, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const game = pathToFileURL(path.resolve(__dirname, '../game/index.html')).href;
  const state = () => page.evaluate(() => window.prism.state);
  const advance = seconds => page.evaluate(seconds => window.prism.advance(seconds), seconds);
  await page.goto(game + '?capture=1');
  assert.equal((await state()).mode, 'menu');
  await page.screenshot({ path: path.join(check, 'menu.png') });
  await page.keyboard.press('Space');
  assert.equal((await state()).mode, 'playing');
  await page.keyboard.press('Space');
  assert.equal((await state()).mode, 'paused');
  const paused = await state();
  await advance(2);
  assert.deepEqual(await state(), paused);
  await page.keyboard.press('Space');
  await page.keyboard.down('ArrowLeft');
  await advance(0.2);
  await page.keyboard.up('ArrowLeft');
  assert.ok((await state()).paddle.x < paused.paddle.x - 100);
  await page.mouse.move(1000, 870);
  await advance(0.001);
  assert.ok(Math.abs((await state()).paddle.x - 1000) < 1);
  await page.keyboard.press('r');
  assert.equal((await state()).score, 0);
  assert.equal((await state()).lives, 3);
  await page.mouse.move(190, 870);
  let lost = false;
  for (let i = 0; i < 60; i++) {
    await advance(1);
    if ((await state()).mode === 'lost') { lost = true; break; }
  }
  assert.ok(lost, 'A missed ball should eventually consume all lives');
  await page.keyboard.press('Space');
  assert.equal((await state()).mode, 'playing');
  assert.equal((await state()).lives, 3);
  assert.equal((await state()).score, 0);

  await page.goto(game + '?auto=1&capture=1');
  const progression = [];
  for (let i = 0; i <= 16; i++) {
    if (i) await advance(1);
    progression.push({ second: i, ...(await state()) });
    if (i === 8) await page.screenshot({ path: path.join(check, 'gameplay.png') });
  }
  assert.ok(progression.at(-1).score > 0, 'The bot should hit bricks');
  assert.equal(progression.at(-1).lives, 3, 'The bot should survive the video');
  let won = false;
  let winSecond = 16;
  for (; winSecond < 600; winSecond++) {
    await advance(0.5);
    if ((await state()).mode === 'won') { won = true; break; }
  }
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log(JSON.stringify({ errors, progression, won, approximateWinSecond: 16 + (winSecond - 16) / 2, winningState: await state() }, null, 2));
  await browser.close();
})().catch(error => { console.error(error); process.exitCode = 1; });
