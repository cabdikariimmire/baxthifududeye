/**
 * Client-Side PWA Lifecycle Manager
 * Handles Service Worker registration, updates, installation prompt,
 * persistent installed detection, and recurring reminder state.
 */

const INSTALLED_STORAGE_KEY = 'baxthi_pwa_installed_v1';

let deferredPrompt = null;
let updateWaitingWorker = null;
let installedFlag = false;

const updateListeners = new Set();
const installListeners = new Set();
const installedStateListeners = new Set();

function readPersistedInstalled() {
  if (typeof window === 'undefined') return false;
  try {
    if (isPWAStandalone()) {
      localStorage.setItem(INSTALLED_STORAGE_KEY, '1');
      return true;
    }
    return localStorage.getItem(INSTALLED_STORAGE_KEY) === '1';
  } catch (_) {
    return isPWAStandalone();
  }
}

export function isPWAInstalled() {
  if (installedFlag) return true;
  installedFlag = readPersistedInstalled();
  return installedFlag;
}

export function markPWAInstalled() {
  installedFlag = true;
  deferredPrompt = null;
  try {
    localStorage.setItem(INSTALLED_STORAGE_KEY, '1');
  } catch (_) {}
  notifyInstallListeners(false);
  notifyInstalledStateListeners(true);
}

/**
 * Register Service Worker & Install Lifecycle Listeners
 */
export function registerServiceWorker() {
  if (typeof window === 'undefined') {
    return;
  }

  installedFlag = readPersistedInstalled();

  // Check Chromium getInstalledRelatedApps API when available
  if ('getInstalledRelatedApps' in navigator && typeof navigator.getInstalledRelatedApps === 'function') {
    navigator.getInstalledRelatedApps()
      .then((apps) => {
        if (Array.isArray(apps) && apps.length > 0) {
          markPWAInstalled();
        }
      })
      .catch(() => {});
  }

  // Watch standalone display-mode media query changes live
  try {
    const mq = window.matchMedia('(display-mode: standalone)');
    if (mq?.addEventListener) {
      mq.addEventListener('change', (e) => {
        if (e.matches) markPWAInstalled();
      });
    }
  } catch (_) {}

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', async () => {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js', {
          scope: '/'
        });

        if (registration.waiting) {
          updateWaitingWorker = registration.waiting;
          notifyUpdateListeners();
        }

        registration.addEventListener('updatefound', () => {
          const installingWorker = registration.installing;
          if (!installingWorker) return;

          installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
              updateWaitingWorker = installingWorker;
              notifyUpdateListeners();
            }
          });
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            registration.update().catch(() => {});
          }
        });

        setInterval(() => {
          registration.update().catch(() => {});
        }, 60 * 60 * 1000);
      } catch (err) {
        console.warn('[PWA] Service Worker registration failed:', err);
      }
    });

    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });
  }

  // Capture 'beforeinstallprompt' event (fires in Chromium when PWA is NOT installed)
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    // If browser explicitly offers installation, ensure listeners know it can be installed
    if (!isPWAStandalone()) {
      try {
        localStorage.removeItem(INSTALLED_STORAGE_KEY);
      } catch (_) {}
      installedFlag = false;
      notifyInstalledStateListeners(false);
    }
    notifyInstallListeners(true);
  });

  // Detect when app was successfully installed
  window.addEventListener('appinstalled', () => {
    markPWAInstalled();
    console.log('[PWA] Application was successfully installed.');
  });
}

/**
 * Trigger immediate activation of waiting update
 */
export function applyPWAUpdate() {
  if (updateWaitingWorker) {
    updateWaitingWorker.postMessage({ type: 'SKIP_WAITING' });
  } else if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg && reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      } else {
        window.location.reload();
      }
    });
  } else {
    window.location.reload();
  }
}

/**
 * Prompt browser installation
 */
export async function promptPWAInstall() {
  if (!deferredPrompt) {
    return { outcome: 'unavailable' };
  }

  try {
    deferredPrompt.prompt();
    const choiceResult = await deferredPrompt.userChoice;
    deferredPrompt = null;

    if (choiceResult?.outcome === 'accepted') {
      markPWAInstalled();
    } else {
      notifyInstallListeners(false);
    }
    return choiceResult;
  } catch (_) {
    deferredPrompt = null;
    notifyInstallListeners(false);
    return { outcome: 'unavailable' };
  }
}

/**
 * Checks if the PWA is currently running as a standalone installed app
 */
export function isPWAStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true
  );
}

/**
 * Checks if user is on iOS Safari
 */
export function isIOSBrowser() {
  if (typeof window === 'undefined') return false;
  const userAgent = window.navigator.userAgent.toLowerCase();
  const isIOS = /iphone|ipad|ipod/.test(userAgent);
  const isSafari = /safari/.test(userAgent) && !/crios|fxios|chrome/.test(userAgent);
  return isIOS && isSafari;
}

/**
 * Check if native installation prompt is currently ready
 */
export function canPWAInstall() {
  return !!deferredPrompt;
}

/**
 * Subscribe to update availability
 */
export function subscribeToPWAUpdates(callback) {
  updateListeners.add(callback);
  if (updateWaitingWorker) {
    callback(true);
  }
  return () => updateListeners.delete(callback);
}

function notifyUpdateListeners() {
  updateListeners.forEach((fn) => {
    try { fn(true); } catch (_) {}
  });
}

/**
 * Subscribe to install prompt availability
 */
export function subscribeToPWAInstall(callback) {
  installListeners.add(callback);
  callback(canPWAInstall());
  return () => installListeners.delete(callback);
}

function notifyInstallListeners(canInstall) {
  installListeners.forEach((fn) => {
    try { fn(canInstall); } catch (_) {}
  });
}

/**
 * Subscribe to permanent installed state changes
 */
export function subscribeToPWAInstalled(callback) {
  installedStateListeners.add(callback);
  callback(isPWAInstalled());
  return () => installedStateListeners.delete(callback);
}

function notifyInstalledStateListeners(isInstalled) {
  installedStateListeners.forEach((fn) => {
    try { fn(isInstalled); } catch (_) {}
  });
}
