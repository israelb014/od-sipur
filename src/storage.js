// Small localStorage wrapper. Every access is guarded: private mode,
// disabled storage or quota errors must never break playback.
const PREFIX = 'odsipur:';

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage unavailable: keep working in memory */
  }
}

const state = {
  favorites: new Set(read('favorites', [])),
  progress: read('progress', {}), // id -> { pos, dur, at }
  settings: { speed: 1, autoContinue: false, ...read('settings', {}) },
  last: read('last', null), // id of the last story played
};

export const store = {
  isFavorite: (id) => state.favorites.has(id),
  toggleFavorite(id) {
    if (state.favorites.has(id)) state.favorites.delete(id);
    else state.favorites.add(id);
    write('favorites', [...state.favorites]);
    return state.favorites.has(id);
  },
  favorites: () => [...state.favorites],

  getProgress: (id) => state.progress[id] || null,
  setProgress(id, pos, dur) {
    state.progress[id] = { pos: Math.round(pos * 10) / 10, dur, at: Date.now() };
    write('progress', state.progress);
  },
  clearProgress(id) {
    delete state.progress[id];
    write('progress', state.progress);
  },
  /** Position worth resuming from (not at the very start or very end). */
  resumePos(id) {
    const p = state.progress[id];
    if (!p || !p.dur) return 0;
    if (p.pos < 4 || p.pos > p.dur - 6) return 0;
    return p.pos;
  },

  get settings() {
    return state.settings;
  },
  setSetting(key, value) {
    state.settings[key] = value;
    write('settings', state.settings);
  },

  get last() {
    return state.last;
  },
  setLast(id) {
    state.last = id;
    write('last', id);
  },
};
