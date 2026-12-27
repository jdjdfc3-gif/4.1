'use strict';

const { app, BrowserWindow, ipcMain, shell } = require('electron');
const { spawn } = require('child_process');
const fs = require('fs');
const https = require('https');
const path = require('path');
const AdmZip = require('adm-zip');

// ---------------------------------------------------------------------------
// Configuration (edit `GITHUB_REPO` here or inside `config.json`)
// ---------------------------------------------------------------------------
const DEFAULT_GITHUB_REPO = 'ТВІЙ_НІК/ТВІЙ_РЕПОЗИТОРІЙ';

function loadLauncherConfig() {
  const defaults = {
    GITHUB_REPO: DEFAULT_GITHUB_REPO,
    ASSET_NAME: 'game.zip',
    EXE_NAME: 'DEEPLY CONCERNED.exe',
    FALLBACK_EXE_NAMES: ['DEEPLY_CONCERNED_Portable.exe', 'Deeply Concerned.exe'],
  };
  try {
    const cfgPath = path.join(__dirname, 'config.json');
    if (!fs.existsSync(cfgPath)) return defaults;
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    return {
      GITHUB_REPO:
        typeof raw.GITHUB_REPO === 'string' && raw.GITHUB_REPO.trim()
          ? raw.GITHUB_REPO.trim()
          : defaults.GITHUB_REPO,
      ASSET_NAME:
        typeof raw.ASSET_NAME === 'string' && raw.ASSET_NAME.trim()
          ? raw.ASSET_NAME.trim()
          : defaults.ASSET_NAME,
      EXE_NAME:
        typeof raw.EXE_NAME === 'string' && raw.EXE_NAME.trim()
          ? raw.EXE_NAME.trim()
          : defaults.EXE_NAME,
      FALLBACK_EXE_NAMES: Array.isArray(raw.FALLBACK_EXE_NAMES)
        ? raw.FALLBACK_EXE_NAMES.filter((s) => typeof s === 'string' && s.trim())
        : defaults.FALLBACK_EXE_NAMES,
    };
  } catch {
    return defaults;
  }
}

const CONFIG = loadLauncherConfig();
const GITHUB_REPO = CONFIG.GITHUB_REPO;

let mainWindow = null;
let cachedRelease = null;
let isBusy = false;

function getPaths() {
  const userDataDir = app.getPath('userData');
  return {
    userDataDir,
    versionFile: path.join(userDataDir, 'version.json'),
    gameDir: path.join(userDataDir, 'game'),
    tempZipPath: path.join(userDataDir, 'game.zip.download'),
  };
}

function normalizeVersion(ver) {
  return typeof ver === 'string' ? ver.trim().replace(/^v/i, '') : '';
}

function compareSemver(a, b) {
  const pa = normalizeVersion(a)
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map((n) => parseInt(n, 10));
  const pb = normalizeVersion(b)
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map((n) => parseInt(n, 10));
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

function isPlaceholderRepo(repo) {
  return (
    !repo ||
    repo.includes('ТВІЙ_') ||
    repo.includes('YOUR_') ||
    !/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)
  );
}

function readLocalVersion() {
  const { versionFile } = getPaths();
  try {
    if (!fs.existsSync(versionFile)) return null;
    const parsed = JSON.parse(fs.readFileSync(versionFile, 'utf8'));
    return parsed && typeof parsed.version === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

function writeLocalVersion(version, releaseName) {
  const { userDataDir, versionFile } = getPaths();
  fs.mkdirSync(userDataDir, { recursive: true });
  const payload = {
    version,
    releaseName: releaseName || version,
    repo: GITHUB_REPO,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(versionFile, JSON.stringify(payload, null, 2), 'utf8');
  return payload;
}

function findGameExecutable(gameDir) {
  if (!fs.existsSync(gameDir)) return null;
  const candidates = [CONFIG.EXE_NAME, ...CONFIG.FALLBACK_EXE_NAMES];

  // Check directly in `game/`
  for (const name of candidates) {
    const direct = path.join(gameDir, name);
    if (fs.existsSync(direct)) return direct;
  }

  // Check one folder deep (in case `game.zip` wraps files in a top-level directory)
  const entries = fs.readdirSync(gameDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    for (const name of candidates) {
      const nested = path.join(gameDir, entry.name, name);
      if (fs.existsSync(nested)) return nested;
    }
  }
  return null;
}

function sendProgress(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('launcher-progress', payload);
  }
}

function fetchJson(url, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'DEEPLY-CONCERNED-Launcher/1.0',
          Accept: 'application/vnd.github+json',
        },
        timeout: 15000,
      },
      (res) => {
        if (
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          maxRedirects > 0
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          resolve(fetchJson(nextUrl, maxRedirects - 1));
          return;
        }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            reject(new Error(`GitHub API HTTP ${res.statusCode}`));
            return;
          }
          try {
            resolve(JSON.parse(body));
          } catch (err) {
            reject(new Error(`Invalid JSON response: ${err.message}`));
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Request timed out'));
    });
  });
}

