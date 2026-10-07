import React from 'react';

const ChartCard = ({
  title,
  subtitle,
  children,
  action,
  className = ''
}) => {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 sm:p-7 font-cairo flex flex-col justify-between ${className}`}
      dir="rtl"
    >
      {/* Title & Subtitle Area with generous breathing room */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-500 font-tajawal mt-1 leading-normal">
              {subtitle}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      {/* Chart Viewport */}
      <div className="w-full flex-1 flex flex-col justify-center">
        {children}
      </div>
    </div>
  );
};

export default ChartCard;
