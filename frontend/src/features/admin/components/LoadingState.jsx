import React from 'react';
import { Loader2 } from 'lucide-react';

export const TableSkeleton = ({ rows = 5, columns = 5 }) => {
  return (
    <div className="w-full animate-pulse font-cairo" dir="rtl">
      <div className="h-10 bg-slate-100 rounded-t-xl mb-2" />
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="flex items-center gap-4 py-3.5 border-b border-slate-100 px-4">
          {Array.from({ length: columns }).map((_, cIdx) => (
            <div
              key={cIdx}
              className="h-4 bg-slate-100 rounded"
              style={{ width: `${Math.max(40, 100 - cIdx * 15)}%` }}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

export const CardSkeleton = () => {
  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-xs animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <div className="w-10 h-10 rounded-xl bg-slate-100" />
        <div className="w-14 h-4 rounded bg-slate-100" />
      </div>
      <div className="w-20 h-7 rounded bg-slate-100 mb-2" />
      <div className="w-32 h-3 rounded bg-slate-100" />
    </div>
  );
};

const LoadingState = ({ message = 'جاري تحميل البيانات...', fullPage = false }) => {
  if (fullPage) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-center font-cairo" dir="rtl">
        <Loader2 className="w-9 h-9 animate-spin text-[#0F8F83] mb-3" />
        <span className="text-sm font-bold text-slate-700">{message}</span>
      </div>
    );
  }

  return (
    <div className="py-12 flex flex-col items-center justify-center text-center font-cairo" dir="rtl">
      <Loader2 className="w-7 h-7 animate-spin text-[#0F8F83] mb-2.5" />
      <span className="text-xs font-medium text-slate-500">{message}</span>
    </div>
  );
};

export default LoadingState;