function downloadFile(url, destPath, onProgress, maxRedirects = 6) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'DEEPLY-CONCERNED-Launcher/1.0',
          Accept: 'application/octet-stream',
        },
        timeout: 60000,
      },
      (res) => {
        if (
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          maxRedirects > 0
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          resolve(downloadFile(nextUrl, destPath, onProgress, maxRedirects - 1));
          return;
        }
        if (res.statusCode < 200 || res.statusCode >= 300) {
          res.resume();
          reject(new Error(`Download failed: HTTP ${res.statusCode}`));
          return;
        }

        const totalBytes = parseInt(res.headers['content-length'] || '0', 10) || 0;
        let receivedBytes = 0;

        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        const file = fs.createWriteStream(destPath);

        res.on('data', (chunk) => {
          receivedBytes += chunk.length;
          if (onProgress) {
            const pct = totalBytes > 0 ? Math.min(100, (receivedBytes / totalBytes) * 100) : 0;
            onProgress(pct, receivedBytes, totalBytes);
          }
        });

        res.pipe(file);

        file.on('finish', () => {
          file.close(() => resolve());
        });

        file.on('error', (err) => {
          fs.unlink(destPath, () => {});
          reject(err);
        });
      }
    );

    req.on('error', (err) => {
      fs.unlink(destPath, () => {});
      reject(err);
    });
    req.on('timeout', () => {
      req.destroy(new Error('Download timed out'));
    });
  });
}

/**
 * Safely extracts zip entries into `targetDir` with Zip-Slip path traversal protection.
 */
async function extractZipSafely(zipPath, targetDir, onProgress) {
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();
  const resolvedTarget = path.resolve(targetDir);

  fs.mkdirSync(resolvedTarget, { recursive: true });

  const total = Math.max(1, entries.length);
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const entryPath = path.resolve(resolvedTarget, entry.entryName);
    if (!entryPath.startsWith(resolvedTarget + path.sep) && entryPath !== resolvedTarget) {
      throw new Error(`Unsafe zip entry blocked: ${entry.entryName}`);
    }

    if (entry.isDirectory) {
      fs.mkdirSync(entryPath, { recursive: true });
    } else {
      fs.mkdirSync(path.dirname(entryPath), { recursive: true });
      fs.writeFileSync(entryPath, entry.getData());
    }

    if (onProgress && (i % 5 === 0 || i === entries.length - 1)) {
      const pct = Math.min(100, ((i + 1) / total) * 100);
      onProgress(pct, i + 1, total);
      // Yield to event loop so renderer progress bar animates smoothly
      await new Promise((r) => setImmediate(r));
    }
  }
}

async function checkForUpdates() {
  const { gameDir } = getPaths();
  const local = readLocalVersion();
  const exePath = findGameExecutable(gameDir);
  const installed = !!exePath && !!local;

  if (isPlaceholderRepo(GITHUB_REPO)) {
    return {
      repo: GITHUB_REPO,
      repoConfigured: false,
      installed,
      localVersion: local ? local.version : null,
      remoteVersion: null,
      hasUpdate: false,
      canPlay: !!exePath,
      releaseName: null,
      releaseNotes:
        'Вкажіть ваш GitHub-репозиторій у launcher/config.json (поле GITHUB_REPO) або в константі GITHUB_REPO у launcher/main.js.',
      publishedAt: null,
      assetFound: false,
      assetName: CONFIG.ASSET_NAME,
      error: null,
    };
  }

  try {
    const apiUrl = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
    const release = await fetchJson(apiUrl);
    const remoteVersion = release.tag_name || release.name || '';
    const asset = Array.isArray(release.assets)
      ? release.assets.find((a) => a && a.name === CONFIG.ASSET_NAME)
      : null;

    cachedRelease = {
      tag_name: remoteVersion,
      name: release.name || remoteVersion,
      body: typeof release.body === 'string' ? release.body : '',
      published_at: release.published_at || null,
      assetUrl: asset ? asset.browser_download_url : null,
      assetSize: asset ? asset.size : 0,
    };

    const hasUpdate =
      installed &&
      !!remoteVersion &&
      remoteVersion !== local.version &&
      compareSemver(remoteVersion, local.version) >= 0;

    return {
      repo: GITHUB_REPO,
      repoConfigured: true,
      installed,
      localVersion: local ? local.version : null,
      remoteVersion,
      hasUpdate,
      canPlay: !!exePath,
      releaseName: cachedRelease.name,
      releaseNotes: cachedRelease.body || 'Оновлення готове до завантаження.',
      publishedAt: cachedRelease.published_at,
      assetFound: !!asset,
      assetSize: cachedRelease.assetSize,
      assetName: CONFIG.ASSET_NAME,
      error: asset ? null : `У релізі ${remoteVersion} не знайдено файл ${CONFIG.ASSET_NAME}.`,
    };
  } catch (err) {
    return {
      repo: GITHUB_REPO,
      repoConfigured: true,
      installed,
      localVersion: local ? local.version : null,
      remoteVersion: null,
      hasUpdate: false,
      canPlay: !!exePath,
      releaseName: null,
      releaseNotes: installed
        ? 'Не вдалося зв’язатися з GitHub для перевірки оновлень. Ви можете запустити встановлену версію.'
        : 'Не вдалося завантажити дані про реліз із GitHub. Перевірте інтернет або назву репозиторію.',
      publishedAt: null,
      assetFound: false,
      assetName: CONFIG.ASSET_NAME,
      error: err ? err.message : 'Network error',
    };
  }
}

