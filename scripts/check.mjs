#!/usr/bin/env node
// Verifies the committed narration matches the story texts (CI never runs TTS).
import fs from 'node:fs';
import path from 'node:path';
import { AUDIO_DIR, listStories, loadOverrides, storyHash, readHashes, readTimings, narrationUnits } from './stories-lib.mjs';

const hashes = readHashes();
const overrides = loadOverrides();
let bad = 0;
for (const s of listStories()) {
  const mp3 = path.join(AUDIO_DIR, `${s.id}.mp3`);
  const t = readTimings(s.id);
  const problems = [];
  if (!fs.existsSync(mp3)) problems.push('missing mp3');
  if (!t) problems.push('missing timings');
  else if (t.length !== narrationUnits(s).length) problems.push(`timings ${t.length} != sentences ${narrationUnits(s).length}`);
  if (hashes[s.id]?.hash !== storyHash(s, overrides)) problems.push('text changed since narration was generated');
  if (problems.length) { bad++; console.error(`✗ ${s.id}: ${problems.join(', ')}`); }
  else console.log(`✓ ${s.id} ${s.title} (${hashes[s.id].duration.toFixed(0)}s, ${t.length} sentences)`);
}
if (bad) { console.error(`\n${bad} stor${bad === 1 ? 'y needs' : 'ies need'} "npm run tts".`); process.exit(1); }
