'use strict';

const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

/**
 * Resolves a safe file path inside Electron's `userData` directory.
 * Prevents path traversal by rejecting directory separators and verifying containment.
 */
function resolveSafeUserDataPath(filename) {
  if (typeof filename !== 'string') return null;
  const trimmed = filename.trim();
  if (!trimmed || trimmed.length > 128) return null;
  // Disallow nested/parent traversal and only permit plain filenames (e.g. profile.json, save_1.json)
  if (path.basename(trimmed) !== trimmed || !/^[a-zA-Z0-9._-]+\.json$/.test(trimmed)) {
    return null;
  }
  const userDataDir = path.resolve(app.getPath('userData'));
  const targetPath = path.resolve(userDataDir, trimmed);
  if (!targetPath.startsWith(userDataDir + path.sep)) {
    return null;
  }
  return targetPath;
}

function registerIpcHandlers() {
  ipcMain.handle('save-data', async (_event, filename, data) => {
    const filePath = resolveSafeUserDataPath(filename);
    if (!filePath) {
      throw new Error(`Invalid save filename: ${String(filename)}`);
    }
    const dir = path.dirname(filePath);
    await fs.promises.mkdir(dir, { recursive: true });
    const serialized = JSON.stringify(data, null, 2);
    await fs.promises.writeFile(filePath, serialized, 'utf8');
  });

  ipcMain.handle('load-data', async (_event, filename) => {
    const filePath = resolveSafeUserDataPath(filename);
    if (!filePath) {
      return null;
    }
    try {
      const raw = await fs.promises.readFile(filePath, 'utf8');
      return JSON.parse(raw);
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        return null;
      }
      console.error(`[Electron] Failed to load ${filename}:`, err);
      return null;
    }
  });
}

function createWindow() {
  const iconPngPath = path.join(__dirname, 'icon.png');
  const iconIcoPath = path.join(__dirname, 'icon.ico');
  const iconPath = fs.existsSync(iconPngPath)
    ? iconPngPath
    : fs.existsSync(iconIcoPath)
      ? iconIcoPath
      : undefined;

  const win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 1280,
    minHeight: 720,
    title: 'DEEPLY CONCERNED',
    autoHideMenuBar: true,
    show: false,
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.setMenuBarVisibility(false);

  win.once('ready-to-show', () => {
    win.maximize();
    win.show();
  });

  const isDev = !app.isPackaged;
  if (isDev) {
    const devUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173';
    win.loadURL(devUrl).catch(() => {
      // Fallback to built dist bundle if dev server isn't running
      win.loadFile(path.join(__dirname, '../dist/index.html'));
    });
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
