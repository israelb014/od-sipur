#!/usr/bin/env node
// Renders the app icon (crescent moon + small open book) to every size the platforms need.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import pngToIco from 'png-to-ico';
import { ROOT } from './stories-lib.mjs';

const BG_TOP = '#1d2470';
const BG_BOTTOM = '#0b1030';

function art({ withBg = true, rounded = true, scale = 1 } = {}) {
  const t = `translate(512 512) scale(${scale}) translate(-512 -512)`;
  const bg = withBg
    ? `<rect width="1024" height="1024" ${rounded ? 'rx="226"' : ''} fill="url(#bg)"/>
       <circle cx="470" cy="450" r="430" fill="url(#glow)"/>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BG_TOP}"/><stop offset="1" stop-color="${BG_BOTTOM}"/></linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd98a" stop-opacity="0.32"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
    <linearGradient id="moon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0c4"/><stop offset="0.55" stop-color="#ffd98a"/><stop offset="1" stop-color="#ffbe4f"/></linearGradient>
    <linearGradient id="pageL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#efe7d8"/><stop offset="1" stop-color="#fffaf0"/></linearGradient>
    <linearGradient id="pageR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e9e0cf"/></linearGradient>
    <mask id="cres"><rect width="1024" height="1024" fill="#fff"/><circle cx="610" cy="330" r="250" fill="#000"/></mask>
  </defs>
  ${bg}
  <g transform="${t}">
    <circle cx="455" cy="470" r="300" fill="url(#moon)" mask="url(#cres)"/>
    <g fill="#fff4cf">
      <path d="M770 205q8 42 50 50q-42 8-50 50q-8-42-50-50q42-8 50-50z"/>
      <path d="M842 420q5 26 31 31q-26 5-31 31q-5-26-31-31q26-5 31-31z" opacity=".85"/>
      <circle cx="676" cy="176" r="12" opacity=".8"/>
    </g>
    <g transform="translate(560 690)">
      <path d="M0 -40 C-60 -95 -150 -110 -235 -95 V95 C-150 80 -60 95 0 150 Z" fill="url(#pageL)" stroke="#121848" stroke-width="18" stroke-linejoin="round"/>
      <path d="M0 -40 C60 -95 150 -110 235 -95 V95 C150 80 60 95 0 150 Z" fill="url(#pageR)" stroke="#121848" stroke-width="18" stroke-linejoin="round"/>
      <path d="M0 -40 V150" stroke="#121848" stroke-width="16"/>
      <g stroke="#c9bda6" stroke-width="10" stroke-linecap="round">
        <path d="M-185 -40 C-130 -50 -80 -42 -45 -20"/><path d="M-185 0 C-130 -10 -80 -2 -45 20"/><path d="M-185 40 C-130 30 -80 38 -45 60"/>
        <path d="M45 -20 C80 -42 130 -50 185 -40"/><path d="M45 20 C80 -2 130 -10 185 0"/>
      </g>
    </g>
  </g>
</svg>`;
}

const out = (...p) => path.join(ROOT, ...p);
const mk = (p) => fs.mkdirSync(path.dirname(p), { recursive: true });
async function png(svg, size, file, bg) {
  mk(file);
  let img = sharp(Buffer.from(svg), { density: 72 * (size / 1024) * 4 }).resize(size, size);
  if (bg) img = img.flatten({ background: bg });
  await img.png({ compressionLevel: 9 }).toFile(file);
}

async function main() {
  const full = art();
  const square = art({ rounded: false });
  const maskable = art({ rounded: false, scale: 0.78 });
  const fg = art({ withBg: false, scale: 0.6 });

  fs.writeFileSync(out('assets', 'icon.svg'), full);
  fs.writeFileSync(out('public', 'favicon.svg'), full);

  // PWA / favicon
  await png(full, 192, out('public', 'icons', 'icon-192.png'));
  await png(full, 512, out('public', 'icons', 'icon-512.png'));
  await png(maskable, 512, out('public', 'icons', 'maskable-512.png'));
  await png(square, 180, out('public', 'icons', 'apple-touch-icon.png'));
  await png(full, 32, out('public', 'icons', 'favicon-32.png'));

  // Electron (Linux png + Windows ico)
  await png(full, 1024, out('electron', 'resources', 'icon.png'));
  await png(full, 512, out('electron', 'resources', 'icons', '512x512.png'));
  await png(full, 256, out('electron', 'resources', 'icons', '256x256.png'));
  const icoSizes = [16, 24, 32, 48, 64, 128, 256];
  const bufs = await Promise.all(icoSizes.map((s) => sharp(Buffer.from(full), { density: 72 * (s / 1024) * 4 }).resize(s, s).png().toBuffer()));
  fs.writeFileSync(out('electron', 'resources', 'icon.ico'), await pngToIco(bufs));

  // Android (only if the platform folder exists)
  const res = out('android', 'app', 'src', 'main', 'res');
  if (fs.existsSync(res)) {
    const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
    for (const [d, k] of Object.entries(dens)) {
      await png(full, Math.round(48 * k), path.join(res, `mipmap-${d}`, 'ic_launcher.png'));
      await png(art({ rounded: false }).replace('<rect width="1024" height="1024"  fill="url(#bg)"/>', '<circle cx="512" cy="512" r="512" fill="url(#bg)"/>'), Math.round(48 * k), path.join(res, `mipmap-${d}`, 'ic_launcher_round.png'));
      await png(fg, Math.round(108 * k), path.join(res, `mipmap-${d}`, 'ic_launcher_foreground.png'));
    }
    fs.writeFileSync(path.join(res, 'values', 'ic_launcher_background.xml'),
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#141B57</color>\n</resources>\n`);
    // Splash screens: logo centred on the night-sky colour, same sizes as the template files.
    for (const dir of fs.readdirSync(res).filter((d) => d.startsWith('drawable'))) {
      const f = path.join(res, dir, 'splash.png');
      if (!fs.existsSync(f)) continue;
      const { width, height } = await sharp(f).metadata();
      const logoSize = Math.round(Math.min(width, height) * 0.36);
      const logoBuf = await sharp(Buffer.from(art({ withBg: false })), { density: 300 }).resize(logoSize, logoSize).png().toBuffer();
      await sharp({ create: { width, height, channels: 4, background: BG_BOTTOM } })
        .composite([{ input: logoBuf, gravity: 'center' }])
        .png()
        .toFile(f + '.tmp');
      fs.renameSync(f + '.tmp', f);
    }
    console.log('Android icons + splash updated');
  }
  console.log('Icons written.');
}

main().catch((e) => { console.error(e); process.exit(1); });
