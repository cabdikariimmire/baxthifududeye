import { Capacitor } from '@capacitor/core';

const NATIVE_FLAG_KEY = 'baxthi_native_apk';

export function isNativeApk() {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('native') === '1') {
      localStorage.setItem(NATIVE_FLAG_KEY, '1');
      return true;
    }
    if (Capacitor.isNativePlatform()) {
      localStorage.setItem(NATIVE_FLAG_KEY, '1');
      return true;
    }
    return localStorage.getItem(NATIVE_FLAG_KEY) === '1';
  } catch (_) {
    return Capacitor.isNativePlatform();
  }
}
