import React from 'react';
import { useAdminLang } from '../context/AdminLanguageContext';

const AdminHeader = ({
  title,
  subtitle,
  actions,
  badge
}) => {
  const { isRtl } = useAdminLang();

  return (
    <div
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 sm:pb-6 mb-5 sm:mb-8 border-b border-[#E5EAF2] dark:border-slate-800"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div>
        <div className="flex items-center gap-2.5 sm:gap-3">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#142B4A] dark:text-white tracking-tight">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium mt-1 leading-normal">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 flex-wrap">
          {actions}
        </div>
      )}
    </div>
  );
};

export default AdminHeader;
