import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Download,
  X,
  Smartphone,
  Share,
  PlusSquare,
  GraduationCap,
  BellRing,
  CheckCircle2,
  Zap,
  WifiOff
} from 'lucide-react';
import {
  canPWAInstall,
  promptPWAInstall,
  isPWAInstalled,
  markPWAInstalled,
  isIOSBrowser,
  subscribeToPWAInstall,
  subscribeToPWAInstalled
} from '../../utils/pwaManager';

const POPUP_SEEN_SESSION_KEY = 'baxthi_pwa_popup_seen_v1';
const INITIAL_POPUP_DELAY_MS = 1800;
const REMINDER_NOTIFICATION_MS = 35000; // Re-notify every 35 seconds while not installed

const COPY = {
  ar: {
    badge: 'تطبيق المنصة الرسمي',
    popupTitle: 'ثبّت تطبيق مساعد البحث الأكاديمي',
    popupDesc: 'احصل على تجربة أسرع بضغطة واحدة من شاشتك الرئيسية مع إمكانية التصفح السريع دون اتصال.',
    perks: [
      { icon: Zap, text: 'فتح فوري أسرع بـ ٣ أضعاف' },
      { icon: WifiOff, text: 'تصفح مريح حتى مع ضعف الإنترنت' },
      { icon: Smartphone, text: 'يعمل كتطبيق مستقل على الجوال والحاسوب' }
    ],
    installNow: 'تثبيت التطبيق الآن',
    remindLater: 'تذكيري لاحقاً',
    notifTag: 'إشعار تثبيت التطبيق',
    notifTitle: 'لم تقم بتثبيت مساعد البحث بعد!',
    notifDesc: 'ثبّت التطبيق الآن للوصول السريع لأبحاثك بضغطة زر.',
    notifInstall: 'تثبيت',
    guideTitle: 'خطوة سريعة لتثبيت التطبيق',
    guideIOSDesc: 'لتشغيل المنصة كتطبيق مستقل على iPhone أو iPad اتبع الآتي:',
    guideDesktopDesc: 'اضغط على أيقونة التثبيت (⊕) في شريط عنوان المتصفح بالأعلى ثم اختر "تثبيت / Install".',
    alreadyInstalledBtn: 'تم التثبيت بالفعل ✓',
    closeBtn: 'إغلاق'
  },
  en: {
    badge: 'Official Web App',
    popupTitle: 'Install Academic Research Studio',
    popupDesc: 'Launch your research workspace in one tap from your home screen or desktop with offline speed.',
    perks: [
      { icon: Zap, text: '3x faster instant launch' },
      { icon: WifiOff, text: 'Smooth access even offline' },
      { icon: Smartphone, text: 'Native app feel on phone & PC' }
    ],
    installNow: 'Install App Now',
    remindLater: 'Remind Me Later',
    notifTag: 'App Install Reminder',
    notifTitle: 'Install Research Studio for Quick Access',
    notifDesc: 'Add the app to your device in one click — free & lightweight.',
    notifInstall: 'Install',
    guideTitle: 'Quick App Installation Step',
    guideIOSDesc: 'To install the app on your iPhone or iPad:',
    guideDesktopDesc: 'Click the Install icon (⊕) in your browser address bar at the top and choose "Install".',
    alreadyInstalledBtn: 'I Already Installed It ✓',
    closeBtn: 'Close'
  },
  so: {
    badge: 'App-ka Rasmiga ah',
    popupTitle: 'Degso App-ka Baxthi Studio',
    popupDesc: 'Ku fur cilmi-baaristaada hal taabasho moobaylkaaga ama kombiyuutarkaaga xitaa marka internetku daciif yahay.',
    perks: [
      { icon: Zap, text: 'Si degdeg ah ayuu u furmaa' },
      { icon: WifiOff, text: 'Wuu shaqeynayaa xitaa offline' },
      { icon: Smartphone, text: 'Moobayl & Kombiyuutar labadaba' }
    ],
    installNow: 'Degso App-ka Hadda',
    remindLater: 'I Xasuusi Hadhow',
    notifTag: 'Ogeysiiska App-ka',
    notifTitle: 'Weli ma aadan degsan App-ka Baxthi!',
    notifDesc: 'Ku degso hal riixis si aad si fudud ugu gasho mar walba.',
    notifInstall: 'Degso',
    guideTitle: 'Sida Loo Degsado App-ka',
    guideIOSDesc: 'Si aad ugu degsato iPhone ama iPad raac tallaabooyinkan:',
    guideDesktopDesc: 'Riix calaamadda Install (⊕) ee ku jirta bar-ka sare ee browser-ka kadibna dooro "Install".',
    alreadyInstalledBtn: 'Waan Degsaday ✓',
    closeBtn: 'Xir'
  }
};

/**
 * Smart PWA Install Pop-up & Recurring Notification Reminder:
 * - Shows a centered Pop-up first when not installed.
 * - Permanently disappears once the user installs the app.
 * - If dismissed without installing, repeats periodically as a sleek top Notification.
 */
