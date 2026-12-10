import '@fontsource/rubik/hebrew-400.css';
import '@fontsource/rubik/latin-400.css';
import '@fontsource/rubik/hebrew-500.css';
import '@fontsource/rubik/latin-500.css';
import '@fontsource/rubik/hebrew-700.css';
import '@fontsource/rubik/latin-700.css';
import '@fontsource/rubik/hebrew-800.css';
import '@fontsource/rubik/latin-800.css';
import './style.css';

import stories from 'virtual:stories';
import { icons, logo } from './icons.js';
import { illustration } from './illustrations.js';
import { store } from './storage.js';
import { Player, SPEEDS, TIMER_OPTIONS, formatTime } from './player.js';
import { openExternal, DOWNLOAD_PAGE, isNative, isElectron } from './platform.js';
import { initUpdates } from './updates.js';

const VERSION = __APP_VERSION__;
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const player = new Player(stories);
const view = $('#view');
let cleanup = [];
let libraryFilter = 'all';

// ---------- background sky ------------------------------------------------
(function makeStars() {
  const box = $('#stars');
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  let html = '';
  for (let i = 0; i < 28; i++) {
    const size = 1 + rnd() * 2.2;
    html += `<span style="top:${(rnd() * 70).toFixed(1)}%;left:${(rnd() * 100).toFixed(1)}%;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;animation-delay:${(rnd() * 6).toFixed(1)}s;animation-duration:${(4 + rnd() * 5).toFixed(1)}s"></span>`;
  }
  box.innerHTML = html;
})();

// ---------- small UI helpers ---------------------------------------------
function ring(fraction, size = 34, stroke = 4, cls = 'ring') {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(1, fraction)));
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-track" stroke-width="${stroke}" fill="none"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-fill" stroke-width="${stroke}" fill="none"
      stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
  </svg>`;
}

function progressFraction(id) {
  const pos = store.resumePos(id);
  const p = store.getProgress(id);
  return pos && p?.dur ? pos / p.dur : 0;
}

let toastTimer = 0;
export function toast(html, { action, actionLabel, ms = 5000 } = {}) {
  const el = $('#toast');
  el.innerHTML = `<span>${html}</span>${action ? `<button class="toast-btn" type="button">${esc(actionLabel)}</button>` : ''}`;
  el.classList.add('show');
  if (action) $('.toast-btn', el).onclick = () => { action(); el.classList.remove('show'); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

// ---------- router ---------------------------------------------------------
function route() {
  cleanup.forEach((fn) => fn());
  cleanup = [];
  document.body.classList.remove('night');
  const hash = location.hash.replace(/^#\/?/, '').split('?')[0];
  const [page, arg] = hash.split('/');
  if (page === 'story' && stories.find((s) => s.id === arg)) renderPlayer(stories.find((s) => s.id === arg));
  else if (page === 'help') renderHelp();
  else renderLibrary();
  window.scrollTo(0, 0);
  view.focus({ preventScroll: true });
}

function go(path) {
  if (location.hash === `#/${path}`) route();
  else location.hash = `/${path}`;
}

window.addEventListener('hashchange', route);

// ---------- library ----------------------------------------------------------
function storyCard(s, i) {
  const fav = store.isFavorite(s.id);
  const frac = progressFraction(s.id);
  return `<article class="card" style="--i:${i}" data-id="${s.id}">
    <button class="card-open" type="button" aria-label="להשמיע את ${esc(s.title)}">
      <div class="card-art">${illustration(s.slug, s.num, '')}</div>
      <div class="card-body">
        <h3 class="card-title">${esc(s.title)}</h3>
        <div class="card-meta">
          <span class="dur">${icons.timer(18)}${formatTime(s.duration)} דק׳</span>
          ${frac ? `<span class="partial" title="נשמע חלקית">${ring(frac, 30, 4)}<span class="sr">נשמע ${Math.round(frac * 100)}%</span></span>` : ''}
        </div>
      </div>
      <span class="card-play" aria-hidden="true">${icons.play(26)}</span>
    </button>
    <button class="fav-btn ${fav ? 'on' : ''}" type="button" aria-pressed="${fav}" aria-label="${fav ? 'הסרה מהמועדפים' : 'הוספה למועדפים'}">
      ${fav ? icons.heartFull(24) : icons.heart(24)}
    </button>
  </article>`;
}

