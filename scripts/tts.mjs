#!/usr/bin/env node
// Pre-generates narration with edge-tts (he-IL-HilaNeural) + ffmpeg.
// Only stories whose narrated text (after overrides) changed are regenerated.
// Usage: npm run tts            (changed stories only)
//        npm run tts -- --force (all stories)
//        npm run tts -- 03-shaked  (only this story, forced)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import {
  ROOT, AUDIO_DIR, TTS, listStories, loadOverrides, applyOverrides,
  narrationUnits, storyHash, readHashes,
} from './stories-lib.mjs';

const args = process.argv.slice(2);
const force = args.includes('--force');
const only = args.filter((a) => !a.startsWith('--'));
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FFPROBE = process.env.FFPROBE || 'ffprobe';
const WORK = path.join(ROOT, 'build', 'tts');

function run(cmd, argv, { quiet = true } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, argv, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) => {
      if (code === 0) resolve(out);
      else reject(new Error(`${cmd} exited ${code}\n${quiet ? err.slice(-1500) : err}`));
    });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let edgeCmd = null;
async function detectEdge() {
  if (process.env.EDGE_TTS) return [process.env.EDGE_TTS, []];
  try { await run('edge-tts', ['--help']); return ['edge-tts', []]; } catch {}
  try { await run('python3', ['-m', 'edge_tts', '--help']); return ['python3', ['-m', 'edge_tts']]; } catch {}
  throw new Error('edge-tts not found. Install it with: pip install --break-system-packages edge-tts');
}

async function synth(text, out) {
  const [cmd, pre] = edgeCmd;
  const maxAttempts = 8;
  for (let attempt = 1; ; attempt++) {
    try {
      await run(cmd, [...pre, '--voice', TTS.voice, `--rate=${TTS.rate}`, '--text', text, '--write-media', out]);
      if (fs.statSync(out).size < 1000) throw new Error('empty audio');
      return;
    } catch (e) {
      if (attempt >= maxAttempts) throw e;
      const wait = Math.min(60000, 2000 * 2 ** (attempt - 1)) + Math.random() * 1000;
      console.warn(`  edge-tts failed (attempt ${attempt}/${maxAttempts}), retrying in ${Math.round(wait / 1000)}s: ${String(e.message).split('\n').slice(-2).join(' ')}`);
      await sleep(wait);
    }
  }
}

async function duration(file) {
  const out = await run(FFPROBE, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file]);
  return Number(out.trim());
}

async function silence(ms, out) {
  if (fs.existsSync(out)) return;
  await run(FFMPEG, ['-y', '-f', 'lavfi', '-i', `anullsrc=r=${TTS.sampleRate}:cl=mono`, '-t', (ms / 1000).toFixed(3), '-c:a', 'pcm_s16le', out]);
}

async function toWav(mp3, wav) {
  // Decode and trim leading/trailing silence so the gaps we add are exact.
  const trim = 'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse';
  await run(FFMPEG, ['-y', '-i', mp3, '-af', trim, '-ac', '1', '-ar', String(TTS.sampleRate), '-c:a', 'pcm_s16le', wav]);
}

async function pool(items, n, fn) {
  let idx = 0;
  const workers = Array.from({ length: n }, async () => {
    while (idx < items.length) {
      const i = idx++;
      await fn(items[i], i);
    }
  });
  await Promise.all(workers);
}

