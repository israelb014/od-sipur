// Browser smoke test: library, player (real playback + sentence highlight), night mode,
// timer sheet, help, download page, offline service worker. Saves screenshots to verification/.
import { chromium, devices } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://localhost:4178/od-sipur/';
const exe = process.env.CHROME || '/usr/bin/google-chrome';
const OUT = 'verification';
fs.mkdirSync(OUT, { recursive: true });
let server;
if (!process.env.BASE) {
  server = spawn('npx', ['vite', 'preview', '--port', '4178', '--strictPort', '--base', '/od-sipur/'], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 2500));
}
const fail = (m) => { console.error('FAIL:', m); process.exitCode = 1; };
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
try {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.card');
  const cards = await page.locator('.card').count();
  if (cards !== 8) fail(`expected 8 cards, got ${cards}`);
  await page.screenshot({ path: `${OUT}/01-library-phone.png` });

  await page.locator('.card .fav-btn').first().click();
  await page.locator('.card-open').nth(2).click();
  await page.waitForSelector('.player');
  await page.waitForFunction(() => document.querySelector('#t-cur')?.textContent !== '0:00', null, { timeout: 15000 });
  await page.waitForTimeout(4500);
  const cur = await page.locator('.sent.current').count();
  if (cur !== 1) fail('no current sentence highlighted');
  console.log('current sentence:', await page.locator('.sent.current').innerText());
  await page.screenshot({ path: `${OUT}/02-player-phone.png` });
  await page.evaluate(() => window.scrollTo(0, 700));
  await page.waitForTimeout(300);
  const headerTop = await page.evaluate(() => document.querySelector('.player-top').getBoundingClientRect().top);
  if (Math.abs(headerTop) > 4) fail(`player header not sticky (top=${headerTop})`);
  await page.locator('[data-act="fwd10"]').click();
  await page.locator('[data-act="speed"]').click();
  if (!(await page.locator('#speed-val').innerText()).includes('1.2')) fail('speed did not change');
  await page.locator('[data-act="timer"]').click();
  await page.screenshot({ path: `${OUT}/03-timer-sheet.png` });
  await page.locator('[data-timer="10"]').click();
  await page.locator('[data-act="night"]').first().click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/04-night.png` });
  await page.mouse.click(30, 120);
  if (!(await page.locator('#night').isHidden())) fail('night mode did not close with one tap');
  await page.locator('[data-act="toggle"]').first().click();
  await page.waitForTimeout(300);
  const prog = await page.evaluate(() => localStorage.getItem('odsipur:progress'));
  if (!prog || !prog.includes('03-shaked')) fail('progress not saved');

  await page.locator('[data-act="back"]').click();
  await page.waitForSelector('.resume');
  await page.screenshot({ path: `${OUT}/05-library-resume.png` });
  await page.locator('[data-act="help"]').first().click();
  await page.waitForSelector('.help');
  await page.screenshot({ path: `${OUT}/06-help.png`, fullPage: true });

  // Offline: the service worker must serve the app and an mp3.
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 20000 }).catch(() => {});
  await page.reload({ waitUntil: 'networkidle' });
  const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
  if (!controlled) fail('service worker not controlling');
  await page.waitForTimeout(3000);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: 'load' });
  const offCards = await page.locator('.card').count();
  const audioOk = await page.evaluate(async () => {
    const r = await fetch('audio/01-yareach.mp3', { headers: { Range: 'bytes=0-1023' } }).catch(() => null);
    return r ? r.status : 0;
  });
  if (offCards !== 8) fail(`offline: ${offCards} cards`);
  console.log('offline cards', offCards, 'audio range status', audioOk);
  await ctx.setOffline(false);

  // Tablet landscape
  const tab = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, hasTouch: true });
  const tp = await tab.newPage();
  await tp.goto(BASE, { waitUntil: 'networkidle' });
  await tp.screenshot({ path: `${OUT}/07-library-tablet.png` });
  await tp.locator('.card-open').nth(7).click();
  await tp.waitForTimeout(5000);
  await tp.screenshot({ path: `${OUT}/08-player-tablet.png` });
  const phoneL = await browser.newContext({ viewport: { width: 915, height: 412 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const pl = await phoneL.newPage();
  await pl.goto(BASE + '#/story/05-muki', { waitUntil: 'networkidle' });
  await pl.screenshot({ path: `${OUT}/09-player-phone-landscape.png` });
  await pl.goto(BASE + 'download.html', { waitUntil: 'networkidle' });
  await pl.setViewportSize({ width: 412, height: 915 });
  await pl.screenshot({ path: `${OUT}/10-download.png`, fullPage: true });

  if (errors.length) { console.log('page errors:', errors); }
  console.log(process.exitCode ? 'SMOKE FAILED' : 'SMOKE OK');
} finally {
  await browser.close();
  server?.kill();
}
