import React from 'react';
import { useAdminLang } from '../context/AdminLanguageContext';

const SettingsCard = ({
  title,
  description,
  icon: Icon,
  children,
  actions,
  footer,
  className = ''
}) => {
  const { isRtl } = useAdminLang();

  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden transition-all duration-200 min-w-0 ${className}`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {(title || Icon || actions) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3.5 min-w-0">
            {Icon && (
              <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800/40 flex items-center justify-center text-[#0F8F83] dark:text-teal-300 shrink-0 shadow-2xs">
                <Icon className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight truncate">
                {title}
              </h3>
              {description && (
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
          </div>

          {actions && (
            <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
              {actions}
            </div>
          )}
        </div>
      )}

      <div className="p-5 sm:p-7 space-y-6 min-w-0">
        {children}
      </div>

      {footer && (
        <div className="px-5 sm:px-7 py-4 bg-slate-50/80 dark:bg-slate-850 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          {footer}
        </div>
      )}
    </div>
  );
};

export default SettingsCard;
