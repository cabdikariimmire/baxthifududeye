import React, { useState, useEffect } from 'react';
import { Download, X, Smartphone, Share, PlusSquare, GraduationCap } from 'lucide-react';
import {
  canPWAInstall,
  promptPWAInstall,
  isPWAStandalone,
  isIOSBrowser,
  subscribeToPWAInstall
} from '../../utils/pwaManager';

const DISMISS_SESSION_KEY = 'pwa_floating_prompt_dismissed';

/**
 * MadalHub-style floating PWA install prompt at the bottom corner.
 */
const PWAFloatingBanner = () => {
  const [canInstall, setCanInstall] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [isDismissed, setIsDismissed] = useState(true);
  const [showIOSModal, setShowIOSModal] = useState(false);
  const isIOS = isIOSBrowser();

  useEffect(() => {
    // Check if already installed
    const standalone = isPWAStandalone();
    setIsStandalone(standalone);

    // Check if user dismissed it in this session
    const dismissed = sessionStorage.getItem(DISMISS_SESSION_KEY) === '1';
    setIsDismissed(dismissed);

    // Subscribe to install availability
    const unsubscribe = subscribeToPWAInstall((available) => {
      setCanInstall(available || isIOS);
    });

    return unsubscribe;
  }, [isIOS]);

  // If already installed or dismissed, do not render
  if (isStandalone || isDismissed) {
    return null;
  }

  // If browser cannot install and is not iOS, do not render
  if (!canInstall && !isIOS) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSModal(true);
      return;
    }

    const res = await promptPWAInstall();
    if (res?.outcome === 'accepted') {
      setIsDismissed(true);
      sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    }
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
  };

  return (
    <>
      <aside
        aria-label="تثبيت التطبيق"
        className="fixed bottom-3 left-3 right-3 sm:left-auto sm:bottom-6 sm:right-6 z-50 animate-in fade-in slide-in-from-bottom-5 duration-300 sm:w-full sm:max-w-md"
      >
        <div className="bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-[0_12px_36px_rgba(15,39,71,0.18)] rounded-2xl p-2.5 sm:p-3.5 flex items-center gap-2.5 sm:gap-3">
          {/* App Icon */}
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-teal-800 to-emerald-900 text-white flex items-center justify-center shadow-xs shrink-0 overflow-hidden p-1.5">
            <img
              src="/pwa-192x192.png"
              alt="شعار التطبيق"
              className="w-full h-full object-contain"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
            <GraduationCap className="w-6 h-6 text-white hidden only:block" />
          </div>

          {/* Texts */}
          <div className="flex-1 min-w-0 text-right font-cairo">
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
              تثبيت مساعد البحث
            </h4>
            <p className="text-[11px] sm:text-xs text-slate-500 truncate font-medium">
              وصول سريع وتصفح أسرع دون اتصال
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-3 py-1.5 bg-gradient-to-r from-teal-800 to-emerald-700 hover:from-teal-900 hover:to-emerald-800 text-white text-xs sm:text-sm font-bold font-cairo rounded-xl shadow-xs hover:shadow transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تثبيت</span>
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              title="إغلاق"
              aria-label="إغلاق التنبيه"
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* iOS Safari Installation Guide Modal */}
      {showIOSModal && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in"
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-slate-200 shadow-2xl relative text-right">
            <button
              onClick={() => setShowIOSModal(false)}
              className="absolute top-4 left-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4">
              <Smartphone className="w-6 h-6" />
            </div>

            <h3 className="text-base font-bold text-slate-900 font-cairo mb-2">
              تثبيت التطبيق على iPhone أو iPad
            </h3>
            <p className="text-xs text-slate-500 font-amiri leading-relaxed mb-4">
              يمكنك تشغيل المنصة كتطبيق أصلي ومستقل بدون شريط المتصفح عبر الخطوات التالية:
            </p>

            <div className="space-y-3 text-xs text-slate-700 font-cairo">
              <div className="flex items-start gap-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <div className="w-6 h-6 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Share className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="font-bold block">1. اضغط على زر المشاركة</span>
                  <span className="text-xs text-slate-500">موجود في أسفل شاشة المتصفح Safari.</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <div className="w-6 h-6 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center shrink-0 mt-0.5">
                  <PlusSquare className="w-3.5 h-3.5" />
                </div>
                <div>
                  <span className="font-bold block">2. اختر "إضافة إلى الصفحة الرئيسية"</span>
                  <span className="text-xs text-slate-500">(Add to Home Screen).</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <div className="w-6 h-6 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                  ٣
                </div>
                <div>
                  <span className="font-bold block">3. اضغط على "إضافة" (Add)</span>
                  <span className="text-xs text-slate-500">سيظهر التطبيق فوراً على شاشتك الرئيسية.</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowIOSModal(false)}
              className="btn btn-primary w-full mt-5 py-2.5 text-xs font-bold font-cairo"
            >
              فهمت ذلك
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default PWAFloatingBanner;
