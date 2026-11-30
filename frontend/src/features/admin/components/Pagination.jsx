import React from 'react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { useAdminLang } from '../context/AdminLanguageContext';

const Pagination = ({
  page = 1,
  totalPages = 1,
  totalItems,
  pageSize = 10,
  onPageChange
}) => {
  const { isRtl, t } = useAdminLang();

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
      className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 bg-white border-t border-slate-100 text-xs font-semibold"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Summary Info */}
      <div className="text-slate-500">
        {totalItems ? (
          <span>
            {t('Showing ', 'عرض ')}
            <span className="font-bold text-slate-800">{startItem}</span>
            {t(' to ', ' إلى ')}
            <span className="font-bold text-slate-800">{endItem}</span>
            {t(' of ', ' من إجمالي ')}
            <span className="font-bold text-slate-800">{totalItems}</span>
            {t(' results', ' سجل')}
          </span>
        ) : (
          <span>
            {t('Page ', 'الصفحة ')}
            <span className="font-bold text-slate-800">{page}</span>
            {t(' of ', ' من ')}
            <span className="font-bold text-slate-800">{totalPages}</span>
          </span>
        )}
      </div>

      {/* Page Buttons */}
      <div className="flex items-center gap-1.5 select-none">
        {/* Previous Button */}
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          aria-label={t('Previous Page', 'الصفحة السابقة')}
        >
          {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        {/* Numbered Buttons */}
        {pages.map((p, idx) => {
          if (p === '...') {
            return (
              <span key={`dots-${idx}`} className="px-2 py-1 text-slate-400">
                ...
              </span>
            );
          }

          const isActive = p === page;

          return (
            <button
              key={`page-${p}`}
              onClick={() => onPageChange(p)}
              className={`min-w-8 h-8 px-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-[#0F9F92] to-[#12B8A6] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {p}
            </button>
          );
        })}

        {/* Next Button */}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          aria-label={t('Next Page', 'الصفحة التالية')}
        >
          {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};

export default Pagination;