function registerIpcHandlers() {
  ipcMain.on('window-minimize', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.minimize();
  });

  ipcMain.on('window-close', () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
  });

  ipcMain.handle('get-state', async () => {
    return checkForUpdates();
  });

  ipcMain.handle('check-updates', async () => {
    return checkForUpdates();
  });

  ipcMain.handle('open-game-folder', async () => {
    const { gameDir } = getPaths();
    fs.mkdirSync(gameDir, { recursive: true });
    await shell.openPath(gameDir);
  });

  ipcMain.handle('install-or-update', async () => {
    if (isBusy) return { ok: false, error: 'Операція вже виконується.' };
    isBusy = true;

    const { gameDir, tempZipPath } = getPaths();

    try {
      if (!cachedRelease || !cachedRelease.assetUrl) {
        const refreshed = await checkForUpdates();
        if (!refreshed.assetFound || !cachedRelease || !cachedRelease.assetUrl) {
          throw new Error(
            refreshed.error || `Файл ${CONFIG.ASSET_NAME} не знайдено у GitHub Releases.`
          );
        }
      }

      sendProgress({
        stage: 'download',
        percent: 1,
        label: 'Підключення до GitHub Releases...',
      });

      await downloadFile(
        cachedRelease.assetUrl,
        tempZipPath,
        (dlPct, received, total) => {
          const overall = Math.round(1 + dlPct * 0.72); // 1%..73%
          const mbGot = (received / (1024 * 1024)).toFixed(1);
          const mbTot = total > 0 ? ` / ${(total / (1024 * 1024)).toFixed(1)} МБ` : ' МБ';
          sendProgress({
            stage: 'download',
            percent: overall,
            label: `Завантаження ${CONFIG.ASSET_NAME}: ${mbGot}${mbTot}`,
          });
        }
      );

      sendProgress({
        stage: 'extract',
        percent: 74,
        label: 'Підготовка до розпакування...',
      });

      // Clean old installation folder before extracting updated build
      if (fs.existsSync(gameDir)) {
        fs.rmSync(gameDir, { recursive: true, force: true });
      }
      fs.mkdirSync(gameDir, { recursive: true });

      await extractZipSafely(tempZipPath, gameDir, (exPct, idx, total) => {
        const overall = Math.round(74 + exPct * 0.25); // 74%..99%
        sendProgress({
          stage: 'extract',
          percent: overall,
          label: `Розпакування файлів (${idx}/${total})...`,
        });
      });

      try {
        if (fs.existsSync(tempZipPath)) fs.unlinkSync(tempZipPath);
      } catch {
        // Ignore cleanup failures on locked temp files
      }

      writeLocalVersion(cachedRelease.tag_name, cachedRelease.name);

      sendProgress({
        stage: 'done',
        percent: 100,
        label: `Встановлено версію ${cachedRelease.tag_name}!`,
      });

      const nextState = await checkForUpdates();
      return { ok: true, state: nextState };
    } catch (err) {
      try {
        if (fs.existsSync(tempZipPath)) fs.unlinkSync(tempZipPath);
      } catch {
        // Ignore
      }
      sendProgress({
        stage: 'error',
        percent: 0,
        label: err ? err.message : 'Помилка завантаження',
      });
      return { ok: false, error: err ? err.message : 'Помилка встановлення.' };
    } finally {
      isBusy = false;
    }
  });

  ipcMain.handle('play-game', async () => {
    const { gameDir } = getPaths();
    const exePath = findGameExecutable(gameDir);
    if (!exePath) {
      return {
        ok: false,
        error: `Не знайдено ${CONFIG.EXE_NAME} у папці game/. Перевстановіть гру.`,
      };
    }

    try {
      const child = spawn(exePath, [], {
        cwd: path.dirname(exePath),
        detached: true,
        stdio: 'ignore',
      });

      child.on('error', (err) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.show();
          mainWindow.webContents.send('launcher-progress', {
            stage: 'error',
            percent: 0,
            label: `Не вдалося запустити гру: ${err.message}`,
          });
        }
      });

      child.on('exit', () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.show();
          mainWindow.focus();
        }
      });

      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.hide();
      }
      return { ok: true, exePath };
    } catch (err) {
      return { ok: false, error: err ? err.message : 'Помилка запуску.' };
    }
  });
}

function createWindow() {
  const iconIco = path.join(__dirname, 'icon.ico');
  const iconPng = path.join(__dirname, 'icon.png');
  const iconPath = fs.existsSync(iconIco)
    ? iconIco
    : fs.existsSync(iconPng)
      ? iconPng
      : undefined;

  mainWindow = new BrowserWindow({
    width: 900,
    height: 540,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    frame: false,
    show: false,
    backgroundColor: '#0e1116',
    title: 'DEEPLY CONCERNED — LAUNCHER',
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
