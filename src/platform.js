// Runtime platform detection and small cross-platform helpers.
export const isElectron = typeof window !== 'undefined' && !!window.odSipur?.isElectron;
export const isNative = typeof window !== 'undefined' && !!window.Capacitor?.isNativePlatform?.();
export const isAndroid = isNative && window.Capacitor.getPlatform() === 'android';
export const isWeb = !isElectron && !isNative;

export const REPO = 'israelb014/od-sipur';
export const SITE = 'https://israelb014.github.io/od-sipur/';
export const DOWNLOAD_PAGE = `${SITE}download.html`;

export function openExternal(url) {
  if (isElectron) return window.odSipur.openExternal(url);
  if (isNative) {
    // Capacitor hands non-app URLs to the system (browser / download manager).
    window.location.href = url;
    return;
  }
  window.open(url, '_blank', 'noopener');
}

/** Compare dotted versions: returns 1 if a > b, -1 if a < b, 0 if equal. */
export function compareVersions(a, b) {
  const pa = String(a).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d > 0 ? 1 : -1;
  }
  return 0;
}
