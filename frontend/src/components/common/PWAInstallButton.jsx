import React, { useState, useEffect } from 'react';
import { Download, Smartphone, X, Share, PlusSquare } from 'lucide-react';
import {
  promptPWAInstall,
  isPWAInstalled,
  isIOSBrowser,
  subscribeToPWAInstall,
  subscribeToPWAInstalled
} from '../../utils/pwaManager';

const PWAInstallButton = ({ className = '', mobile = false, isDark = false }) => {
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(() => isPWAInstalled());
  const [showIOSModal, setShowIOSModal] = useState(false);
  const isIOS = isIOSBrowser();

  useEffect(() => {
    const unsubInstalled = subscribeToPWAInstalled((installed) => {
      setIsInstalled(installed);
    });

    const unsubPrompt = subscribeToPWAInstall((available) => {
      setCanInstall(available || isIOS);
    });

    return () => {
      unsubInstalled();
      unsubPrompt();
    };
  }, [isIOS]);

  // If already installed as an app, hide the install button permanently
  if (isInstalled) {
    return null;
  }

  // If browser doesn't support installation prompt and not iOS, hide
  if (!canInstall && !isIOS) {
    return null;
  }

  const handleClick = async () => {
    if (isIOS) {
      setShowIOSModal(true);
      return;
    }

    await promptPWAInstall();
  };

  return (
    <>
      {mobile ? (
        <button
          type="button"
          onClick={handleClick}
          className={`btn ${isDark ? 'bg-white/10 text-emerald-200 border border-white/15' : 'bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200/80'} w-full py-2.5 text-sm flex items-center justify-center gap-2 transition-all ${className}`}
        >
          <Download className={`w-4 h-4 ${isDark ? 'text-emerald-300' : 'text-teal-700'}`} />
          <span>تثبيت التطبيق (PWA)</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          title="تثبيت المنصة كتطبيق على جهازك"
          className={`text-xs font-bold py-1.5 px-3 rounded-lg transition-all flex items-center gap-2 cursor-pointer ${
            isDark
              ? 'bg-slate-900/90 text-white hover:bg-slate-800 border border-emerald-500/40 hover:border-emerald-400 shadow-sm'
              : 'bg-teal-50 text-teal-800 hover:bg-teal-100 border border-teal-200/80 hover:shadow-2xs'
          } ${className}`}
        >
          <Download className={`w-3.5 h-3.5 ${isDark ? 'text-emerald-400' : 'text-teal-700'}`} />
          <span className="font-bold">تثبيت التطبيق</span>
        </button>
      )}

      {/* iOS Instructions Modal */}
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
              className="btn btn-primary w-full mt-5 py-2.5 text-xs font-bold"
            >
              فهمت ذلك
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default PWAInstallButton;
