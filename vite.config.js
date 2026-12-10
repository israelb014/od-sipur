import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { listStories, readTimings, readHashes, STORIES_DIR } from './scripts/stories-lib.mjs';

const pkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Exposes the stories (text split into sentences + narration timings) as `virtual:stories`.
function storiesPlugin() {
  const ID = 'virtual:stories';
  return {
    name: 'od-sipur-stories',
    resolveId(id) { return id === ID ? '\0' + ID : null; },
    load(id) {
      if (id !== '\0' + ID) return null;
      for (const f of fs.readdirSync(STORIES_DIR)) this.addWatchFile(path.join(STORIES_DIR, f));
      const hashes = readHashes();
      const stories = listStories().map((s) => {
        const timings = readTimings(s.id);
        const h = hashes[s.id];
        if (!timings || !h) {
          this.warn(`No narration for ${s.id} — run "npm run tts".`);
          return null;
        }
        const sentenceCount = 1 + s.paragraphs.reduce((n, p) => n + p.length, 0);
        if (timings.length !== sentenceCount) this.warn(`${s.id}: timings (${timings.length}) do not match text (${sentenceCount}) — run "npm run tts".`);
        return { ...s, duration: h.duration, audio: `audio/${s.id}.mp3?v=${h.hash}`, timings };
      }).filter(Boolean);
      return `export default ${JSON.stringify(stories)};`;
    },
  };
}

function walk(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p, base) : [path.relative(base, p).split(path.sep).join('/')];
  });
}

// Generates sw.js (precaches the app and every story's audio) and version.json.
function swPlugin() {
  return {
    name: 'od-sipur-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const hashes = readHashes();
      const assets = Object.keys(bundle).filter((f) => !f.endsWith('.map') && !f.endsWith('.woff'));
      const pub = walk(path.resolve('public'))
        .filter((f) => !/^audio\/.*\.json$/.test(f) && f !== 'sw.js' && !f.startsWith('.'))
        .map((f) => {
          const m = f.match(/^audio\/(.+)\.mp3$/);
          return m && hashes[m[1]] ? `${f}?v=${hashes[m[1]].hash}` : f;
        });
      const list = ['./', ...assets, ...pub].sort();
      const buildId = crypto.createHash('sha256').update(JSON.stringify(list) + JSON.stringify(hashes) + Object.values(bundle).map((c) => c.code || c.source?.length || '').join('')).digest('hex').slice(0, 10);
      const sw = fs.readFileSync(path.resolve('src/sw-template.js'), 'utf8')
        .replace('__VERSION__', pkg.version)
        .replace('__BUILD__', buildId)
        .replace('__PRECACHE__', JSON.stringify(list, null, 1));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw });
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: pkg.version, build: buildId, date: new Date().toISOString() }) + '\n' });
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [storiesPlugin(), swPlugin()],
  build: {
    target: 'es2020',
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        main: path.resolve('index.html'),
        download: path.resolve('download.html'),
      },
    },
  },
  server: { port: 5178 },
});
