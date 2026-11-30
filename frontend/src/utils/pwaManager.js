/**
 * Client-Side PWA Lifecycle Manager
 * Handles Service Worker registration, updates, installation prompt, and offline status.
 */

let deferredPrompt = null;
let updateWaitingWorker = null;
const updateListeners = new Set();
const installListeners = new Set();

/**
 * Register Service Worker
 */
export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  // Register when page loads
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });

      console.log('[PWA] Service Worker registered with scope:', registration.scope);

      // Check if there is an existing waiting worker (ready to activate)
      if (registration.waiting) {
        updateWaitingWorker = registration.waiting;
        notifyUpdateListeners();
      }

      // Detect newly installed service workers
      registration.addEventListener('updatefound', () => {
        const installingWorker = registration.installing;
        if (!installingWorker) return;

        installingWorker.addEventListener('statechange', () => {
          if (installingWorker.state === 'installed') {
            if (navigator.serviceWorker.controller) {
              // A new update is installed and waiting
              updateWaitingWorker = installingWorker;
              notifyUpdateListeners();
            } else {
              console.log('[PWA] App is ready for offline usage.');
            }
          }
        });
      });

      // Periodically check for updates (every 60 minutes) or when tab becomes visible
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

  // Reload window when new service worker takes control after skipWaiting
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });

  // Capture 'beforeinstallprompt' event
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    notifyInstallListeners(true);
  });

  // Detect when app was successfully installed
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notifyInstallListeners(false);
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

  deferredPrompt.prompt();
  const choiceResult = await deferredPrompt.userChoice;
  deferredPrompt = null;
  notifyInstallListeners(false);
  return choiceResult;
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
 * Check if installation prompt is currently ready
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
 * Subscribe to install availability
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
