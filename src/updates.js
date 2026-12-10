// Update detection for every platform:
//  - Web/PWA: service worker update -> "יש גרסה חדשה — רענן"
//  - Electron: electron-updater downloads in background -> "גרסה חדשה מוכנה — הפעל מחדש"
//  - Android: GitHub latest release is newer -> banner with APK download button
import { icons } from './icons.js';
import { isElectron, isNative, isWeb, REPO, compareVersions, openExternal } from './platform.js';

const VERSION = __APP_VERSION__;

function banner(text, buttonLabel, onClick) {
  const slot = document.getElementById('banner');
  slot.innerHTML = `
    <div class="banner-inner" role="status">
      <span class="banner-icon">${icons.refresh(22)}</span>
      <span class="banner-text">${text}</span>
      <button type="button" class="banner-btn">${buttonLabel}</button>
      <button type="button" class="banner-close" aria-label="סגירה">${icons.close(20)}</button>
    </div>`;
  slot.hidden = false;
  slot.querySelector('.banner-btn').onclick = onClick;
  slot.querySelector('.banner-close').onclick = () => { slot.hidden = true; };
}

function initServiceWorker() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  if (import.meta.env.DEV) return;
  // Reload only when the user asked for the update. The very first install also
  // fires controllerchange (clients.claim) and must not interrupt a story.
  let userAskedUpdate = false;
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!userAskedUpdate || refreshing) return;
    refreshing = true;
    location.reload();
  });
  const offer = (worker) => {
    banner('יש גרסה חדשה — רענן', 'רענון', () => {
      userAskedUpdate = true;
      worker.postMessage({ type: 'SKIP_WAITING' });
    });
  };
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
        });
      });
      // Check again whenever the app comes back to the foreground, and hourly.
      const check = () => reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
      setInterval(check, 60 * 60 * 1000);
    } catch (e) {
      console.warn('SW registration failed', e);
    }
  });
}

function initElectron() {
  window.odSipur.onUpdateReady((info) => {
    banner(`גרסה חדשה מוכנה — הפעל מחדש${info?.version ? ` (${info.version})` : ''}`, 'הפעלה מחדש', () => window.odSipur.restartToUpdate());
  });
}

async function initAndroid() {
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    });
    if (!res.ok) return;
    const rel = await res.json();
    const latest = String(rel.tag_name || '').replace(/^v/, '');
    if (!latest || compareVersions(latest, VERSION) <= 0) return;
    const apk = (rel.assets || []).find((a) => /\.apk$/i.test(a.name));
    const url = apk ? apk.browser_download_url : rel.html_url;
    banner(`יש גרסה חדשה (${latest})`, 'להורדה', () => openExternal(url));
  } catch {
    /* offline: try next launch */
  }
}

export function initUpdates() {
  if (isElectron) initElectron();
  else if (isNative) initAndroid();
  else if (isWeb) initServiceWorker();
}
