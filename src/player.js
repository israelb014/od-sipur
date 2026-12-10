// Audio engine: one <audio> element, sentence tracking, sleep timer with fade,
// resume positions, auto-continue and media-session integration
// (Media Session API on web/Electron, native foreground service on Android).
import { NativeMedia as NativeMediaSession } from './native-media.js';
import { store } from './storage.js';
import { isNative } from './platform.js';

const FADE_SECONDS = 8;
export const SPEEDS = [0.8, 1, 1.2];
export const TIMER_OPTIONS = ['off', 'end', 10, 20, 30];

class Emitter {
  constructor() { this.handlers = {}; }
  on(ev, fn) { (this.handlers[ev] ||= new Set()).add(fn); return () => this.handlers[ev].delete(fn); }
  emit(ev, data) { this.handlers[ev]?.forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } }); }
}

export class Player extends Emitter {
  constructor(stories) {
    super();
    this.stories = stories;
    this.story = null;
    this.sentence = -1;
    this.timer = { mode: 'off', deadline: 0 };
    this.fadeVolume = 1;
    this.lastSave = 0;
    this.raf = 0;
    this.artwork = null;

    const a = new Audio();
    a.preload = 'auto';
    a.setAttribute('playsinline', '');
    this.audio = a;
    a.addEventListener('play', () => this.onPlayState());
    a.addEventListener('pause', () => this.onPlayState());
    a.addEventListener('timeupdate', () => this.tick());
    a.addEventListener('ratechange', () => this.updatePosition());
    a.addEventListener('loadedmetadata', () => { this.updatePosition(); this.emit('time', this.snapshot()); });
    a.addEventListener('ended', () => this.onEnded());
    a.addEventListener('waiting', () => this.emit('loading', true));
    a.addEventListener('playing', () => this.emit('loading', false));
    a.addEventListener('error', () => this.emit('error', a.error));

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') this.save(true);
      else this.loop();
    });
    window.addEventListener('pagehide', () => this.save(true));

    this.setupMediaSession();
    if (isNative) this.prepareArtwork();
  }

  get playing() { return !this.audio.paused && !this.audio.ended; }
  get duration() { return this.audio.duration && isFinite(this.audio.duration) ? this.audio.duration : (this.story?.duration || 0); }
  get time() { return this.audio.currentTime || 0; }

  snapshot() {
    return { time: this.time, duration: this.duration, playing: this.playing, sentence: this.sentence, story: this.story };
  }

  /** Load a story. Resumes from the saved position unless startAt is given. */
  load(story, { startAt = null, autoplay = false } = {}) {
    if (this.story && this.story.id !== story.id) this.save(true);
    const same = this.story?.id === story.id;
    this.story = story;
    store.setLast(story.id);
    if (!same) {
      this.sentence = -1;
      this.audio.src = story.audio;
      this.audio.playbackRate = store.settings.speed || 1;
      this.audio.defaultPlaybackRate = store.settings.speed || 1;
    }
    const pos = startAt != null ? startAt : same ? this.time : store.resumePos(story.id);
    const apply = () => {
      try { this.audio.currentTime = pos; } catch { /* not seekable yet */ }
      this.tick(true);
    };
    if (this.audio.readyState >= 1) apply();
    else this.audio.addEventListener('loadedmetadata', apply, { once: true });
    this.updateMetadata();
    this.emit('story', story);
    this.tick(true);
    if (autoplay) this.play();
  }

  async play() {
    if (!this.story) return;
    if (this.audio.ended) this.audio.currentTime = 0;
    this.audio.playbackRate = store.settings.speed || 1;
    try {
      await this.audio.play();
    } catch (e) {
      if (e?.name !== 'AbortError') this.emit('error', e);
    }
  }

  pause() { this.audio.pause(); }
  toggle() { this.playing ? this.pause() : this.play(); }

  seekBy(delta) { this.seekTo(this.time + delta); }
  seekTo(t) {
    if (!this.story) return;
    const d = this.duration || 0;
    this.audio.currentTime = Math.max(0, d ? Math.min(t, d - 0.05) : t);
    this.tick(true);
    this.updatePosition();
  }
  seekToSentence(i) {
    const t = this.story?.timings?.[i];
    if (t) this.seekTo(Math.max(0, t.start - 0.05));
  }

  setSpeed(speed) {
    store.setSetting('speed', speed);
    this.audio.playbackRate = speed;
    this.audio.defaultPlaybackRate = speed;
    this.emit('speed', speed);
  }

  // ---- sleep timer ----------------------------------------------------
  setTimer(mode) {
    this.timer = { mode, deadline: typeof mode === 'number' ? Date.now() + mode * 60000 : 0 };
    this.setFade(1);
    this.emit('timer', this.timerInfo());
  }

  timerInfo() {
    const { mode, deadline } = this.timer;
    let remaining = null;
    if (typeof mode === 'number') remaining = Math.max(0, (deadline - Date.now()) / 1000);
    else if (mode === 'end') remaining = Math.max(0, (this.duration - this.time) / (this.audio.playbackRate || 1));
    return { mode, remaining };
  }

  setFade(v) {
    this.fadeVolume = v;
    this.audio.volume = Math.max(0, Math.min(1, v));
  }

  checkTimer() {
    const { mode } = this.timer;
    if (mode === 'off') return;
    const { remaining } = this.timerInfo();
    if (typeof mode === 'number') {
      if (remaining <= 0) {
        this.pause();
        this.setTimer('off');
        this.emit('slept');
        return;
      }
    }
    if (this.playing && remaining <= FADE_SECONDS) this.setFade(remaining / FADE_SECONDS);
    else if (this.fadeVolume !== 1) this.setFade(1);
  }

  // ---- ticking ----------------------------------------------------------
  loop() {
    cancelAnimationFrame(this.raf);
    if (!this.playing || document.visibilityState !== 'visible') return;
    const step = () => {
      this.tick();
      if (this.playing && document.visibilityState === 'visible') this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  tick(force = false) {
    if (!this.story) return;
    const t = this.time;
    const timings = this.story.timings || [];
    let idx = -1;
    let lo = 0;
    let hi = timings.length - 1;
    // Last sentence whose start <= t (the highlight stays on during the pause that follows it).
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (timings[mid].start <= t + 0.02) { idx = mid; lo = mid + 1; } else hi = mid - 1;
    }
    if (idx !== this.sentence || force) {
      this.sentence = idx;
      this.emit('sentence', idx);
    }
    this.checkTimer();
    this.emit('time', this.snapshot());
    if (this.timer.mode !== 'off') this.emit('timer', this.timerInfo());
    this.save();
  }

  save(force = false) {
    if (!this.story) return;
    const now = Date.now();
    if (!force && now - this.lastSave < 2500) return;
    this.lastSave = now;
    const d = this.duration;
    if (d && this.time > 0) store.setProgress(this.story.id, this.time, d);
  }

  onPlayState() {
    if (this.playing) this.loop();
    this.save(true);
    this.emit('state', this.playing);
    this.updatePlaybackState();
  }

  onEnded() {
    const finished = this.story;
    store.clearProgress(finished.id);
    this.setFade(1);
    const timerStops = this.timer.mode === 'end';
    if (timerStops) {
      this.setTimer('off');
      this.emit('slept');
    }
    this.emit('ended', finished);
    if (!timerStops && store.settings.autoContinue) {
      const next = this.neighbour(1);
      if (next) {
        this.load(next, { startAt: 0, autoplay: true });
        return;
      }
    }
    this.updatePlaybackState();
  }

  neighbour(dir) {
    if (!this.story) return null;
    const i = this.stories.findIndex((s) => s.id === this.story.id);
    return this.stories[i + dir] || null;
  }

  // ---- media session --------------------------------------------------
  async prepareArtwork() {
    // Native notification artwork must be a data URL (the app's localhost origin is not fetchable natively).
    try {
      const res = await fetch('icons/icon-512.png');
      const blob = await res.blob();
      this.artwork = await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.onerror = () => resolve(null);
        r.readAsDataURL(blob);
      });
    } catch {
      this.artwork = null;
    }
  }

  setupMediaSession() {
    const handlers = {
      play: () => this.play(),
      pause: () => this.pause(),
      seekbackward: (d) => this.seekBy(-(d?.seekOffset || 10)),
      seekforward: (d) => this.seekBy(d?.seekOffset || 10),
      previoustrack: () => this.emit('request-neighbour', -1),
      nexttrack: () => this.emit('request-neighbour', 1),
      seekto: (d) => { if (d && d.seekTime != null) this.seekTo(d.seekTime); },
      stop: () => this.pause(),
    };
    if (isNative) {
      NativeMediaSession.addListener('action', (d) => handlers[d?.action]?.(d));
    } else if ('mediaSession' in navigator) {
      for (const [action, fn] of Object.entries(handlers)) {
        try { navigator.mediaSession.setActionHandler(action, fn); } catch { /* unsupported action */ }
      }
    }
  }

  updateMetadata() {
    if (!this.story) return;
    const meta = {
      title: this.story.title,
      artist: 'עוד סיפור',
      album: 'סיפורי לילה טוב',
    };
    if (isNative) {
      NativeMediaSession.setMetadata({ ...meta, artwork: this.artwork ? [{ src: this.artwork, sizes: '512x512', type: 'image/png' }] : [] }).catch(() => {});
    } else if ('mediaSession' in navigator && 'MediaMetadata' in window) {
      const base = new URL('icons/', document.baseURI).href;
      navigator.mediaSession.metadata = new window.MediaMetadata({
        ...meta,
        artwork: [
          { src: `${base}icon-192.png`, sizes: '192x192', type: 'image/png' },
          { src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png' },
        ],
      });
    }
  }

  updatePlaybackState() {
    const state = this.story ? (this.playing ? 'playing' : 'paused') : 'none';
    if (isNative) {
      this.updateMetadata();
      NativeMediaSession.setPlaybackState({ playbackState: state }).catch(() => {});
    } else if ('mediaSession' in navigator) {
      navigator.mediaSession.playbackState = state;
    }
    this.updatePosition();
  }

  updatePosition() {
    const d = this.duration;
    if (!d || !isFinite(d)) return;
    const pos = { duration: d, position: Math.min(this.time, d), playbackRate: this.audio.playbackRate || 1 };
    if (isNative) NativeMediaSession.setPositionState(pos).catch(() => {});
    else if ('mediaSession' in navigator && navigator.mediaSession.setPositionState) {
      try { navigator.mediaSession.setPositionState(pos); } catch { /* ignore */ }
    }
  }
}

export function formatTime(sec) {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatMinutes(sec) {
  const m = Math.max(1, Math.round(sec / 60));
  return m === 1 ? 'דקה' : m === 2 ? 'שתי דקות' : `${m} דקות`;
}
