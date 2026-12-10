import '@fontsource/rubik/hebrew-400.css';
import '@fontsource/rubik/latin-400.css';
import '@fontsource/rubik/hebrew-700.css';
import '@fontsource/rubik/latin-700.css';
import '@fontsource/rubik/hebrew-800.css';
import '@fontsource/rubik/latin-800.css';
import './style.css';
import './download.css';
import { icons, logo } from './icons.js';

const REPO = 'israelb014/od-sipur';
const RELEASES = `https://github.com/${REPO}/releases/latest`;
const root = document.getElementById('dl');

(function makeStars() {
  const box = document.getElementById('stars');
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  box.innerHTML = Array.from({ length: 24 }, () => {
    const s = (1 + rnd() * 2).toFixed(1);
    return `<span style="top:${(rnd() * 70).toFixed(1)}%;left:${(rnd() * 100).toFixed(1)}%;width:${s}px;height:${s}px;animation-delay:${(rnd() * 6).toFixed(1)}s"></span>`;
  }).join('');
})();

const PLATFORMS = [
  { key: 'android', label: 'אנדרואיד', sub: 'טלפון וטאבלט', icon: icons.android, match: (n) => /\.apk$/i.test(n) },
  { key: 'windows', label: 'Windows', sub: 'מחשב', icon: icons.windows, match: (n) => /\.exe$/i.test(n) && !/\.blockmap$/i.test(n) },
  { key: 'linux', label: 'Linux', sub: 'AppImage', icon: icons.linux, match: (n) => /\.AppImage$/i.test(n) },
];

function guess() {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'android';
  if (/Windows/i.test(ua)) return 'windows';
  if (/Linux/i.test(ua) && !/Android/i.test(ua)) return 'linux';
  return null;
}

function sizeMB(bytes) {
  return bytes ? `<bdi dir="ltr">${(bytes / 1048576).toFixed(0)} MB</bdi>` : '';
}

function render(release, error) {
  const mine = guess();
  const version = release ? String(release.tag_name).replace(/^v/, '') : '';
  const assets = release?.assets || [];
  root.innerHTML = `
  <header class="dl-hero">
    ${logo(96)}
    <h1>עוד סיפור</h1>
    <p class="dl-lead">סיפורי לילה טוב מקוריים בעברית, מוקראים בקול רך ורגוע.</p>
    <p class="dl-ver">${version ? `גרסה ${version}` : error ? '' : 'בודקים את הגרסה האחרונה…'}</p>
  </header>
  <section class="dl-grid" aria-label="הורדות">
    ${PLATFORMS.map((p) => {
      const a = assets.find((x) => p.match(x.name));
      const href = a ? a.browser_download_url : RELEASES;
      return `<a class="dl-btn ${p.key === mine ? 'mine' : ''}" href="${href}" ${a ? 'download' : ''} rel="noopener">
        <span class="dl-ic">${p.icon(34)}</span>
        <span class="dl-txt"><b>${p.label}</b><span>${p.sub}${a ? ` · ${sizeMB(a.size)}` : ''}</span></span>
        <span class="dl-go">${icons.download(26)}</span>
      </a>`;
    }).join('')}
    <a class="dl-btn web" href="./">
      <span class="dl-ic">${icons.globe(34)}</span>
      <span class="dl-txt"><b>פתח בדפדפן</b><span>בלי התקנה, עובד גם בלי אינטרנט</span></span>
      <span class="dl-go">${icons.play(24)}</span>
    </a>
  </section>
  <section class="dl-notes">
    <div class="dl-note"><b>${icons.android(22)} התקנה באנדרואיד</b>
      <p>אחרי ההורדה פותחים את הקובץ. אם הטלפון שואל, מאשרים "אפשר התקנה ממקורות לא ידועים" ואז "התקנה".</p></div>
    <div class="dl-note"><b>${icons.windows(22)} התקנה ב־Windows</b>
      <p>פותחים את קובץ ההתקנה. אם מופיעה אזהרה כחולה, לוחצים "מידע נוסף" ואז "הפעל בכל זאת".</p></div>
    <div class="dl-note"><b>${icons.linux(22)} הפעלה ב־Linux</b>
      <p>מסמנים את הקובץ כקובץ הפעלה (מאפיינים, הרשאות) ומפעילים אותו בלחיצה כפולה.</p></div>
  </section>
  ${error ? `<p class="dl-err">לא הצלחנו לטעון את רשימת הקבצים. אפשר להוריד ישירות מ<a href="${RELEASES}">דף הגרסאות</a>.</p>` : ''}
  <footer class="foot muted">האפליקציה מתעדכנת לבד כשיוצאת גרסה חדשה.</footer>`;
}

render(null, false);
fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
  .then((rel) => render(rel, false))
  .catch(() => render(null, true));
