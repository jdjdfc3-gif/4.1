'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

// Default releases repository (can also be overridden via RELEASE_REPO env var
// or `launcher/config.json` -> GITHUB_REPO).
const DEFAULT_RELEASE_REPO = 'ТВІЙ_НІК/deeply-concerned-releases';

function resolveReleaseRepo() {
  if (process.env.RELEASE_REPO && process.env.RELEASE_REPO.trim()) {
    return process.env.RELEASE_REPO.trim();
  }
  try {
    const cfgPath = path.join(__dirname, 'launcher', 'config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (
        typeof cfg.GITHUB_REPO === 'string' &&
        cfg.GITHUB_REPO.trim() &&
        !cfg.GITHUB_REPO.includes('ТВІЙ_')
      ) {
        return cfg.GITHUB_REPO.trim();
      }
    }
  } catch {
    // Ignore config read errors and use default
  }
  return DEFAULT_RELEASE_REPO;
}

function findUnpackedDir() {
  const candidates = [
    path.join(__dirname, 'release', 'win-unpacked'),
    path.join(__dirname, 'dist', 'win-unpacked'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
      return dir;
    }
  }
  return null;
}

function runCommand(cmd, args, label) {
  console.log(`\n▶ ${label}`);
  const result = spawnSync(cmd, args, {
    cwd: __dirname,
    stdio: 'inherit',
    shell: process.platform === 'win32' && cmd === 'npm',
  });
  if (result.error) {
    throw new Error(`Не вдалося запустити "${cmd}": ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`Команда "${cmd} ${args.join(' ')}" завершилась із кодом ${result.status}`);
  }
}

function main() {
  const args = process.argv.slice(2);
  const version = (args[0] || '').trim();
  const notes = args.slice(1).join(' ').trim() || `Release ${version}`;
  const repo = resolveReleaseRepo();

  if (!version) {
    console.error('Використання: node release.cjs <версія> "<опис оновлення>"');
    console.error('Приклад:      node release.cjs v1.1 "Додано авіацію та профіль"');
    process.exit(1);
  }

  if (repo.includes('ТВІЙ_') || !/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) {
    console.error(
      `Вкажіть реальний GitHub-репозиторій у release.cjs (DEFAULT_RELEASE_REPO), launcher/config.json або змінній RELEASE_REPO (зараз: "${repo}").`
    );
    process.exit(1);
  }

  const zipPath = path.join(__dirname, 'game.zip');

  try {
    // 1. Build Windows Electron app
    runCommand('npm', ['run', 'electron:build'], 'Збірка Electron для Windows (npm run electron:build)...');

    // 2. Locate unpacked build folder
    const unpackedDir = findUnpackedDir();
    if (!unpackedDir) {
      throw new Error(
        'Не знайдено папку збірки release/win-unpacked або dist/win-unpacked після electron:build.'
      );
    }

    // 3. Archive unpacked build into game.zip
    console.log(`\n▶ Пакування ${path.relative(__dirname, unpackedDir)} → game.zip...`);
    if (fs.existsSync(zipPath)) {
      fs.unlinkSync(zipPath);
    }
    const zip = new AdmZip();
    zip.addLocalFolder(unpackedDir);
    zip.writeZip(zipPath);
    const sizeMb = (fs.statSync(zipPath).size / (1024 * 1024)).toFixed(1);
    console.log(`✔ game.zip створено (${sizeMb} МБ)`);

    // 4. Create GitHub Release and upload game.zip via GitHub CLI (`gh`)
    // Uses argument array (no shell interpolation) so quotes/special characters in notes are safe.
    runCommand(
      'gh',
      ['release', 'create', version, 'game.zip', '--repo', repo, '--title', version, '--notes', notes],
      `Публікація релізу ${version} у ${repo} через GitHub CLI...`
    );

    console.log(`\n✅ Реліз ${version} успішно опубліковано в https://github.com/${repo}/releases/tag/${version}`);
  } catch (err) {
    console.error(`\n✖ Помилка публікації: ${err.message}`);
    process.exitCode = 1;
  } finally {
    // 5. Remove temporary game.zip
    if (fs.existsSync(zipPath)) {
      try {
        fs.unlinkSync(zipPath);
        console.log('🧹 Тимчасовий файл game.zip видалено.');
      } catch (cleanupErr) {
        console.warn(`⚠ Не вдалося видалити game.zip: ${cleanupErr.message}`);
      }
    }
  }
}

main();
