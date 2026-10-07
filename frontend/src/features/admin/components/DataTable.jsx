import React from 'react';
import { TableSkeleton } from './LoadingState';
import EmptyState from './EmptyState';

const DataTable = ({
  title,
  subtitle,
  headerAction,
  icon: Icon,
  columns = [],
  data = [],
  loading = false,
  emptyTitle = 'لا توجد بيانات متاحة',
  emptyDescription = 'لم يتم العثور على سجلات مطابقة في الوقت الحالي.',
  keyField = '_id',
  onRowClick,
  className = '',
  footer
}) => {
  return (
    <div
      className={`bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col font-cairo ${className}`}
      dir="rtl"
    >
      {/* Optional Card Header */}
      {(title || headerAction) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 sm:p-6 border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100/80 flex items-center justify-center text-[#0F8F83] shrink-0">
                <Icon className="w-5 h-5" />
              </div>
            )}
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs sm:text-sm text-slate-500 font-tajawal mt-0.5">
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

      {/* Table Content with Spacious Padding and Consistent Row Heights */}
      <div className="overflow-x-auto w-full">
        <table className="w-full text-right border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-slate-50/70 border-b border-slate-200/80 text-xs font-bold text-slate-500 uppercase tracking-wider">
              {columns.map((col) => (
                <th
                  key={col.key || col.label}
                  className={`py-4 px-6 ${
                    col.align === 'center'
                      ? 'text-center'
                      : col.align === 'left'
                        ? 'text-left'
                        : 'text-right'
                  }`}
                  style={{ width: col.width || 'auto' }}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="p-6">
                  <TableSkeleton rows={5} columns={columns.length} />
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-8">
                  <EmptyState title={emptyTitle} description={emptyDescription} />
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
                      onRowClick ? 'cursor-pointer hover:bg-slate-50/70' : 'hover:bg-slate-50/40'
                    }`}
                  >
                    {columns.map((col) => {
                      const value = row[col.key];
                      const rendered = col.render ? col.render(value, row, rIdx) : (value ?? '—');
                      return (
                        <td
                          key={col.key || col.label}
                          className={`py-4 px-6 font-tajawal align-middle ${
                            col.align === 'center'
                              ? 'text-center'
                              : col.align === 'left'
                                ? 'text-left'
                                : 'text-right'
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

      {footer && <div className="border-t border-slate-100">{footer}</div>}
    </div>
  );
};

export default DataTable;
