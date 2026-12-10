// Inline SVG UI icons (no icon fonts, no CDNs). All use currentColor.
const svg = (body, { size = 24, fill = 'none', sw = 2.2 } = {}) =>
  `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

export const icons = {
  play: (s) => svg('<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor" stroke="none"/>', { size: s }),
  pause: (s) => svg('<rect x="6.5" y="5" width="4" height="14" rx="1.4" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1.4" fill="currentColor" stroke="none"/>', { size: s }),
  back10: (s) => svg('<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 4v4h4"/><text x="12.3" y="15.6" text-anchor="middle" font-size="7.4" font-weight="800" fill="currentColor" stroke="none" font-family="Rubik,sans-serif">10</text>', { size: s, sw: 2 }),
  fwd10: (s) => svg('<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5"/><path d="M20 4v4h-4"/><text x="11.7" y="15.6" text-anchor="middle" font-size="7.4" font-weight="800" fill="currentColor" stroke="none" font-family="Rubik,sans-serif">10</text>', { size: s, sw: 2 }),
  // Media controls keep the standard left-to-right layout, as in common Hebrew media apps.
  prevStory: (s) => svg('<path d="M6.5 6v12"/><path d="M18 6.6v10.8a.8.8 0 0 1-1.2.7L8.6 12.7a.8.8 0 0 1 0-1.4l8.2-5.4a.8.8 0 0 1 1.2.7z" fill="currentColor" stroke="none"/>', { size: s }),
  nextStory: (s) => svg('<path d="M17.5 6v12"/><path d="M6 6.6v10.8a.8.8 0 0 0 1.2.7l8.2-5.4a.8.8 0 0 0 0-1.4L7.2 5.9A.8.8 0 0 0 6 6.6z" fill="currentColor" stroke="none"/>', { size: s }),
  heart: (s) => svg('<path d="M12 20s-7.5-4.6-9.2-9.3C1.6 7.4 3.6 4.5 6.8 4.5c2 0 3.4 1.1 4.2 2.4h2c.8-1.3 2.2-2.4 4.2-2.4 3.2 0 5.2 2.9 4 6.2C19.5 15.4 12 20 12 20z"/>', { size: s }),
  heartFull: (s) => svg('<path d="M12 20s-7.5-4.6-9.2-9.3C1.6 7.4 3.6 4.5 6.8 4.5c2 0 3.4 1.1 4.2 2.4h2c.8-1.3 2.2-2.4 4.2-2.4 3.2 0 5.2 2.9 4 6.2C19.5 15.4 12 20 12 20z" fill="currentColor"/>', { size: s }),
  help: (s) => svg('<circle cx="12" cy="12" r="9.2"/><path d="M9.4 9.3a2.7 2.7 0 0 1 5.2 1c0 1.8-2.6 2.3-2.6 3.9"/><circle cx="12" cy="17.3" r=".6" fill="currentColor"/>', { size: s }),
  // "Back" in RTL points right.
  back: (s) => svg('<path d="M9 5l7 7-7 7"/>', { size: s, sw: 2.6 }),
  close: (s) => svg('<path d="M6 6l12 12M18 6L6 18"/>', { size: s, sw: 2.6 }),
  moon: (s) => svg('<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z" fill="currentColor" stroke="none"/>', { size: s }),
  timer: (s) => svg('<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.6 1.6M9.5 2.8h5"/>', { size: s }),
  autoplay: (s) => svg('<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.7"/><path d="M20 4v4.7h-4.7"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.3"/><path d="M4 20v-4.7h4.7"/>', { size: s, sw: 2 }),
  speed: (s) => svg('<path d="M4.5 16.5a8 8 0 1 1 15 0"/><path d="M12 13l4-4.5"/><circle cx="12" cy="13" r="1.4" fill="currentColor"/>', { size: s }),
  book: (s) => svg('<path d="M12 6.5C10 5 7 4.6 3.5 5v13c3.5-.4 6.5 0 8.5 1.5 2-1.5 5-1.9 8.5-1.5V5C17 4.6 14 5 12 6.5z"/><path d="M12 6.5v13"/>', { size: s }),
  download: (s) => svg('<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>', { size: s }),
  check: (s) => svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', { size: s, sw: 2.8 }),
  refresh: (s) => svg('<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4.5h-4.5"/>', { size: s }),
  android: (s) => svg('<path d="M7 9.5h10v7.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 17z" fill="currentColor" stroke="none"/><path d="M7 8.5a5 5 0 0 1 10 0z" fill="currentColor" stroke="none"/><path d="M8.5 3.5l1.3 2M15.5 3.5l-1.3 2M4.5 10.5v5M19.5 10.5v5M10 18.5v2.5M14 18.5v2.5"/>', { size: s, sw: 1.8 }),
  windows: (s) => svg('<path d="M3.5 5.6l7-1v7h-7zM12 4.4l8.5-1.2v8.3H12zM3.5 12.9h7v7l-7-1zM12 12.9h8.5v8.2L12 19.9z" fill="currentColor" stroke="none"/>', { size: s }),
  linux: (s) => svg('<path d="M12 3c-2.2 0-3.3 1.8-3.3 4.2 0 1.6.4 2.4-.6 4C7 13 5.8 14.6 6.2 17c.3 1.6 1.8 2.6 3 2.4.9-.1 1.6.6 2.8.6s1.9-.7 2.8-.6c1.2.2 2.7-.8 3-2.4.4-2.4-.8-4-1.9-5.8-1-1.6-.6-2.4-.6-4C15.3 4.8 14.2 3 12 3z" fill="currentColor" stroke="none"/><circle cx="10.6" cy="7.4" r=".9" fill="#0b1030" stroke="none"/><circle cx="13.4" cy="7.4" r=".9" fill="#0b1030" stroke="none"/><path d="M10.8 9.4h2.4l-1.2 1.2z" fill="#ffc85c" stroke="none"/>', { size: s }),
  globe: (s) => svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>', { size: s, sw: 1.9 }),
};

// Brand mark: crescent moon embracing a small open book (same drawing as the app icon).
export function logo(size = 40) {
  return `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <defs><linearGradient id="logo-m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe6a6"/><stop offset="1" stop-color="#ffc35a"/></linearGradient></defs>
    <path d="M44.5 46.5A21 21 0 1 1 30.2 9.6 16.4 16.4 0 0 0 44.5 46.5z" fill="url(#logo-m)"/>
    <path d="M33 50.5c-3.3-2.3-7.4-3-12-2.4V36.6c4.6-.6 8.7.1 12 2.4 3.3-2.3 7.4-3 12-2.4v11.5c-4.6-.6-8.7.1-12 2.4z" fill="#f7f2ea" stroke="#0e1440" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M33 39v11.5" stroke="#0e1440" stroke-width="1.6"/>
    <circle cx="50" cy="16" r="1.8" fill="#fff4cf"/><circle cx="55" cy="26" r="1.2" fill="#fff4cf"/>
  </svg>`;
}
