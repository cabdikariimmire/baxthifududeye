import React from 'react';
import { useAuth } from '../../../features/auth/AuthContext';
import RoleBadge from './RoleBadge';

const AdminHeader = ({
  title,
  subtitle,
  actions,
  badge
}) => {
  const { user } = useAuth();

  return (
    <div
      className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-8 border-b border-slate-200/80 font-cairo"
      dir="rtl"
    >
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {title}
          </h1>
          {badge}
        </div>
        {subtitle && (
          <p className="text-xs sm:text-sm text-slate-500 font-tajawal mt-1.5 leading-normal">
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {actions}
      </div>
    </div>
  );
};

export default AdminHeader;
