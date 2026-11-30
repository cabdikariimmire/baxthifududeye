import React, { useEffect } from 'react';
import { AlertTriangle, Info, CheckCircle2, X } from 'lucide-react';
import { useAdminLang } from '../context/AdminLanguageContext';

const ConfirmationDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText,
  type = 'danger', // 'danger' | 'warning' | 'primary'
  loading = false
}) => {
  const { isRtl, t } = useAdminLang();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const defaultConfirmText = confirmText || t('Confirm', 'تأكيد');
  const defaultCancelText = cancelText || t('Cancel', 'إلغاء');

  const typeConfig = {
    danger: {
      icon: AlertTriangle,
      iconColor: 'text-rose-600',
      iconBg: 'bg-rose-50 border-rose-100',
      confirmBtn: 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20'
    },
    warning: {
      icon: AlertTriangle,
      iconColor: 'text-amber-600',
      iconBg: 'bg-amber-50 border-amber-100',
      confirmBtn: 'bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/20'
    },
    primary: {
      icon: Info,
      iconColor: 'text-[#0F9F92]',
      iconBg: 'bg-teal-50 border-teal-100',
      confirmBtn: 'bg-gradient-to-r from-[#0F9F92] to-[#12B8A6] text-white shadow-[#0F9F92]/20'
    }
  }[type] || {
    icon: Info,
    iconColor: 'text-slate-600',
    iconBg: 'bg-slate-50 border-slate-100',
    confirmBtn: 'bg-slate-800 hover:bg-slate-900 text-white shadow-slate-800/20'
  };

  const Icon = typeConfig.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div
        className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 transform transition-all duration-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 ${typeConfig.iconBg} ${typeConfig.iconColor}`}>
              <Icon className="w-5 h-5" />
            </div>
            <h3 id="dialog-title" className="text-base sm:text-lg font-bold text-slate-900">
              {title}
            </h3>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
            aria-label={t('Close dialog', 'إغلاق النافذة')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6 font-medium">
          {message}
        </p>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {defaultCancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2 ${typeConfig.confirmBtn}`}
          >
            {loading ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>{t('Processing...', 'جاري التنفيذ...')}</span>
              </>
            ) : (
              <span>{defaultConfirmText}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationDialog;
