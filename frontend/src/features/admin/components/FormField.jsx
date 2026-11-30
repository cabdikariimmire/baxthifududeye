import React from 'react';
import { useAdminLang } from '../context/AdminLanguageContext';

const FormField = ({
  label,
  description,
  error,
  required = false,
  children,
  className = '',
  id
}) => {
  const { isRtl } = useAdminLang();

  return (
    <div className={`space-y-1.5 min-w-0 ${className}`} dir={isRtl ? 'rtl' : 'ltr'}>
      {label && (
        <div className="flex items-center justify-between">
          <label
            htmlFor={id}
            className="block text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-200"
          >
            {label}
            {required && <span className="text-rose-500 mx-1">*</span>}
          </label>
        </div>
      )}

      {children}

      {description && !error && (
        <p className="text-[11px] sm:text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
          {description}
        </p>
      )}

      {error && (
        <p className="text-[11px] sm:text-xs text-rose-500 font-bold flex items-center gap-1.5">
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};

export default FormField;
