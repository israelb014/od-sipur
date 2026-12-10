// Original inline SVG illustrations, one per story (keyed by slug).
// viewBox is 200x140. Every gradient id is prefixed per story so several
// illustrations can live on one page without id clashes.

const sky = (id, top, bottom) => `
  <linearGradient id="${id}-sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
  </linearGradient>`;

const stars = (pts, fill = '#fff6d8') =>
  pts.map(([x, y, r = 1.2, o = 0.85]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${o}"/>`).join('');

const sparkle = (x, y, s = 4, fill = '#ffe7a3') =>
  `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z" fill="${fill}"/>`;

const ART = {
  // The moon who didn't want to sleep: sleepy moon over rooftops, one lit window.
  yareach: () => `
  <defs>${sky('ya', '#141a4d', '#2b2f78')}
    <radialGradient id="ya-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe6a6" stop-opacity=".55"/><stop offset="1" stop-color="#ffe6a6" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="200" height="140" fill="url(#ya-sky)"/>
  ${stars([[22, 20], [48, 38, 1], [160, 18], [182, 44, 1], [130, 30, 0.9], [12, 60, 1]])}
  ${sparkle(150, 52, 3.5)}
  <circle cx="98" cy="50" r="42" fill="url(#ya-glow)"/>
  <circle cx="98" cy="50" r="25" fill="#ffe1a0"/>
  <circle cx="90" cy="42" r="4" fill="#f5c978" opacity=".55"/><circle cx="108" cy="58" r="5" fill="#f5c978" opacity=".45"/>
  <path d="M86 50q4 4 8 0M102 50q4 4 8 0" stroke="#7a5a2e" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M93 60q5 3 10 0" stroke="#7a5a2e" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <circle cx="84" cy="56" r="3" fill="#ffb9a0" opacity=".6"/><circle cx="112" cy="56" r="3" fill="#ffb9a0" opacity=".6"/>
  <text x="128" y="34" font-size="11" font-weight="700" fill="#ffe7a3" opacity=".8" font-family="Rubik,sans-serif">z</text>
  <text x="136" y="25" font-size="8" font-weight="700" fill="#ffe7a3" opacity=".6" font-family="Rubik,sans-serif">z</text>
  <path d="M0 118 L18 104 L36 118 V140 H0Z" fill="#0f1440"/>
  <rect x="4" y="116" width="28" height="24" fill="#161c52"/>
  <path d="M40 112 L64 92 L88 112 V140 H40Z" fill="#121848"/>
  <rect x="44" y="110" width="40" height="30" fill="#1a215c"/>
  <rect x="56" y="118" width="12" height="12" rx="2" fill="#ffd27a"/>
  <path d="M62 118v12M56 124h12" stroke="#c99a45" stroke-width="1"/>
  <path d="M96 120 L116 104 L136 120 V140 H96Z" fill="#0f1440"/>
  <rect x="100" y="118" width="32" height="22" fill="#161c52"/>
  <path d="M142 114 L166 96 L190 114 V140 H142Z" fill="#121848"/>
  <rect x="146" y="112" width="40" height="28" fill="#1a215c"/>
  <rect x="0" y="136" width="200" height="4" fill="#0b0f33"/>`,

  // Little cloud Puch: a soft cloud raining gently on a thirsty garden at sunset.
  anan: () => `
  <defs>${sky('an', '#3a3a8c', '#e59a7a')}</defs>
  <rect width="200" height="140" fill="url(#an-sky)"/>
  <circle cx="160" cy="104" r="20" fill="#ffc977" opacity=".75"/>
  <g fill="#ffffff">
    <circle cx="80" cy="46" r="18"/><circle cx="102" cy="38" r="22"/><circle cx="124" cy="48" r="16"/>
    <rect x="66" y="46" width="70" height="18" rx="9"/>
  </g>
  <circle cx="92" cy="50" r="2.2" fill="#3b3a6e"/><circle cx="112" cy="50" r="2.2" fill="#3b3a6e"/>
  <path d="M98 56q4 3 8 0" stroke="#3b3a6e" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <circle cx="86" cy="56" r="3.2" fill="#ffb3c1" opacity=".75"/><circle cx="118" cy="56" r="3.2" fill="#ffb3c1" opacity=".75"/>
  <g fill="#9fd4ff">
    <path d="M84 74q3 5 0 8q-3-3 0-8z"/><path d="M100 80q3 5 0 8q-3-3 0-8z"/><path d="M116 72q3 5 0 8q-3-3 0-8z"/>
    <path d="M92 92q3 5 0 8q-3-3 0-8z"/><path d="M110 94q3 5 0 8q-3-3 0-8z"/>
  </g>
  <rect x="0" y="122" width="200" height="18" fill="#3c6b4a"/>
  <path d="M0 124q50-8 100 0t100 0v16H0z" fill="#4c8a5c"/>
  <g stroke="#3f7a4f" stroke-width="2.2" stroke-linecap="round"><path d="M74 124v-12M100 126v-16M126 124v-12"/></g>
  <g><circle cx="74" cy="110" r="5" fill="#ff9fb6"/><circle cx="74" cy="110" r="2" fill="#ffe08a"/>
     <circle cx="100" cy="108" r="6" fill="#ffd36e"/><circle cx="100" cy="108" r="2.2" fill="#e98b3a"/>
     <circle cx="126" cy="110" r="5" fill="#c9a6ff"/><circle cx="126" cy="110" r="2" fill="#ffe08a"/></g>
  <path d="M146 128q4-6 8 0q4 6 8 0" stroke="#d98f8f" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="163" cy="127" r="1" fill="#3b3a6e"/>`,

  // Shaked the turtle: friends sheltering under his shell in the rain.
  shaked: () => `
  <defs>${sky('sh', '#1d3456', '#2f5a6e')}</defs>
  <rect width="200" height="140" fill="url(#sh-sky)"/>
  <g stroke="#a9d6ff" stroke-width="1.6" stroke-linecap="round" opacity=".55">
    <path d="M20 10l-4 12M46 26l-4 12M170 14l-4 12M186 40l-4 12M150 30l-4 12M30 52l-4 12M176 66l-4 12"/>
  </g>
  <rect x="34" y="24" width="10" height="100" rx="4" fill="#5a3f2c"/>
  <circle cx="40" cy="22" r="26" fill="#2f6b4a"/><circle cx="20" cy="34" r="16" fill="#2a5f42"/><circle cx="60" cy="34" r="16" fill="#357553"/>
  <rect x="0" y="122" width="200" height="18" fill="#2b5a3c"/>
  <ellipse cx="114" cy="122" rx="54" ry="5" fill="#1f4a30"/>
  <path d="M64 120 Q66 76 114 74 Q162 76 164 120 Z" fill="#6b8f3a"/>
  <g fill="none" stroke="#4f6e27" stroke-width="2.4" stroke-linejoin="round">
    <path d="M94 82l20 -4 20 4 6 18-16 12h-20l-16-12z"/>
    <path d="M94 82l-14 10M134 82l14 10M80 100l-12 14M148 100l12 14M104 112l-4 8M124 112l4 8"/>
  </g>
  <ellipse cx="174" cy="112" rx="13" ry="11" fill="#9cbf5e"/>
  <circle cx="178" cy="109" r="2.2" fill="#22301a"/>
  <path d="M174 116q4 2 8-1" stroke="#22301a" stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <ellipse cx="84" cy="124" rx="10" ry="4" fill="#9cbf5e"/><ellipse cx="146" cy="124" rx="10" ry="4" fill="#9cbf5e"/>
  <g transform="translate(86 104)"><ellipse cx="0" cy="8" rx="8" ry="7" fill="#e8e1d6"/><ellipse cx="-3" cy="-4" rx="2.4" ry="7" fill="#e8e1d6"/><ellipse cx="3" cy="-4" rx="2.4" ry="7" fill="#e8e1d6"/><circle cx="-2" cy="6" r="1.2" fill="#2b2b2b"/><circle cx="3" cy="6" r="1.2" fill="#2b2b2b"/></g>
  <g transform="translate(112 108)"><circle cx="0" cy="4" r="7" fill="#c9773a"/><path d="M6 4q10-10 4-16q-6 4-4 12" fill="#d98a48"/><circle cx="-2" cy="3" r="1.2" fill="#2b2b2b"/></g>
  <g transform="translate(136 108)"><ellipse cx="0" cy="4" rx="7" ry="6" fill="#ffd166"/><path d="M6 4l5-2-5-2z" fill="#f08c3a"/><circle cx="2" cy="2" r="1.2" fill="#2b2b2b"/></g>`,

  // The star who fell into the garden: fireflies lifting it back up.
  kochav: () => `
  <defs>${sky('ko', '#10173f', '#23306a')}
    <radialGradient id="ko-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2b0" stop-opacity=".7"/><stop offset="1" stop-color="#fff2b0" stop-opacity="0"/></radialGradient>
    <radialGradient id="ko-fly" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#e8ff8a"/><stop offset="1" stop-color="#e8ff8a" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="200" height="140" fill="url(#ko-sky)"/>
  ${stars([[20, 18], [40, 40, 1], [170, 16, 1.4], [186, 36, 1], [150, 10, 1], [70, 14, 1]])}
  <path d="M168 26a12 12 0 1 1-10-14a9 9 0 1 0 10 14z" fill="#ffe1a0" opacity=".9"/>
  <circle cx="100" cy="62" r="34" fill="url(#ko-glow)"/>
  <path d="M100 40l6.5 13.5 15 2-11 10.5 2.7 14.8L100 73.6l-13.2 7.2 2.7-14.8-11-10.5 15-2z" fill="#ffd96b" stroke="#ffeeb0" stroke-width="1.5" stroke-linejoin="round"/>
  <circle cx="95" cy="60" r="1.8" fill="#6b4a12"/><circle cx="105" cy="60" r="1.8" fill="#6b4a12"/>
  <path d="M96.5 65q3.5 3 7 0" stroke="#6b4a12" stroke-width="1.5" fill="none" stroke-linecap="round"/>
  ${[[74, 50], [126, 50], [80, 82], [120, 84], [100, 92], [62, 68], [138, 70]].map(([x, y]) => `
    <circle cx="${x}" cy="${y}" r="7" fill="url(#ko-fly)"/>
    <ellipse cx="${x - 2.5}" cy="${y - 3}" rx="3" ry="1.8" fill="#dfe8ff" opacity=".7"/><ellipse cx="${x + 2.5}" cy="${y - 3}" rx="3" ry="1.8" fill="#dfe8ff" opacity=".7"/>
    <circle cx="${x}" cy="${y}" r="2.2" fill="#f4ff9c"/>`).join('')}
  <path d="M0 124q40-10 80-2t70-4 50 4v18H0z" fill="#1e4d39"/>
  <g stroke="#2c6a4c" stroke-width="2" stroke-linecap="round"><path d="M14 128l-3-10M22 126l2-12M150 124l-2-10M162 126l3-12M186 126l-2-9"/></g>
  <circle cx="40" cy="116" r="5" fill="#f4f1ff"/><circle cx="40" cy="116" r="2" fill="#ffd96b"/>
  <path d="M40 121v7" stroke="#2c6a4c" stroke-width="2"/>`,

  // Muki and the dark: a teddy bear at the window, an owl on the sill, the moon outside.
  muki: () => `
  <defs>${sky('mu', '#15204f', '#283a7a')}</defs>
  <rect width="200" height="140" fill="#2a2350"/>
  <rect x="44" y="14" width="112" height="86" rx="10" fill="url(#mu-sky)" stroke="#5b4a8a" stroke-width="5"/>
  <path d="M100 16v82M46 56h108" stroke="#5b4a8a" stroke-width="4"/>
  ${stars([[60, 28], [84, 40, 1], [126, 30, 1], [142, 46, 1.3], [66, 74, 1], [138, 80, 1]])}
  <path d="M132 36a11 11 0 1 1-9-13a8 8 0 1 0 9 13z" fill="#ffe1a0"/>
  <rect x="36" y="98" width="128" height="8" rx="4" fill="#6a5a9e"/>
  <g transform="translate(128 74)">
    <ellipse cx="0" cy="12" rx="12" ry="14" fill="#8a8fa8"/>
    <path d="M-10 0l4 -8 4 6M10 0l-4 -8 -4 6" fill="#8a8fa8"/>
    <circle cx="-5" cy="4" r="5" fill="#f4f1ff"/><circle cx="5" cy="4" r="5" fill="#f4f1ff"/>
    <circle cx="-5" cy="4" r="2.4" fill="#22223a"/><circle cx="5" cy="4" r="2.4" fill="#22223a"/>
    <path d="M-2 9l2 3 2-3z" fill="#f2b04a"/>
    <path d="M-8 16q8 6 16 0" stroke="#6f7490" stroke-width="1.5" fill="none"/>
  </g>
  <g transform="translate(78 94)">
    <circle cx="-14" cy="-22" r="7" fill="#a5714a"/><circle cx="14" cy="-22" r="7" fill="#a5714a"/>
    <circle cx="-14" cy="-22" r="3.5" fill="#d9a77c"/><circle cx="14" cy="-22" r="3.5" fill="#d9a77c"/>
    <circle cx="0" cy="-8" r="18" fill="#b37d52"/>
    <ellipse cx="0" cy="-2" rx="8" ry="6" fill="#e2b78d"/>
    <ellipse cx="0" cy="-5" rx="3" ry="2.2" fill="#3a2414"/>
    <circle cx="-7" cy="-13" r="2.2" fill="#2b1a0e"/><circle cx="7" cy="-13" r="2.2" fill="#2b1a0e"/>
    <path d="M-3 0q3 3 6 0" stroke="#3a2414" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="26" rx="20" ry="16" fill="#b37d52"/>
  </g>
  <rect x="0" y="118" width="200" height="22" fill="#3a2f6a"/>
  <path d="M0 118h200" stroke="#4b3f80" stroke-width="2"/>`,

  // Zehavi the goldfish leaping out of the waves to see the sky.
  zehavi: () => `
  <defs>${sky('ze', '#5aa7e0', '#bfe3f7')}
    <linearGradient id="ze-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2e78b8"/><stop offset="1" stop-color="#173f78"/></linearGradient>
  </defs>
  <rect width="200" height="140" fill="url(#ze-sky)"/>
  <circle cx="34" cy="28" r="14" fill="#fff2b8"/>
  <g fill="#ffffff" opacity=".95"><circle cx="128" cy="26" r="9"/><circle cx="140" cy="22" r="11"/><circle cx="152" cy="27" r="8"/><rect x="122" y="26" width="36" height="8" rx="4"/></g>
  <path d="M164 46q6-6 12 0q6-6 12 0" stroke="#4a5677" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M0 96q16-8 32 0t32 0 32 0 32 0 32 0 40 0v44H0z" fill="url(#ze-sea)"/>
  <path d="M0 96q16-8 32 0t32 0 32 0 32 0 32 0 40 0" stroke="#bfe8ff" stroke-width="2.5" fill="none" opacity=".8"/>
  <g transform="translate(100 62) rotate(-28)">
    <path d="M22 0l16 -12v24z" fill="#ff8c3a"/>
    <ellipse cx="0" cy="0" rx="26" ry="15" fill="#ff9a3c"/>
    <path d="M-6 -14q10-10 18 -2" fill="#ffb25c"/>
    <path d="M-2 10q6 8 12 2" fill="#ffb25c"/>
    <path d="M6 -12q-4 12 0 24" stroke="#f07a26" stroke-width="2" fill="none"/>
    <circle cx="-14" cy="-3" r="4.2" fill="#fff"/><circle cx="-15" cy="-3" r="2.2" fill="#1d2440"/>
    <path d="M-24 4q3 2 5 0" stroke="#b6501a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  </g>
  <g fill="#cfeeff"><circle cx="72" cy="88" r="3"/><circle cx="64" cy="80" r="2"/><circle cx="132" cy="90" r="2.4"/><circle cx="140" cy="84" r="1.6"/></g>
  <g fill="#1f5a3a"><path d="M24 140q-6-16 2-30q4 14-2 30z"/><path d="M34 140q4-14-2-24q-4 12 2 24z"/><path d="M178 140q-6-14 2-26q4 12-2 26z"/></g>`,

  // The pillow tower with the toy bunny on top, reaching toward a dream cloud.
  migdal: () => `
  <defs>${sky('mi', '#22205a', '#3b2f6e')}</defs>
  <rect width="200" height="140" fill="url(#mi-sky)"/>
  ${stars([[18, 18], [40, 34, 1], [180, 20, 1.2], [164, 50, 1], [26, 70, 1]])}
  <g fill="#ffd1e0" opacity=".9"><circle cx="142" cy="30" r="11"/><circle cx="156" cy="24" r="13"/><circle cx="170" cy="31" r="10"/><rect x="134" y="30" width="44" height="10" rx="5"/></g>
  <path d="M136 42q20-4 30 8" stroke="#ffe7a3" stroke-width="2" stroke-dasharray="2 4" fill="none" stroke-linecap="round"/>
  <rect x="0" y="122" width="200" height="18" fill="#4a3f86"/>
  <rect x="30" y="112" width="140" height="14" rx="6" fill="#6b5fb0"/>
  <rect x="52" y="94" width="96" height="22" rx="11" fill="#f4efe6"/>
  <path d="M60 104h80" stroke="#ddd3c4" stroke-width="2" stroke-linecap="round"/>
  <ellipse cx="100" cy="82" rx="30" ry="12" fill="#9fd0ff"/>
  <path d="M76 82q24 6 48 0" stroke="#7fb6ea" stroke-width="2" fill="none"/>
  <rect x="70" y="56" width="60" height="20" rx="9" fill="#ffb7c9"/>
  ${[[82, 66], [100, 64], [118, 66]].map(([x, y]) => `<path d="M${x} ${y + 3}l-4-4a2.6 2.6 0 0 1 4-3.2a2.6 2.6 0 0 1 4 3.2z" fill="#e5577d"/>`).join('')}
  <g transform="translate(100 44)">
    <ellipse cx="-5" cy="-16" rx="3.6" ry="11" fill="#f6f2ea"/><ellipse cx="5" cy="-16" rx="3.6" ry="11" fill="#f6f2ea"/>
    <ellipse cx="-5" cy="-15" rx="1.6" ry="7" fill="#ffc3d2"/><ellipse cx="5" cy="-15" rx="1.6" ry="7" fill="#ffc3d2"/>
    <circle cx="0" cy="0" r="9" fill="#f6f2ea"/>
    <circle cx="-3" cy="-1" r="1.3" fill="#2b2b3a"/><circle cx="3" cy="-1" r="1.3" fill="#2b2b3a"/>
    <circle cx="0" cy="2.5" r="1.2" fill="#e88aa0"/>
    <ellipse cx="0" cy="12" rx="8" ry="6" fill="#f6f2ea"/>
  </g>
  ${sparkle(60, 40, 3.5)}${sparkle(150, 70, 3)}`,

  // The little blue night train crossing a bridge under the moon.
  rakevet: () => `
  <defs>${sky('ra', '#0f1640', '#24306c')}</defs>
  <rect width="200" height="140" fill="url(#ra-sky)"/>
  ${stars([[16, 16], [44, 30, 1], [84, 14, 1], [120, 24, 1.3], [188, 20, 1], [166, 40, 1]])}
  <path d="M164 30a14 14 0 1 1-12-16a10 10 0 1 0 12 16z" fill="#ffe1a0"/>
  <path d="M0 92q30-22 64-6t70-4 66 2v56H0z" fill="#1a2458"/>
  <path d="M0 108q40-14 90-4t110-2v38H0z" fill="#141c4a"/>
  <rect x="0" y="118" width="200" height="22" fill="#2b4f8a" opacity=".6"/>
  <path d="M0 122q25 3 50 0t50 0 50 0 50 0" stroke="#a9c8ff" stroke-width="1.5" fill="none" opacity=".6"/>
  <rect x="0" y="100" width="200" height="5" fill="#3a3366"/>
  <g stroke="#3a3366" stroke-width="3" fill="none"><path d="M20 105q20 18 40 0M60 105q20 18 40 0M100 105q20 18 40 0M140 105q20 18 40 0"/></g>
  <g>
    <rect x="34" y="78" width="40" height="20" rx="5" fill="#3f7fd6"/>
    <rect x="78" y="78" width="40" height="20" rx="5" fill="#3f7fd6"/>
    <rect x="122" y="70" width="44" height="28" rx="6" fill="#2f6cc4"/>
    <rect x="150" y="60" width="10" height="12" rx="2" fill="#2a5aa6"/>
    <path d="M166 98h10l-6-14h-4z" fill="#2a5aa6"/>
    <g fill="#ffd27a"><rect x="40" y="82" width="10" height="8" rx="2"/><rect x="58" y="82" width="10" height="8" rx="2"/><rect x="84" y="82" width="10" height="8" rx="2"/><rect x="102" y="82" width="10" height="8" rx="2"/><rect x="128" y="76" width="14" height="10" rx="2"/></g>
    <circle cx="170" cy="88" r="3" fill="#fff2b8"/>
    <path d="M74 90h4M118 90h4" stroke="#24447a" stroke-width="3"/>
    <g fill="#1b2a52"><circle cx="44" cy="99" r="4"/><circle cx="64" cy="99" r="4"/><circle cx="88" cy="99" r="4"/><circle cx="108" cy="99" r="4"/><circle cx="132" cy="99" r="4.5"/><circle cx="154" cy="99" r="4.5"/></g>
  </g>
  <g fill="#dfe6ff" opacity=".5"><circle cx="152" cy="52" r="4"/><circle cx="144" cy="44" r="5"/><circle cx="134" cy="38" r="6"/></g>`,
};

// Fallback for stories added later without a dedicated drawing:
// a crescent moon over an open book, tinted by the story number.
function fallback(num) {
  const hues = ['#2a2f78', '#1f3a6e', '#33296e', '#1d4566'];
  const top = hues[num % hues.length];
  return `
  <defs>${sky(`fb${num}`, '#121845', top)}</defs>
  <rect width="200" height="140" fill="url(#fb${num}-sky)"/>
  ${stars([[24, 20], [50, 44, 1], [160, 22], [176, 52, 1], [140, 14, 1]])}
  <path d="M112 32a24 24 0 1 1-22-28a18 18 0 1 0 22 28z" fill="#ffe1a0" transform="translate(6 12)"/>
  <path d="M100 118q-26-10-52-4V82q26-6 52 4z" fill="#f4efe6"/><path d="M100 118q26-10 52-4V82q-26-6-52 4z" fill="#e8e1d4"/>
  <path d="M100 86v32" stroke="#c9bfae" stroke-width="2"/>`;
}

export function illustration(slug, num = 0, label = '') {
  const body = (ART[slug] || (() => fallback(num)))();
  return `<svg class="art" viewBox="0 0 200 140" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}
