import React from 'react';

const FormField = ({
  label,
  description,
  error,
  required = false,
  children,
  className = '',
  id
}) => {
  return (
    <div className={`space-y-2 font-cairo ${className}`} dir="rtl">
      {label && (
        <div className="flex items-center justify-between">
          <label
            htmlFor={id}
            className="block text-xs sm:text-sm font-bold text-slate-800 font-cairo"
          >
            {label}
            {required && <span className="text-rose-500 mr-1">*</span>}
          </label>
        </div>
      )}

      {children}

      {description && !error && (
        <p className="text-xs text-slate-500 font-tajawal leading-relaxed">
          {description}
        </p>
      )}

      {error && (
        <p className="text-xs text-rose-600 font-bold font-tajawal flex items-center gap-1.5">
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};

export default FormField;
