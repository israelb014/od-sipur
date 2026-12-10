// Electron shell for עוד סיפור (Windows + Linux). Loads the built web app from dist/.
const { app, BrowserWindow, ipcMain, shell, session } = require('electron');
const path = require('node:path');
const { autoUpdater } = require('electron-updater');

const APP_ID = 'com.ibfix.odsipur';
let win = null;
let updateReady = null;

app.setAppUserModelId(APP_ID);
if (!app.requestSingleInstanceLock()) {
  app.quit();
}
app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 380,
    minHeight: 560,
    backgroundColor: '#0b1030',
    title: 'עוד סיפור',
    icon: path.join(__dirname, 'resources', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  win.removeMenu();
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  // Every external link opens in the system browser; the window never navigates away.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) {
      e.preventDefault();
      if (/^https?:/i.test(url)) shell.openExternal(url);
    }
  });
  win.webContents.on('did-finish-load', () => {
    if (updateReady) win.webContents.send('update-ready', updateReady);
  });
}

function setupUpdates() {
  if (!app.isPackaged || process.env.ODSIPUR_NO_UPDATE) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-downloaded', (info) => {
    updateReady = { version: info.version };
    win?.webContents.send('update-ready', updateReady);
  });
  autoUpdater.on('error', (err) => console.warn('updater:', err?.message || err));
  autoUpdater.checkForUpdates().catch(() => {});
  // Check again every 6 hours for long-running sessions.
  setInterval(() => autoUpdater.checkForUpdates().catch(() => {}), 6 * 60 * 60 * 1000);
}

ipcMain.handle('restart-to-update', () => {
  if (updateReady) autoUpdater.quitAndInstall(false, true);
});
ipcMain.handle('open-external', (_e, url) => {
  if (/^https:\/\//i.test(String(url))) return shell.openExternal(url);
  return null;
});
ipcMain.handle('app-version', () => app.getVersion());

app.whenReady().then(() => {
  // No permissions are needed (no camera, mic, notifications, geolocation).
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  createWindow();
  setupUpdates();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
