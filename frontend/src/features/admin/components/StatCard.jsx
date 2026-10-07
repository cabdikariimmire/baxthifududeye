import React from 'react';

const COLOR_VARIANTS = {
  teal: {
    iconBg: 'bg-teal-50 text-[#0F8F83] border-teal-100/80',
    borderHover: 'hover:border-teal-300'
  },
  blue: {
    iconBg: 'bg-blue-50 text-blue-600 border-blue-100/80',
    borderHover: 'hover:border-blue-300'
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100/80',
    borderHover: 'hover:border-emerald-300'
  },
  indigo: {
    iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-100/80',
    borderHover: 'hover:border-indigo-300'
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-600 border-amber-100/80',
    borderHover: 'hover:border-amber-300'
  }
};

const StatCard = ({
  title,
  value,
  icon: Icon,
  subtitle,
  color = 'teal',
  loading = false,
  className = ''
}) => {
  const variant = COLOR_VARIANTS[color] || COLOR_VARIANTS.teal;

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/70 shadow-xs animate-pulse">
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100" />
          <div className="w-20 h-4 rounded bg-slate-100" />
        </div>
        <div className="w-28 h-9 rounded bg-slate-100 my-3" />
        <div className="w-36 h-3 rounded bg-slate-100" />
      </div>
    );
  }

  return (
    <div
      className={`bg-white rounded-2xl p-6 sm:p-7 border border-slate-200/70 shadow-xs hover:shadow-sm transition-all duration-200 flex flex-col justify-between ${variant.borderHover} ${className}`}
      dir="rtl"
    >
      {/* Top Header: Icon & Label */}
      <div className="flex items-center justify-between gap-3 mb-4">
        {Icon && (
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center border shrink-0 ${variant.iconBg}`}>
            <Icon className="w-6 h-6" />
          </div>
        )}
        <span className="text-sm font-bold text-slate-600 font-cairo text-left">
          {title}
        </span>
      </div>

      {/* Center: Large Dominant Number */}
      <div className="my-1.5">
        <div className="text-3xl sm:text-4xl font-black text-slate-900 font-cairo tracking-tight">
          {typeof value === 'number' ? value.toLocaleString('ar-EG') : (value || '0')}
        </div>
      </div>

      {/* Bottom: Contextual Information */}
      {subtitle && (
        <div className="pt-2 text-xs text-slate-400 font-tajawal font-medium">
          {subtitle}
        </div>
      )}
    </div>
  );
};

export default StatCard;
