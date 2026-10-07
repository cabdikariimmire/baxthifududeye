import React from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';

const Pagination = ({
  page = 1,
  totalPages = 1,
  totalItems,
  pageSize = 10,
  onPageChange
}) => {
  if (totalPages <= 1 && !totalItems) return null;

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems || page * pageSize);

  // Generate page numbers
  const getPageNumbers = () => {
    const pages = [];
    const delta = 1;
    for (
      let i = Math.max(2, page - delta);
      i <= Math.min(totalPages - 1, page + delta);
      i++
    ) {
      pages.push(i);
    }

    if (page - delta > 2) {
      pages.unshift('...');
    }
    if (page + delta < totalPages - 1) {
      pages.push('...');
    }

    pages.unshift(1);
    if (totalPages > 1) {
      pages.push(totalPages);
    }

    return pages;
  };

  const pages = getPageNumbers();

  return (
    <div
      className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-white border-t border-slate-200/80 font-cairo text-xs"
      dir="rtl"
    >
      {/* Summary Info */}
      <div className="text-slate-500 font-tajawal">
        {totalItems ? (
          <span>
            عرض <span className="font-bold text-slate-800">{startItem}</span> إلى{' '}
            <span className="font-bold text-slate-800">{endItem}</span> من إجمالي{' '}
            <span className="font-bold text-slate-800">{totalItems}</span> سجل
          </span>
        ) : (
          <span>الصفحة {page} من {totalPages}</span>
        )}
      </div>

      {/* Page Controls */}
      <div className="flex items-center gap-1">
        {/* Next button in RTL moves to previous numeric page, or right arrow is previous */}
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4 shrink-0" />
          <span>السابق</span>
        </button>

        <div className="flex items-center gap-1 mx-1">
          {pages.map((p, idx) => {
            if (p === '...') {
              return (
                <span key={`ellipsis-${idx}`} className="px-2 py-1 text-slate-400 select-none">
                  ...
                </span>
              );
            }
            const isActive = p === page;
            return (
              <button
                key={`page-${p}`}
                onClick={() => onPageChange(p)}
                className={`w-8 h-8 rounded-lg font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0F8F83] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <span>التالي</span>
          <ChevronLeft className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
