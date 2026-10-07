import React from 'react';
import { ShieldAlert, ShieldCheck, Edit3, User } from 'lucide-react';

const ROLE_CONFIGS = {
  super_admin: {
    label: 'مدير عام',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    icon: ShieldAlert
  },
  admin: {
    label: 'مسؤول',
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-200',
    icon: ShieldCheck
  },
  editor: {
    label: 'محرر',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    icon: Edit3
  },
  user: {
    label: 'باحث',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    icon: User
  }
};

const RoleBadge = ({ role, showIcon = true, size = 'sm', className = '' }) => {
  const normalized = (role || 'user').toLowerCase().trim();
  const config = ROLE_CONFIGS[normalized] || ROLE_CONFIGS.user;
  const Icon = config.icon;

  const sizeClasses = size === 'xs'
    ? 'text-[11px] px-2 py-0.5 gap-1'
    : size === 'md'
      ? 'text-xs px-3 py-1 gap-1.5'
      : 'text-xs px-2.5 py-0.5 gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-bold rounded-lg border ${config.bg} ${config.text} ${config.border} ${sizeClasses} ${className}`}
      dir="rtl"
    >
      {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      <span>{config.label}</span>
    </span>
  );
};

export default RoleBadge;