const PWAFloatingBanner = () => {
  const { i18n } = useTranslation();
  const lang = COPY[i18n.language] ? i18n.language : 'ar';
  const copy = COPY[lang];
  const isRtl = lang === 'ar';
  const isIOS = isIOSBrowser();

  const [isInstalled, setIsInstalled] = useState(() => isPWAInstalled());
  const [canInstall, setCanInstall] = useState(() => canPWAInstall());
  // mode: 'hidden' | 'popup' | 'notification' | 'guide'
  const [mode, setMode] = useState('hidden');
  const reminderTimerRef = useRef(null);
  const initialTimerRef = useRef(null);

  const clearTimers = useCallback(() => {
    if (reminderTimerRef.current) {
      clearTimeout(reminderTimerRef.current);
      reminderTimerRef.current = null;
    }
    if (initialTimerRef.current) {
      clearTimeout(initialTimerRef.current);
      initialTimerRef.current = null;
    }
  }, []);

  const triggerBrowserNotificationIfPermitted = useCallback(() => {
    try {
      if (typeof window !== 'undefined' && 'Notification' in window && window.Notification.permission === 'granted') {
        const n = new window.Notification(copy.notifTitle, {
          body: copy.notifDesc,
          icon: '/pwa-192x192.png',
          tag: 'baxthi-pwa-install-reminder'
        });
        n.onclick = () => {
          window.focus();
          n.close();
        };
      }
    } catch (_) {}
  }, [copy.notifDesc, copy.notifTitle]);

  const scheduleNextNotification = useCallback(() => {
    if (isPWAInstalled()) return;
    if (reminderTimerRef.current) clearTimeout(reminderTimerRef.current);

    reminderTimerRef.current = setTimeout(() => {
      if (!isPWAInstalled()) {
        setMode('notification');
        triggerBrowserNotificationIfPermitted();
      }
    }, REMINDER_NOTIFICATION_MS);
  }, [triggerBrowserNotificationIfPermitted]);

  useEffect(() => {
    const unsubInstalled = subscribeToPWAInstalled((installed) => {
      setIsInstalled(installed);
      if (installed) {
        clearTimers();
        setMode('hidden');
      }
    });

    const unsubInstallPrompt = subscribeToPWAInstall((available) => {
      setCanInstall(available);
    });

    return () => {
      unsubInstalled();
      unsubInstallPrompt();
      clearTimers();
    };
  }, [clearTimers]);

  // Initial Pop-up or Notification cycle when NOT installed
  useEffect(() => {
    if (isInstalled) {
      clearTimers();
      setMode('hidden');
      return undefined;
    }

    const popupAlreadySeen = sessionStorage.getItem(POPUP_SEEN_SESSION_KEY) === '1';

    if (!popupAlreadySeen) {
      initialTimerRef.current = setTimeout(() => {
        if (!isPWAInstalled()) {
          sessionStorage.setItem(POPUP_SEEN_SESSION_KEY, '1');
          setMode('popup');
        }
      }, INITIAL_POPUP_DELAY_MS);
    } else {
      scheduleNextNotification();
    }

    return () => clearTimers();
  }, [isInstalled, clearTimers, scheduleNextNotification]);

  // Permanently hide everything if already installed
  if (isInstalled || mode === 'hidden') {
    return null;
  }

  const handleSnooze = () => {
    sessionStorage.setItem(POPUP_SEEN_SESSION_KEY, '1');
    setMode('hidden');
    scheduleNextNotification();
  };

  const handleInstallClick = async () => {
    sessionStorage.setItem(POPUP_SEEN_SESSION_KEY, '1');

    if (isIOS) {
      setMode('guide');
      return;
    }

    if (canInstall || canPWAInstall()) {
      const res = await promptPWAInstall();
      if (res?.outcome === 'accepted') {
        clearTimers();
        setMode('hidden');
        return;
      }
      // User canceled native dialog -> snooze and remind again as notification
      setMode('hidden');
      scheduleNextNotification();
      return;
    }

    // Fallback when native prompt was already consumed once in this tab
    setMode('guide');
  };

  const handleConfirmManualInstall = () => {
    markPWAInstalled();
    clearTimers();
    setMode('hidden');
  };

  /* ═══════════════════════════════════════════════════════════════════════
     1. INITIAL CENTERED POP-UP MODAL
     ═══════════════════════════════════════════════════════════════════════ */
  if (mode === 'popup') {
    return (
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        role="dialog"
        aria-modal="true"
        aria-label={copy.popupTitle}
        className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 backdrop-blur-xs p-3.5 font-cairo animate-in fade-in duration-200"
      >
        <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#d9b56c]/45 bg-[#071916] text-[#f6f1e4] shadow-[0_28px_70px_rgba(0,0,0,0.55)] p-5 sm:p-6">
          {/* Decorative Emerald-Gold Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-72 h-44 rounded-full bg-emerald-500/20 blur-3xl"
          />

          <button
            type="button"
            onClick={handleSnooze}
            aria-label={copy.closeBtn}
            className="absolute top-3.5 end-3.5 w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Header Badge & App Icon */}
          <div className="relative flex items-center gap-3.5 mb-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#145346] to-[#0a2923] border border-[#d9b56c]/55 p-2 flex items-center justify-center shrink-0 shadow-lg">
              <img
                src="/pwa-192x192.png"
                alt="App Icon"
                className="w-full h-full object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
              <GraduationCap className="w-7 h-7 text-[#ecd29a] hidden only:block" />
            </div>

            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#d9b56c]/15 text-[#ecd29a] border border-[#d9b56c]/35">
                {copy.badge}
              </span>
              <h3 className="mt-1 text-base sm:text-lg font-extrabold text-white leading-snug">
                {copy.popupTitle}
              </h3>
            </div>
          </div>

          <p className="relative text-xs sm:text-sm text-[#b9cbc4] leading-relaxed mb-4">
            {copy.popupDesc}
          </p>

          {/* Perks List */}
          <ul className="relative space-y-2 mb-5">
            {copy.perks.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-white/5 border border-white/8 text-xs font-semibold text-[#e8f0ec]"
              >
                <span className="w-6 h-6 rounded-lg bg-[#d9b56c]/20 text-[#ecd29a] flex items-center justify-center shrink-0">
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>

          {/* Side-by-Side Action Buttons */}
          <div className="relative grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleInstallClick}
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#ecd29a] to-[#d9b56c] hover:brightness-105 text-[#061513] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{copy.installNow}</span>
            </button>

            <button
              type="button"
              onClick={handleSnooze}
              className="py-2.5 px-3 rounded-xl bg-white/6 hover:bg-white/12 border border-white/15 text-[#dbe7e2] font-bold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              {copy.remindLater}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
     2. RECURRING TOP NOTIFICATION TOAST (When Not Installed Yet)
     ═══════════════════════════════════════════════════════════════════════ */
  if (mode === 'notification') {
    return (
      <aside
        dir={isRtl ? 'rtl' : 'ltr'}
        role="status"
        aria-live="polite"
        className="fixed top-3 inset-x-3 sm:inset-x-auto sm:top-4 sm:end-5 z-[75] sm:w-full sm:max-w-md font-cairo animate-in fade-in slide-in-from-top-4 duration-300"
      >
        <div className="relative overflow-hidden rounded-2xl border border-[#d9b56c]/55 bg-[#071916]/96 backdrop-blur-md text-[#f6f1e4] shadow-[0_18px_42px_rgba(0,0,0,0.42)] p-3 sm:p-3.5">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Pulsing Notification Bell Badge */}
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-[#145346] to-[#0a2923] border border-[#d9b56c]/50 flex items-center justify-center text-[#ecd29a] shrink-0">
              <BellRing className="w-5 h-5 animate-bounce" />
              <span className="absolute -top-1 -end-1 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-[#071916]" />
            </div>

            {/* Notification Copy */}
            <div className="flex-1 min-w-0">
              <span className="block text-[10px] font-extrabold text-[#ecd29a] tracking-wide">
                {copy.notifTag}
              </span>
              <h4 className="text-xs sm:text-sm font-extrabold text-white truncate">
                {copy.notifTitle}
              </h4>
              <p className="text-[11px] text-[#b9cbc4] line-clamp-1">
                {copy.notifDesc}
              </p>
            </div>

            {/* Side-by-Side Install + Snooze */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleInstallClick}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#ecd29a] to-[#d9b56c] hover:brightness-105 text-[#061513] text-xs font-extrabold flex items-center gap-1 shadow-xs transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>{copy.notifInstall}</span>
              </button>

              <button
                type="button"
                onClick={handleSnooze}
                aria-label={copy.closeBtn}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
     3. QUICK BROWSER / iOS INSTALL GUIDE MODAL
     ═══════════════════════════════════════════════════════════════════════ */
  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 font-cairo animate-in fade-in"
    >
      <div className="bg-white rounded-3xl max-w-sm w-full p-6 border border-slate-200 shadow-2xl relative text-start">
        <button
          type="button"
          onClick={handleSnooze}
          className="absolute top-4 end-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4">
          <Smartphone className="w-6 h-6" />
        </div>

        <h3 className="text-base font-extrabold text-slate-900 mb-2">
          {copy.guideTitle}
        </h3>

        {isIOS ? (
          <>
            <p className="text-xs text-slate-500 leading-relaxed mb-4">
              {copy.guideIOSDesc}
            </p>
            <div className="space-y-2.5 text-xs text-slate-700 mb-5">
              <div className="flex items-center gap-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <Share className="w-4 h-4 text-teal-700 shrink-0" />
                <span className="font-bold">1. Share (مشاركة)</span>
              </div>
              <div className="flex items-center gap-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <PlusSquare className="w-4 h-4 text-teal-700 shrink-0" />
                <span className="font-bold">2. Add to Home Screen (إضافة للشاشة الرئيسية)</span>
              </div>
            </div>
          </>
        ) : (
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
            {copy.guideDesktopDesc}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleConfirmManualInstall}
            className="py-2.5 px-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{copy.alreadyInstalledBtn}</span>
          </button>
          <button
            type="button"
            onClick={handleSnooze}
            className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            {copy.remindLater}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PWAFloatingBanner;
