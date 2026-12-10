// Shared story parsing: used by the Vite build and by the TTS generator,
// so the sentences the UI highlights are exactly the sentences that were narrated.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const STORIES_DIR = path.join(ROOT, 'stories');
export const AUDIO_DIR = path.join(ROOT, 'public', 'audio');

export const TTS = {
  voice: 'he-IL-HilaNeural',
  rate: '-12%',
  sentenceGapMs: 450,
  paragraphGapMs: 1200,
  leadInMs: 300,
  tailMs: 900,
  sampleRate: 24000,
  bitrate: '48k',
};

const QUOTES = '"“”״«»';
const CLOSE_QUOTE_RE = new RegExp(`[${QUOTES}]$`);
const OPEN_QUOTE_RE = new RegExp(`^[${QUOTES}]`);

/** Split one paragraph into sentences. */
export function splitSentences(paragraph) {
  const text = paragraph.replace(/\s+/g, ' ').trim();
  if (!text) return [];
  // Break after . ! ? (optionally followed by closing quotes) when whitespace follows.
  const rest = text;
  const parts = [];
  let buf = '';
  for (let i = 0; i < rest.length; i++) {
    buf += rest[i];
    if ('.!?…'.includes(rest[i])) {
      let j = i + 1;
      while (j < rest.length && '.!?…'.includes(rest[j])) { buf += rest[j]; j++; }
      while (j < rest.length && QUOTES.includes(rest[j])) { buf += rest[j]; j++; }
      if (j >= rest.length || rest[j] === ' ') {
        parts.push(buf.trim());
        buf = '';
        i = j; // skip the space
        continue;
      }
      i = j - 1;
    }
  }
  if (buf.trim()) parts.push(buf.trim());

  // Merge a short speech tag back onto the quote it belongs to:  "מה קורה לי?" שאל.
  const out = [];
  for (const p of parts) {
    const prev = out[out.length - 1];
    const words = p.split(' ').length;
    if (prev && CLOSE_QUOTE_RE.test(prev) && !OPEN_QUOTE_RE.test(p) && words <= 6 && !/[,،]/.test(p.slice(0, -1))) {
      out[out.length - 1] = `${prev} ${p}`;
    } else {
      out.push(p);
    }
  }
  return out;
}

/** Parse a story markdown file: first line = title, blank lines separate paragraphs. */
export function parseStory(file) {
  const src = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trim();
  const lines = src.split('\n');
  const title = lines[0].replace(/^#+\s*/, '').trim();
  const body = lines.slice(1).join('\n').trim();
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((p) => splitSentences(p))
    .filter((p) => p.length);
  const base = path.basename(file, '.md');
  const m = base.match(/^(\d+)-(.+)$/);
  return {
    id: base,
    num: m ? Number(m[1]) : 0,
    slug: m ? m[2] : base,
    title,
    paragraphs,
  };
}

export function listStories() {
  return fs
    .readdirSync(STORIES_DIR)
    .filter((f) => /^\d+-[\w-]+\.md$/.test(f))
    .sort()
    .map((f) => parseStory(path.join(STORIES_DIR, f)));
}

export function loadOverrides() {
  try {
    return JSON.parse(fs.readFileSync(path.join(STORIES_DIR, 'tts-overrides.json'), 'utf8')) || {};
  } catch {
    return {};
  }
}

/** Apply pronunciation overrides (whole words only) to the text sent to TTS. */
export function applyOverrides(text, overrides) {
  let out = text;
  for (const [word, spoken] of Object.entries(overrides)) {
    if (!word) continue;
    const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Hebrew-aware word boundary: not preceded/followed by a Hebrew letter, niqqud or Latin letter.
    const re = new RegExp(`(?<![\\u0590-\\u05FFA-Za-z])${esc}(?![\\u0590-\\u05FFA-Za-z])`, 'g');
    out = out.replace(re, spoken);
  }
  return out;
}

/** The flat list of narrated units: title first (paragraph 0), then every sentence. */
export function narrationUnits(story) {
  const units = [{ text: story.title, paragraph: 0 }];
  story.paragraphs.forEach((sentences, pi) => {
    sentences.forEach((s) => units.push({ text: s, paragraph: pi + 1 }));
  });
  return units;
}

export function storyHash(story, overrides) {
  const units = narrationUnits(story).map((u) => `${u.paragraph}|${applyOverrides(u.text, overrides)}`);
  return crypto
    .createHash('sha256')
    .update(JSON.stringify({ units, TTS }))
    .digest('hex')
    .slice(0, 16);
}

export function readTimings(id) {
  try {
    return JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, `${id}.json`), 'utf8'));
  } catch {
    return null;
  }
}

export function readHashes() {
  try {
    return JSON.parse(fs.readFileSync(path.join(AUDIO_DIR, 'hashes.json'), 'utf8'));
  } catch {
    return {};
  }
}
