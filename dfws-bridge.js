/**
 * dfws-bridge.js — DFWS-Core Integration Bridge for DFWUpDown
 */

const CDN_BASE = (typeof window !== 'undefined' && window.__DFWS_CDN_BASE__)
  ? String(window.__DFWS_CDN_BASE__).replace(/\/+$/, '')
  : 'https://ui.dualsfwshield.be/DFWS-Core';

const [{ DFWSEngine }, { DFWSShell }] = await Promise.all([
  import(`${CDN_BASE}/js/dfws-engine.js`),
  import(`${CDN_BASE}/js/dfws-shell.js`)
]);

const DFWS_STORAGE_KEY = 'dfws_theme_v1_dfwupdown';

function migrateLegacyThemeIfNeeded() {
  try {
    if (localStorage.getItem(DFWS_STORAGE_KEY)) return;
    const legacyDfws = localStorage.getItem('dfws_theme_v1_updown');
    if (legacyDfws) {
      localStorage.setItem(DFWS_STORAGE_KEY, legacyDfws);
      return;
    }
    const legacy = localStorage.getItem('theme');
    if (legacy === 'light') {
      localStorage.setItem(DFWS_STORAGE_KEY, JSON.stringify({ preset: 'light' }));
    }
  } catch {
    // Ignore storage errors
  }
}

function syncUpDownScheme(state) {
  if (!state) return;
  const isDark = state.scheme !== 'light';
  document.body?.classList.toggle('dark-mode', isDark);
  const toggleBtn = document.getElementById('theme-toggle-btn');
  if (toggleBtn) {
    toggleBtn.innerHTML = isDark ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
  }
  try {
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  } catch {
    // Ignore storage errors
  }
}

migrateLegacyThemeIfNeeded();

const initialState = DFWSEngine.init({
  appId: 'dfwupdown',
  defaultStyle: 'standard',
  defaultPreset: 'iris-void',
  syncHubUrl: `${CDN_BASE}/sync-hub.html`
});

syncUpDownScheme(initialState);

DFWSShell.init({
  appId: 'dfwupdown',
  registryUrl: `${CDN_BASE}/apps-registry.json`
});

DFWSEngine.registerGlassTargets([
  { selector: '.app-header', kind: 'topbar', depth: 11, strength: 56, chromaticAberration: 3, blur: 2.5, saturate: 1.78, brightness: 1.06 },
  { selector: '.container', kind: 'header', depth: 12, strength: 46, chromaticAberration: 2, blur: 3, saturate: 1.72, brightness: 1.05 },
  { selector: '.modal-card', kind: 'modal', depth: 14, strength: 64, chromaticAberration: 3, blur: 3.5, saturate: 1.8, brightness: 1.05 }
]);

const numPlayersSeg = document.getElementById('num-players-segmented');
if (numPlayersSeg) {
  DFWSShell.attachSlidingPill(numPlayersSeg, {
    itemSelector: '.segmented-option',
    activeClass: 'active',
    pillClass: 'dfws-sliding-pill'
  });
}

// Intercept legacy dark/light toggle so it stays synchronized with DFWSEngine
const themeToggleBtn = document.getElementById('theme-toggle-btn');
if (themeToggleBtn) {
  themeToggleBtn.addEventListener('click', (e) => {
    e.stopImmediatePropagation();
    const cur = DFWSEngine.getState();
    DFWSEngine.setPreset(cur.scheme === 'light' ? 'iris-void' : 'light');
  }, true);
}

DFWSEngine.onChange((nextState) => {
  syncUpDownScheme(nextState);
});

document.getElementById('btn-updown-switcher')?.addEventListener('click', () => {
  DFWSShell.openAppSwitcher();
});

document.getElementById('btn-updown-appearance')?.addEventListener('click', () => {
  const overlay = DFWSShell.openModal({
    title: 'Apparence & Thème DFWUpDown',
    content: '<div id="updown-dfws-panel"></div>',
    footer: '<button type="button" class="dfws-btn dfws-btn--primary dfws-btn--sm" data-dfws-modal-close>Fermer</button>',
    size: 'lg'
  });
  const mount = overlay?.querySelector('#updown-dfws-panel');
  if (mount) {
    DFWSEngine.renderSettingsPanel(mount, {
      onToast: (msg, type) => DFWSShell.toast(msg, { type })
    });
  }
});
