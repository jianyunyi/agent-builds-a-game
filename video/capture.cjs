'use strict';
// Offline capture: every video frame is a screenshot of a real Chromium page.
const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const FPS = 30;
const prompt = 'Build Prism Break: a neon breakout game in one HTML file, with paddle controls, bricks, score, lives, pause, restart and autoplay.';
const segments = { prompt: 4, editor: 14, game: 16, card: 3 };

async function captureFrames(page, name, seconds, render) {
  const output = path.join(__dirname, `${name}.mp4`);
  const encoder = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'image2pipe', '-framerate', String(FPS), '-vcodec', 'mjpeg', '-i', 'pipe:0',
    '-an', '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    '-r', String(FPS), '-video_track_timescale', '15360', '-movflags', '+faststart', output],
    { stdio: ['pipe', 'ignore', 'inherit'] });
  const done = once(encoder, 'close');
  for (let i = 0; i < seconds * FPS; i++) {
    await render(i / FPS, i);
    const frame = await page.screenshot({ type: 'jpeg', quality: 94, animations: 'disabled' });
    if (!encoder.stdin.write(frame)) await once(encoder.stdin, 'drain');
    if (i % 120 === 0) console.log(`${name}: frame ${i}/${seconds * FPS}`);
  }
  encoder.stdin.end();
  const [code] = await done;
  if (code !== 0) throw new Error(`ffmpeg ${name} exited ${code}`);
  console.log(`Rendered ${name}: ${seconds}s`);
}

(async () => {
  await fs.mkdir(path.join(__dirname, 'check'), { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ['--allow-file-access-from-files'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Block all nonlocal traffic; the pages do not require any.
    await page.route(/^https?:/, route => route.abort());
    await page.goto(pathToFileURL(path.join(__dirname, 'studio.html')).href);
    const code = await fs.readFile(path.join(root, 'game/index.html'), 'utf8');
    await page.evaluate(({ prompt, code }) => window.studio.init(prompt, code), { prompt, code });
    await captureFrames(page, 'prompt', segments.prompt, t => page.evaluate(t => window.studio.prompt(t), t));
    await captureFrames(page, 'editor', segments.editor, t => page.evaluate(t => window.studio.editor(t), t));
    await page.goto(pathToFileURL(path.join(root, 'game/index.html')).href + '?auto=1&capture=1');
    await page.evaluate(() => {
      const label = document.createElement('div');
      label.id = 'film-label'; label.textContent = '03 / THE GAME';
      label.style.cssText = 'position:absolute;left:96px;top:25px;font:bold 15px monospace;letter-spacing:2px;color:#93f9e4;';
      document.body.append(label);
    });
    const samples = [];
    await captureFrames(page, 'game', segments.game, async (t, i) => {
      await page.evaluate(() => window.prism.advance(1 / 30));
      if (i % 30 === 0) samples.push({ t, ...await page.evaluate(() => window.prism.state) });
      await page.evaluate(t => document.querySelector('#film-label').style.opacity = String(Math.max(0, Math.min(1, 4 - t))), t);
    });
    if (errors.length) throw new Error(errors.join('\n'));
    if (samples.at(-1).score <= samples[0].score) throw new Error('Gameplay score did not change');
    await fs.writeFile(path.join(__dirname, 'capture-report.json'), JSON.stringify({ prompt, segments, fps: FPS, sourceSHA256: createHash('sha256').update(code).digest('hex'), sourceLines: code.trimEnd().split('\n').length, errors, samples }, null, 2) + '\n');
    console.log('Live gameplay score:', samples[0].score, '→', samples.at(-1).score);
    await context.close();
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
