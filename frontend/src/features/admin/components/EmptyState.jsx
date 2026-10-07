import React from 'react';
import { Inbox } from 'lucide-react';

const EmptyState = ({
  icon: Icon = Inbox,
  title = 'لا توجد بيانات متاحة',
  description = 'لم يتم العثور على أي نتائج في الوقت الحالي.',
  actionText,
  onAction,
  className = ''
}) => {
  return (
    <div
      className={`py-12 px-4 text-center font-cairo ${className}`}
      dir="rtl"
    >
      <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-slate-100 border border-slate-200/80 flex items-center justify-center text-slate-400">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="text-base font-bold text-slate-800 mb-1">
        {title}
      </h3>
      <p className="text-xs text-slate-500 max-w-sm mx-auto font-tajawal leading-relaxed mb-4">
        {description}
      </p>
      {actionText && onAction && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F8F83] hover:bg-[#0d7b70] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
        >
          {actionText}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
