import React from 'react';

const SettingsCard = ({
  title,
  description,
  icon: Icon,
  children,
  actions,
  footer,
  className = ''
}) => {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden font-cairo ${className}`}
      dir="rtl"
    >
      {(title || Icon || actions) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-6 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3.5">
            {Icon && (
              <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-100/80 flex items-center justify-center text-[#0F8F83] shrink-0">
                <Icon className="w-5 h-5" />
              </div>
            )}
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                {title}
              </h3>
              {description && (
                <p className="text-xs sm:text-sm text-slate-500 font-tajawal mt-0.5">
                  {description}
                </p>
              )}
            </div>
          </div>

          {actions && (
            <div className="flex items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>
      )}

      <div className="p-6 sm:p-7 space-y-6">
        {children}
      </div>

      {footer && (
        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-3">
          {footer}
        </div>
      )}
    </div>
  );
};

export default SettingsCard;