async function buildStory(story, overrides, hash) {
  const dir = path.join(WORK, story.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const units = narrationUnits(story);
  console.log(`> ${story.id} "${story.title}" — ${units.length} sentences`);

  await pool(units, 4, async (u, i) => {
    const mp3 = path.join(dir, `u${String(i).padStart(3, '0')}.mp3`);
    const wav = mp3.replace(/\.mp3$/, '.wav');
    await synth(applyOverrides(u.text, overrides), mp3);
    await toWav(mp3, wav);
  });

  const silDir = path.join(WORK, '_silence');
  fs.mkdirSync(silDir, { recursive: true });
  const sil = {};
  for (const [k, ms] of Object.entries({ lead: TTS.leadInMs, s: TTS.sentenceGapMs, p: TTS.paragraphGapMs, tail: TTS.tailMs })) {
    sil[k] = path.join(silDir, `${k}-${ms}.wav`);
    await silence(ms, sil[k]);
  }
  const silDur = {};
  for (const k of Object.keys(sil)) silDur[k] = await duration(sil[k]);

  const list = [];
  const timings = [];
  let t = 0;
  const push = (file, d) => { list.push(file); t += d; };
  push(sil.lead, silDur.lead);
  for (let i = 0; i < units.length; i++) {
    const wav = path.join(dir, `u${String(i).padStart(3, '0')}.wav`);
    const d = await duration(wav);
    const start = t;
    push(wav, d);
    timings.push({ i, start: +start.toFixed(3), end: +t.toFixed(3), paragraph: units[i].paragraph });
    if (i < units.length - 1) {
      const gap = units[i + 1].paragraph !== units[i].paragraph ? 'p' : 's';
      push(sil[gap], silDur[gap]);
    }
  }
  push(sil.tail, silDur.tail);

  const listFile = path.join(dir, 'concat.txt');
  fs.writeFileSync(listFile, list.map((f) => `file '${f.replace(/'/g, "'\\''")}'`).join('\n'));
  const outMp3 = path.join(AUDIO_DIR, `${story.id}.mp3`);
  await run(FFMPEG, ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-ac', '1', '-ar', String(TTS.sampleRate),
    '-c:a', 'libmp3lame', '-b:a', TTS.bitrate, '-id3v2_version', '3',
    '-metadata', `title=${story.title}`, '-metadata', 'artist=עוד סיפור', outMp3]);
  fs.writeFileSync(path.join(AUDIO_DIR, `${story.id}.json`), JSON.stringify(timings));
  const total = await duration(outMp3);
  console.log(`  done: ${total.toFixed(1)}s, ${(fs.statSync(outMp3).size / 1024).toFixed(0)} KB`);
  return { hash, duration: +total.toFixed(3) };
}

async function main() {
  edgeCmd = await detectEdge();
  fs.mkdirSync(AUDIO_DIR, { recursive: true });
  const overrides = loadOverrides();
  const stories = listStories();
  const hashes = readHashes();
  const ids = new Set(stories.map((s) => s.id));
  let changed = 0;
  for (const story of stories) {
    const hash = storyHash(story, overrides);
    const want = only.length ? only.includes(story.id) : true;
    const upToDate = hashes[story.id]?.hash === hash && fs.existsSync(path.join(AUDIO_DIR, `${story.id}.mp3`)) && fs.existsSync(path.join(AUDIO_DIR, `${story.id}.json`));
    if (!want || (upToDate && !force && !only.length)) continue;
    hashes[story.id] = await buildStory(story, overrides, hash);
    changed++;
    // Save after every story so an interrupted run keeps its progress.
    fs.writeFileSync(path.join(AUDIO_DIR, 'hashes.json'), JSON.stringify(sortObj(hashes), null, 2) + '\n');
  }
  // Remove audio of stories that no longer exist.
  for (const id of Object.keys(hashes)) {
    if (!ids.has(id)) {
      delete hashes[id];
      for (const ext of ['mp3', 'json']) fs.rmSync(path.join(AUDIO_DIR, `${id}.${ext}`), { force: true });
      console.log(`- removed ${id}`);
      changed++;
    }
  }
  fs.writeFileSync(path.join(AUDIO_DIR, 'hashes.json'), JSON.stringify(sortObj(hashes), null, 2) + '\n');
  console.log(changed ? `Updated ${changed} stor${changed === 1 ? 'y' : 'ies'}.` : 'All narration is up to date.');
}

function sortObj(o) {
  return Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