function renderLibrary() {
  document.title = 'עוד סיפור';
  const lastId = store.last;
  const last = lastId && stories.find((s) => s.id === lastId);
  const resume = last && store.resumePos(last.id) ? last : null;
  const list = libraryFilter === 'fav' ? stories.filter((s) => store.isFavorite(s.id)) : stories;

  view.innerHTML = `
  <header class="topbar lib-top">
    <div class="brand">${logo(46)}<div><h1>עוד סיפור</h1><p>סיפורים לפני השינה</p></div></div>
    <button class="icon-btn" type="button" data-act="help" aria-label="עזרה">${icons.help(28)}<span class="lbl">עזרה</span></button>
  </header>

  ${resume ? `
  <button class="resume" type="button" data-act="resume">
    <span class="resume-ring">${ring(progressFraction(resume.id), 60, 5)}<span class="resume-play">${icons.play(24)}</span></span>
    <span class="resume-text"><span class="resume-kicker">המשך מאיפה שעצרנו</span><span class="resume-title">${esc(resume.title)}</span></span>
  </button>` : ''}

  <div class="tabs" role="tablist" aria-label="סינון סיפורים">
    <button role="tab" type="button" data-filter="all" aria-selected="${libraryFilter === 'all'}">${icons.book(20)}כל הסיפורים</button>
    <button role="tab" type="button" data-filter="fav" aria-selected="${libraryFilter === 'fav'}">${icons.heartFull(20)}מועדפים</button>
  </div>

  ${list.length ? `<section class="grid" aria-label="סיפורים">${list.map(storyCard).join('')}</section>`
    : `<div class="empty">${icons.heart(40)}<p>עוד אין מועדפים.</p><p class="muted">הקישו על הלב שעל סיפור כדי לשמור אותו כאן.</p></div>`}
  <footer class="foot muted">גרסה ${VERSION}</footer>`;

  view.onclick = (e) => {
    const fav = e.target.closest('.fav-btn');
    if (fav) {
      const id = fav.closest('.card').dataset.id;
      const on = store.toggleFavorite(id);
      if (libraryFilter === 'fav' && !on) return renderLibrary();
      fav.classList.toggle('on', on);
      fav.setAttribute('aria-pressed', on);
      fav.setAttribute('aria-label', on ? 'הסרה מהמועדפים' : 'הוספה למועדפים');
      fav.innerHTML = on ? icons.heartFull(24) : icons.heart(24);
      return;
    }
    const open = e.target.closest('.card-open');
    if (open) return go(`story/${open.closest('.card').dataset.id}?play`);
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'help') return go('help');
    if (act === 'resume') return go(`story/${resume.id}?play`);
    const tab = e.target.closest('[data-filter]');
    if (tab) { libraryFilter = tab.dataset.filter; renderLibrary(); }
  };
}

// ---------- player -----------------------------------------------------------
function storyText(s) {
  let html = '';
  let i = 1;
  for (const p of s.paragraphs) {
    html += '<p>' + p.map((sent) => `<span class="sent" data-i="${i++}">${esc(sent)}</span>`).join(' ') + '</p>';
  }
  return html;
}

function speedLabel(v) {
  return `${v === 1 ? 'רגיל' : v < 1 ? 'לאט' : 'מהר'} <bdi dir="ltr">${v}×</bdi>`;
}

function timerLabel(info) {
  if (info.mode === 'off') return 'כבוי';
  if (info.mode === 'end') return 'בסוף הסיפור';
  return `עוד ${formatTime(info.remaining)}`;
}

