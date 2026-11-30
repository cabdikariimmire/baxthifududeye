import React from 'react';
import { CheckCircle2, XCircle, Clock, AlertTriangle, FileText } from 'lucide-react';
import { useAdminLang } from '../context/AdminLanguageContext';

const STATUS_CONFIGS = {
  active: {
    labelEn: 'Active',
    labelAr: 'نشط',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    icon: CheckCircle2
  },
  inactive: {
    labelEn: 'Inactive',
    labelAr: 'غير نشط',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
    icon: XCircle
  },
  suspended: {
    labelEn: 'Suspended',
    labelAr: 'موقوف',
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    dot: 'bg-rose-500',
    icon: AlertTriangle
  },
  ready: {
    labelEn: 'Completed',
    labelAr: 'مكتمل',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    icon: CheckCircle2
  },
  exported: {
    labelEn: 'Completed',
    labelAr: 'مكتمل',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    icon: CheckCircle2
  },
  completed: {
    labelEn: 'Completed',
    labelAr: 'مكتمل',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    icon: CheckCircle2
  },
  in_progress: {
    labelEn: 'In Progress',
    labelAr: 'قيد الإعداد',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    icon: Clock
  },
  draft: {
    labelEn: 'Draft',
    labelAr: 'مسودة',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-200',
    dot: 'bg-slate-400',
    icon: FileText
  },
  published: {
    labelEn: 'Published',
    labelAr: 'منشور',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    icon: CheckCircle2
  }
};

const StatusBadge = ({
  status,
  showDot = false,
  showIcon = false,
  size = 'sm',
  className = ''
}) => {
  const { isRtl } = useAdminLang();
  const normalized = (status || 'draft').toLowerCase().trim();
  const config = STATUS_CONFIGS[normalized] || STATUS_CONFIGS.draft;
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
      {showDot && (
        <span className={`w-1.5 h-1.5 rounded-full ${config.dot} shrink-0`} />
      )}
      {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      <span>{isRtl ? config.labelAr : config.labelEn}</span>
    </span>
  );
};

export default StatusBadge;
