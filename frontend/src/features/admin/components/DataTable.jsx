import React from 'react';
import { TableSkeleton } from './LoadingState';
import EmptyState from './EmptyState';
import { useAdminLang } from '../context/AdminLanguageContext';

const DataTable = ({
  title,
  subtitle,
  headerAction,
  icon: Icon,
  columns = [],
  data = [],
  loading = false,
  emptyTitle,
  emptyDescription,
  keyField = '_id',
  onRowClick,
  className = '',
  footer
}) => {
  const { isRtl, t } = useAdminLang();

  const defaultEmptyTitle = emptyTitle || t('No records found', 'لا توجد بيانات متاحة');
  const defaultEmptyDesc = emptyDescription || t('No matching entries found at this time.', 'لم يتم العثور على سجلات مطابقة في الوقت الحالي.');

  return (
    <div
      className={`bg-white dark:bg-[#0B132B] rounded-3xl border border-[#E5EAF2] dark:border-slate-800 shadow-xs overflow-hidden flex flex-col transition-colors ${className}`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Optional Card Header */}
      {(title || headerAction) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-[#0B132B] transition-colors">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-100 dark:border-teal-800/50 flex items-center justify-center text-[#0F9F92] dark:text-teal-400 shrink-0">
                <Icon className="w-5 h-5" />
              </div>
            )}
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          {headerAction && (
            <div className="flex items-center gap-2 shrink-0">
              {headerAction}
            </div>
          )}
        </div>
      )}

      {/* Table Content */}
      <div className="overflow-x-auto w-full">
        <table className={`w-full ${isRtl ? 'text-right' : 'text-left'} border-collapse min-w-[700px]`}>
          <thead>
            <tr className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              {columns.map((col) => (
                <th
                  key={col.key || col.label}
                  className={`py-3.5 px-6 ${
                    col.align === 'center'
                      ? 'text-center'
                      : col.align === 'left'
                        ? 'text-left'
                        : col.align === 'right'
                          ? 'text-right'
                          : isRtl ? 'text-right' : 'text-left'
                  }`}
                  style={{ width: col.width || 'auto' }}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="p-6">
                  <TableSkeleton rows={5} columns={columns.length} />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-8">
                  <EmptyState title={defaultEmptyTitle} description={defaultEmptyDesc} />
                </td>
              </tr>
            ) : (
              data.map((row, rIdx) => {
                const rowKey = row[keyField] || row.id || `row-${rIdx}`;
                return (
                  <tr
                    key={rowKey}
                    onClick={() => onRowClick && onRowClick(row)}
                    className={`transition-colors duration-150 ${
                      onRowClick ? 'cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-800/50' : 'hover:bg-slate-50/50 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    {columns.map((col) => {
                      const value = row[col.key];
                      const rendered = col.render ? col.render(value, row, rIdx) : (value ?? '—');
                      return (
                        <td
                          key={col.key || col.label}
                          className={`py-4 px-6 align-middle ${
                            col.align === 'center'
                              ? 'text-center'
                              : col.align === 'left'
                                ? 'text-left'
                                : col.align === 'right'
                                  ? 'text-right'
                                  : isRtl ? 'text-right' : 'text-left'
                          }`}
                        >
                          {rendered}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {footer && <div className="border-t border-slate-100 dark:border-slate-800">{footer}</div>}
    </div>
  );
};

export default DataTable;