function renderPlayer(s) {
  const autoplay = location.hash.includes('?play') || false;
  // Normalise the URL so a refresh doesn't auto-start.
  if (autoplay) history.replaceState(null, '', `#/story/${s.id}`);
  document.title = `${s.title} · עוד סיפור`;
  const idx = stories.indexOf(s);
  const RING = 2 * Math.PI * 47;
  const fav = store.isFavorite(s.id);

  view.innerHTML = `
  <div class="player">
    <header class="topbar player-top">
      <button class="icon-btn" type="button" data-act="back" aria-label="חזרה לספרייה">${icons.back(28)}<span class="lbl">ספרייה</span></button>
      <div class="top-actions">
        <button class="icon-btn fav-top ${fav ? 'on' : ''}" type="button" data-act="fav" aria-pressed="${fav}" aria-label="מועדף">${fav ? icons.heartFull(26) : icons.heart(26)}<span class="lbl">מועדף</span></button>
        <button class="icon-btn" type="button" data-act="night" aria-label="מצב לילה">${icons.moon(26)}<span class="lbl">מצב לילה</span></button>
        <button class="icon-btn" type="button" data-act="help" aria-label="עזרה">${icons.help(26)}<span class="lbl">עזרה</span></button>
      </div>
    </header>

    <div class="stage">
      <article class="story-scroll" id="story-scroll" tabindex="-1">
        <div class="story-head">
          <div class="story-art">${illustration(s.slug, s.num, s.title)}</div>
          <h1 class="story-title"><span class="sent" data-i="0">${esc(s.title)}</span></h1>
        </div>
        <div class="story-text" id="story-text">${storyText(s)}</div>
        <div class="story-end muted">${icons.moon(18)} לילה טוב</div>
      </article>

      <section class="dock" aria-label="נגן">
        <div class="seek">
          <input type="range" id="seek" min="0" max="${s.duration.toFixed(2)}" step="0.1" value="0" aria-label="מיקום בסיפור">
          <div class="times"><span id="t-cur">0:00</span><span id="t-dur">${formatTime(s.duration)}</span></div>
        </div>

        <div class="controls">
          <button class="ctl" type="button" data-act="prev" aria-label="הסיפור הקודם" ${idx === 0 ? 'disabled' : ''}>${icons.prevStory(30)}</button>
          <button class="ctl" type="button" data-act="back10" aria-label="אחורה 10 שניות">${icons.back10(34)}</button>
          <button class="play" type="button" data-act="toggle" aria-label="נגן">
            <svg class="play-ring" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="47" class="ring-track"/>
              <circle cx="50" cy="50" r="47" class="ring-fill" id="play-ring" stroke-dasharray="${RING.toFixed(2)}" stroke-dashoffset="${RING.toFixed(2)}" transform="rotate(-90 50 50)"/>
            </svg>
            <span class="play-icon" id="play-icon">${icons.play(44)}</span>
          </button>
          <button class="ctl" type="button" data-act="fwd10" aria-label="קדימה 10 שניות">${icons.fwd10(34)}</button>
          <button class="ctl" type="button" data-act="next" aria-label="הסיפור הבא" ${idx === stories.length - 1 ? 'disabled' : ''}>${icons.nextStory(30)}</button>
        </div>

        <div class="options">
          <button class="chip" type="button" data-act="speed" aria-label="מהירות הקראה">
            <span class="cap">${icons.speed(18)}מהירות</span><span class="val" id="speed-val">${speedLabel(store.settings.speed || 1)}</span>
          </button>
          <button class="chip" type="button" data-act="timer" id="timer-chip" aria-label="טיימר שינה">
            <span class="cap">${icons.timer(18)}טיימר שינה</span><span class="val" id="timer-label">כבוי</span>
          </button>
          <button class="chip switch" type="button" role="switch" data-act="auto" aria-checked="${!!store.settings.autoContinue}" aria-label="המשך אוטומטית">
            <span class="cap">${icons.autoplay(18)}המשך אוטומטית</span><span class="val"><span class="knob" aria-hidden="true"></span></span>
          </button>
        </div>
      </section>
    </div>
  </div>

  <div class="night-layer" id="night" hidden>
    <div class="night-moon">${icons.moon(120)}</div>
    <button class="night-play" type="button" data-act="toggle" aria-label="נגן">${icons.play(40)}</button>
    <p class="night-hint">הקישו במסך כדי לחזור</p>
  </div>

  <div class="sheet-wrap" id="timer-sheet" hidden>
    <div class="sheet" role="dialog" aria-modal="true" aria-labelledby="timer-title">
      <h2 id="timer-title">${icons.timer(26)}טיימר שינה</h2>
      <p class="muted">הקול נחלש לאט ב־8 השניות האחרונות.</p>
      <div class="sheet-options">
        ${TIMER_OPTIONS.map((o) => `<button type="button" data-timer="${o}">${o === 'off' ? 'כבוי' : o === 'end' ? 'בסוף הסיפור' : `${o} דקות`}</button>`).join('')}
      </div>
      <button class="sheet-close" type="button" data-act="close-sheet">סגירה</button>
    </div>
  </div>`;

  const scroller = $('#story-scroll');
  const seek = $('#seek');
  const playRing = $('#play-ring');
  const sentences = [...view.querySelectorAll('.sent')];
  let userScrollUntil = 0;
  let seeking = false;

  const markScroll = () => { userScrollUntil = Date.now() + 4000; };
  scroller.addEventListener('wheel', markScroll, { passive: true });
  scroller.addEventListener('touchmove', markScroll, { passive: true });

  const setPlayIcon = (playing) => {
    $('#play-icon').innerHTML = playing ? icons.pause(44) : icons.play(44);
    $('.night-play').innerHTML = playing ? icons.pause(40) : icons.play(40);
    view.querySelectorAll('[data-act="toggle"]').forEach((b) => b.setAttribute('aria-label', playing ? 'השהיה' : 'נגן'));
    $('.play').classList.toggle('is-playing', playing);
  };

  const highlight = (i) => {
    sentences.forEach((el) => {
      const n = +el.dataset.i;
      el.classList.toggle('current', n === i);
      el.classList.toggle('done', n < i);
    });
    const cur = sentences[i];
    if (!cur || Date.now() < userScrollUntil || document.body.classList.contains('night')) return;
    const box = scroller.getBoundingClientRect();
    const r = cur.getBoundingClientRect();
    const scrollsPage = scroller.scrollHeight <= scroller.clientHeight + 2;
    if (scrollsPage) {
      // Phone layout: the page itself scrolls; keep the sentence in the upper-middle of the visible text area.
      const dockTop = $('.dock').getBoundingClientRect().top;
      const visibleBottom = Math.min(window.innerHeight, dockTop);
      if (r.top < 90 || r.bottom > visibleBottom - 30) {
        window.scrollTo({ top: window.scrollY + r.top - Math.max(90, (visibleBottom - r.height) * 0.35), behavior: reducedMotion() ? 'auto' : 'smooth' });
      }
    } else if (r.top < box.top + 40 || r.bottom > box.bottom - 40) {
      scroller.scrollTo({ top: scroller.scrollTop + (r.top - box.top) - box.height * 0.3, behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  };

  const onTime = ({ time, duration }) => {
    if (!seeking) seek.value = time;
    seek.max = duration;
    seek.style.setProperty('--p', `${duration ? (time / duration) * 100 : 0}%`);
    $('#t-cur').textContent = formatTime(time);
    $('#t-dur').textContent = formatTime(duration);
    playRing.style.strokeDashoffset = (RING * (1 - (duration ? time / duration : 0))).toFixed(2);
  };

  const onTimer = (info) => {
    $('#timer-label').textContent = timerLabel(info);
    $('#timer-chip').classList.toggle('active', info.mode !== 'off');
    view.querySelectorAll('[data-timer]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.timer) === String(info.mode)));
  };

  const setNight = (on) => {
    $('#night').hidden = !on;
    document.body.classList.toggle('night', on);
    if (!on) highlight(player.sentence);
  };

  const openSheet = (open) => {
    $('#timer-sheet').hidden = !open;
    if (open) $('#timer-sheet [aria-pressed="true"]')?.focus() || $('#timer-sheet button')?.focus();
  };

  cleanup.push(
    player.on('time', onTime),
    player.on('sentence', highlight),
    player.on('state', setPlayIcon),
    player.on('timer', onTimer),
    player.on('story', (st) => { if (st.id !== s.id) go(`story/${st.id}`); }),
    player.on('slept', () => { setPlayIcon(false); onTimer(player.timerInfo()); }),
    player.on('error', () => toast('לא הצלחנו להשמיע את הסיפור. נסו שוב.')),
    player.on('speed', (v) => { $('#speed-val').innerHTML = speedLabel(v); }),
  );

  // Load (resumes the saved position automatically).
  const resumeAt = player.story?.id === s.id ? null : store.resumePos(s.id);
  player.load(s, { autoplay });
  setPlayIcon(player.playing);
  onTime(player.snapshot());
  onTimer(player.timerInfo());
  highlight(player.sentence);
  if (resumeAt) {
    toast(`ממשיכים מאיפה שעצרנו (${formatTime(resumeAt)})`, { actionLabel: 'מההתחלה', action: () => player.seekTo(0) });
  }

  seek.addEventListener('input', () => {
    seeking = true;
    $('#t-cur').textContent = formatTime(+seek.value);
    seek.style.setProperty('--p', `${(seek.value / seek.max) * 100}%`);
  });
  seek.addEventListener('change', () => { player.seekTo(+seek.value); seeking = false; userScrollUntil = 0; });

  view.onclick = (e) => {
    if (e.target.closest('#night') && !e.target.closest('.night-play')) return setNight(false);
    if (e.target.closest('.sheet-wrap') && !e.target.closest('.sheet')) return openSheet(false);
    const tm = e.target.closest('[data-timer]');
    if (tm) {
      const v = tm.dataset.timer;
      player.setTimer(isNaN(+v) ? v : +v);
      openSheet(false);
      if (v !== 'off') toast(v === 'end' ? 'הסיפור ייעצר בסופו' : `הסיפור ייעצר בעוד ${v} דקות`);
      return;
    }
    const sent = e.target.closest('.sent');
    if (sent) { userScrollUntil = 0; player.seekToSentence(+sent.dataset.i); if (!player.playing) player.play(); return; }
    const act = e.target.closest('[data-act]')?.dataset.act;
    switch (act) {
      case 'back': return go('');
      case 'help': return go('help');
      case 'toggle': return player.toggle();
      case 'back10': return player.seekBy(-10);
      case 'fwd10': return player.seekBy(10);
      case 'prev': return switchStory(-1);
      case 'next': return switchStory(1);
      case 'night': return setNight(true);
      case 'timer': return openSheet(true);
      case 'speed': {
        const cur = store.settings.speed || 1;
        const next = SPEEDS[(SPEEDS.indexOf(cur) + 1) % SPEEDS.length];
        player.setSpeed(next);
        return toast(`מהירות הקראה: ${speedLabel(next)}`, { ms: 2000 });
      }
      case 'close-sheet': return openSheet(false);
      case 'auto': {
        const on = !store.settings.autoContinue;
        store.setSetting('autoContinue', on);
        e.target.closest('[data-act]').setAttribute('aria-checked', on);
        return toast(on ? 'בסוף הסיפור יתחיל הסיפור הבא' : 'המשך אוטומטי כבוי');
      }
      case 'fav': {
        const on = store.toggleFavorite(s.id);
        const b = e.target.closest('[data-act]');
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on);
        b.innerHTML = `${on ? icons.heartFull(26) : icons.heart(26)}<span class="lbl">מועדף</span>`;
        return;
      }
      default:
    }
  };

  const onKey = (e) => {
    if (e.target.matches('input, textarea')) return;
    if (e.code === 'Space') { e.preventDefault(); player.toggle(); }
    else if (e.key === 'ArrowLeft') player.seekBy(-10);
    else if (e.key === 'ArrowRight') player.seekBy(10);
    else if (e.key === 'Escape') { if (!$('#timer-sheet').hidden) openSheet(false); else if (document.body.classList.contains('night')) setNight(false); }
  };
  document.addEventListener('keydown', onKey);
  cleanup.push(() => document.removeEventListener('keydown', onKey));
}

function switchStory(dir) {
  const next = player.neighbour(dir);
  if (!next) return;
  const wasPlaying = player.playing;
  player.load(next, { startAt: 0, autoplay: wasPlaying });
}

player.on('request-neighbour', (dir) => switchStory(dir));

// ---------- help -------------------------------------------------------------
function renderHelp() {
  document.title = 'עזרה · עוד סיפור';
  view.innerHTML = `
  <header class="topbar">
    <button class="icon-btn" type="button" data-act="back" aria-label="חזרה">${icons.back(28)}<span class="lbl">חזרה</span></button>
    <h1 class="page-title">איך משתמשים</h1>
    <span class="spacer"></span>
  </header>
  <section class="help">
    <ol class="help-list">
      <li><span class="hi">${icons.play(26)}</span><div><b>בוחרים סיפור</b><p>מקישים על כרטיס של סיפור, והוא מתחיל להתנגן מיד.</p></div></li>
      <li><span class="hi">${icons.pause(26)}</span><div><b>עצירה והמשך</b><p>הכפתור הגדול באמצע עוצר וממשיך. החיצים עם המספר 10 מדלגים 10 שניות אחורה או קדימה.</p></div></li>
      <li><span class="hi">${icons.book(26)}</span><div><b>קוראים יחד</b><p>המשפט שמוקרא עכשיו מואר. אפשר להקיש על משפט כדי לשמוע אותו שוב.</p></div></li>
      <li><span class="hi">${icons.moon(26)}</span><div><b>מצב לילה</b><p>מחשיך את המסך כמעט לגמרי. נגיעה אחת במסך מחזירה הכל.</p></div></li>
      <li><span class="hi">${icons.timer(26)}</span><div><b>טיימר שינה</b><p>בוחרים מתי לעצור: בסוף הסיפור, או אחרי 10, 20 או 30 דקות. הקול נחלש לאט לפני העצירה.</p></div></li>
      <li><span class="hi">${icons.autoplay(26)}</span><div><b>המשך אוטומטית</b><p>כשהמתג דלוק, בסוף סיפור מתחיל הסיפור הבא.</p></div></li>
      <li><span class="hi">${icons.heart(26)}</span><div><b>מועדפים והמשך</b><p>הלב שומר סיפור במועדפים. האפליקציה זוכרת איפה עצרתם בכל סיפור.</p></div></li>
    </ol>
    ${isNative ? '<p class="note">אפשר לכבות את המסך: הסיפור ממשיך, ואפשר לעצור אותו ממסך הנעילה.</p>' : ''}
    <button class="big-link" type="button" data-act="download">${icons.download(26)}<span>הורדת האפליקציה לטלפון ולמחשב</span></button>
    <p class="foot muted">עוד סיפור · גרסה ${VERSION}${isElectron ? ' · מחשב' : isNative ? ' · אנדרואיד' : ''}</p>
  </section>`;
  view.onclick = (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'back') history.length > 1 ? history.back() : go('');
    if (act === 'download') openExternal(DOWNLOAD_PAGE);
  };
}

// ---------- boot -------------------------------------------------------------
route();
initUpdates({ toastFn: toast });
