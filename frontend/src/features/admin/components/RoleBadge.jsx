import React from 'react';
import { ShieldAlert, ShieldCheck, Edit3, User, GraduationCap } from 'lucide-react';
import { useAdminLang } from '../context/AdminLanguageContext';

const ROLE_CONFIGS = {
  super_admin: {
    labelEn: 'Super Admin',
    labelAr: 'مدير عام',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    icon: ShieldAlert
  },
  admin: {
    labelEn: 'Administrator',
    labelAr: 'مسؤول',
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-200',
    icon: ShieldCheck
  },
  editor: {
    labelEn: 'Editor',
    labelAr: 'محرر',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    icon: Edit3
  },
  researcher: {
    labelEn: 'Researcher',
    labelAr: 'باحث',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    icon: User
  },
  student: {
    labelEn: 'Student',
    labelAr: 'طالب',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    icon: GraduationCap
  },
  user: {
    labelEn: 'Researcher',
    labelAr: 'باحث',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    icon: User
  }
};

const RoleBadge = ({ role, showIcon = false, size = 'sm', className = '' }) => {
  const { isRtl } = useAdminLang();
  const normalized = (role || 'user').toLowerCase().trim();
  const config = ROLE_CONFIGS[normalized] || ROLE_CONFIGS.user;
  const Icon = config.icon;

  const sizeClasses = size === 'xs'
    ? 'text-[11px] px-2 py-0.5'
    : size === 'md'
      ? 'text-xs px-3 py-1'
      : 'text-xs px-2.5 py-0.5';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold rounded-lg border ${config.bg} ${config.text} ${config.border} ${sizeClasses} ${className}`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      <span>{isRtl ? config.labelAr : config.labelEn}</span>
    </span>
  );
};

export default RoleBadge;
