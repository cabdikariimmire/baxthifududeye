import React from 'react';
import { CheckCircle2, XCircle, Clock, AlertTriangle, FileText } from 'lucide-react';

const STATUS_CONFIGS = {
  active: {
    label: 'نشط',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    icon: CheckCircle2
  },
  inactive: {
    label: 'غير نشط',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
    icon: XCircle
  },
  suspended: {
    label: 'موقوف',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
    icon: AlertTriangle
  },
  completed: {
    label: 'مكتمل',
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    border: 'border-teal-200',
    dot: 'bg-teal-500',
    icon: CheckCircle2
  },
  in_progress: {
    label: 'قيد الإعداد',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
    icon: Clock
  },
  draft: {
    label: 'مسودة',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    icon: FileText
  },
  published: {
    label: 'منشور',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    icon: CheckCircle2
  }
};

const StatusBadge = ({ status, size = 'sm', showDot = true, showIcon = false, className = '' }) => {
  const normalized = (status || '').toLowerCase().trim();
  const config = STATUS_CONFIGS[normalized] || {
    label: status || 'غير محدد',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
    icon: Clock
  };

  const Icon = config.icon;
  const sizeClasses = size === 'xs' 
    ? 'text-[11px] px-2 py-0.5 gap-1' 
    : size === 'md' 
      ? 'text-xs px-3 py-1 gap-1.5' 
      : 'text-xs px-2.5 py-0.5 gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${config.bg} ${config.text} ${config.border} ${sizeClasses} ${className}`}
      dir="rtl"
    >
      {showDot && !showIcon && (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dot}`} />
      )}
      {showIcon && (
        <Icon className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>{config.label}</span>
    </span>
  );
};

export default StatusBadge;
