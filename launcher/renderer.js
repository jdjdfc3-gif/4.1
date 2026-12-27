'use strict';

const api = window.launcherAPI;

const els = {
  btnMinimize: document.getElementById('btn-minimize'),
  btnClose: document.getElementById('btn-close'),
  btnCheck: document.getElementById('btn-check'),
  btnFolder: document.getElementById('btn-folder'),
  btnAction: document.getElementById('btn-action'),
  localVersion: document.getElementById('local-version'),
  remoteVersion: document.getElementById('remote-version'),
  repoPill: document.getElementById('repo-pill'),
  releaseName: document.getElementById('release-name'),
  releaseDate: document.getElementById('release-date'),
  releaseNotes: document.getElementById('release-notes'),
  statusBanner: document.getElementById('status-banner'),
  progressLabel: document.getElementById('progress-label'),
  progressPercent: document.getElementById('progress-percent'),
  progressFill: document.getElementById('progress-fill'),
};

let currentState = null;
let busy = false;

function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('uk-UA', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function showBanner(text, kind = 'error') {
  if (!text) {
    els.statusBanner.className = 'status-banner hidden';
    els.statusBanner.textContent = '';
    return;
  }
  els.statusBanner.className = kind === 'info' ? 'status-banner info' : 'status-banner';
  els.statusBanner.textContent = text;
}

function setProgress(percent, label) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent || 0)));
  els.progressFill.style.width = `${clamped}%`;
  els.progressPercent.textContent = `${clamped}%`;
  if (typeof label === 'string') {
    els.progressLabel.textContent = label;
  }
}

function getActionMode(state) {
  if (!state) return 'loading';
  if (!state.installed) return 'install';
  if (state.hasUpdate) return 'update';
  if (state.canPlay) return 'play';
  return 'install';
}

function renderState(state) {
  currentState = state;
  els.repoPill.textContent = `GitHub: ${state.repo || '—'}`;
  els.localVersion.textContent = state.localVersion || 'Не встановлено';
  els.remoteVersion.textContent = state.remoteVersion || (state.repoConfigured ? 'Недоступно' : 'Не задано');
  els.releaseName.textContent =
    state.releaseName ||
    (state.repoConfigured ? 'Останній реліз' : 'Потрібне налаштування репозиторію');
  els.releaseDate.textContent = formatDate(state.publishedAt);
  els.releaseNotes.textContent = state.releaseNotes || 'Опис патчу відсутній.';

  if (state.error) {
    showBanner(state.error, 'error');
  } else if (state.hasUpdate) {
    showBanner(`Доступне нове оновлення: ${state.remoteVersion}`, 'info');
  } else {
    showBanner('', 'error');
  }

  const mode = getActionMode(state);
  els.btnAction.className = 'action-btn';

  if (busy) {
    els.btnAction.disabled = true;
    els.btnCheck.disabled = true;
    els.btnAction.textContent = 'ЗАЧЕКАЙТЕ…';
    return;
  }

  els.btnCheck.disabled = false;

  if (mode === 'play') {
    els.btnAction.classList.add('mode-play');
    els.btnAction.disabled = false;
    els.btnAction.textContent = 'ГРАТИ';
    setProgress(100, 'Встановлено актуальну версію гри');
  } else if (mode === 'update') {
    els.btnAction.classList.add('mode-update');
    els.btnAction.disabled = !state.assetFound;
    els.btnAction.textContent = 'ОНОВИТИ ГРУ';
    setProgress(0, `Готово до оновлення до ${state.remoteVersion}`);
  } else {
    els.btnAction.disabled = !state.repoConfigured || !state.assetFound;
    els.btnAction.textContent = 'ВСТАНОВИТИ ГРУ';
    setProgress(0, state.repoConfigured ? 'Готово до завантаження' : 'Вкажіть GITHUB_REPO у config.json');
  }
}

async function refreshState() {
  if (!api || busy) return;
  els.btnCheck.disabled = true;
  els.btnAction.disabled = true;
  els.progressLabel.textContent = 'Перевірка GitHub Releases…';
  const state = await api.checkUpdates();
  renderState(state);
}

async function handleActionClick() {
  if (!api || !currentState || busy) return;
  const mode = getActionMode(currentState);

  if (mode === 'play') {
    const res = await api.playGame();
    if (!res.ok) {
      showBanner(res.error || 'Не вдалося запустити гру.', 'error');
    }
    return;
  }

  busy = true;
  els.btnAction.disabled = true;
  els.btnCheck.disabled = true;
  els.btnAction.textContent = mode === 'update' ? 'ОНОВЛЕННЯ…' : 'ЗАВАНТАЖЕННЯ…';
  showBanner('', 'error');

  const res = await api.installOrUpdate();
  busy = false;

  if (res.ok && res.state) {
    renderState(res.state);
    showBanner(`Успішно встановлено ${res.state.localVersion || ''}!`, 'info');
  } else {
    showBanner(res.error || 'Помилка під час встановлення.', 'error');
    renderState(currentState);
  }
}

if (api) {
  els.btnMinimize.addEventListener('click', () => api.minimize());
  els.btnClose.addEventListener('click', () => api.close());
  els.btnCheck.addEventListener('click', () => refreshState());
  els.btnFolder.addEventListener('click', () => api.openGameFolder());
  els.btnAction.addEventListener('click', () => handleActionClick());

  api.onProgress((payload) => {
    if (!payload) return;
    setProgress(payload.percent, payload.label);
    if (payload.stage === 'error') {
      showBanner(payload.label || 'Сталася помилка', 'error');
    }
  });

  refreshState();
} else {
  showBanner('Цей інтерфейс має запускатися в середовищі Electron.', 'error');
}
