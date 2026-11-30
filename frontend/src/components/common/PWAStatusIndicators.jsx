import React, { useState, useEffect } from 'react';
import { RefreshCw, WifiOff, Wifi, Download, X } from 'lucide-react';
import { subscribeToPWAUpdates, applyPWAUpdate } from '../../utils/pwaManager';

export const PWAUpdateNotification = () => {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    return subscribeToPWAUpdates((available) => {
      setUpdateAvailable(available);
    });
  }, []);

  if (!updateAvailable) return null;

  const handleUpdate = () => {
    setApplying(true);
    applyPWAUpdate();
  };

  return (
    <div
      role="alert"
      dir="rtl"
      className="fixed bottom-4 left-4 z-50 max-w-sm bg-slate-900 text-white rounded-2xl p-4 shadow-2xl border border-slate-700/80 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
        <RefreshCw className={`w-5 h-5 ${applying ? 'animate-spin' : ''}`} />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-bold text-white font-cairo">تحديث جديد متوفر</h4>
        <p className="text-xs text-slate-300 font-amiri leading-tight mt-0.5">
          تم تنزيل إصدار أحدث للمنصة لتحسين الأداء والميزات.
        </p>
      </div>
      <button
        onClick={handleUpdate}
        disabled={applying}
        className="btn bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold py-2 px-3 rounded-xl shrink-0 transition-colors shadow-sm"
      >
        {applying ? 'جاري التحديث...' : 'تحديث الآن'}
      </button>
    </div>
  );
};

export const PWAOfflineIndicator = () => {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [showRestored, setShowRestored] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setShowRestored(true);
      const timer = setTimeout(() => {
        setShowRestored(false);
      }, 3500);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOffline(true);
      setShowRestored(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (showRestored) {
    return (
      <div
        dir="rtl"
        className="fixed top-20 right-4 left-4 sm:left-auto sm:right-6 z-50 bg-emerald-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 max-w-md animate-in fade-in slide-in-from-top-2 duration-200"
      >
        <Wifi className="w-4 h-4 shrink-0" />
        <span>تمت استعادة الاتصال بالإنترنت بنجاح.</span>
      </div>
    );
  }

  if (!isOffline) return null;

  return (
    <div
      dir="rtl"
      role="status"
      className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 border-b border-amber-600 shadow-xs z-50 sticky top-0"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-slate-950" />
      <span>
        أنت تتصفح في الوضع غير المتصل (Offline). العمليات السحابية كالحفظ وصياغة الذكاء الاصطناعي وتصدير PDF تتطلب اتصالاً بالإنترنت.
      </span>
    </div>
  );
};
