import React, { useState } from 'react';

/**
 * Clean SVG Horizontal Bar distribution chart for research metrics
 */
export const ResearchDistributionBar = ({ data = [] }) => {
  // data: [{ label: 'أبحاث مكتملة', count: 12, barColor: '#0F8F83' }, ...]
  const total = data.reduce((acc, item) => acc + (item.count || 0), 0) || 1;

  return (
    <div className="space-y-6 font-cairo w-full flex flex-col justify-center py-2" dir="rtl">
      {/* Horizontal Stacked Progress Bar */}
      <div>
        <div className="flex items-center justify-between text-xs text-slate-500 font-tajawal mb-2">
          <span>شريط التوزيع النسبي</span>
          <span className="font-bold text-slate-700">إجمالي العمليات: {total.toLocaleString('ar-EG')}</span>
        </div>
        <div className="h-4 sm:h-5 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-inner border border-slate-200/50">
          {data.map((item, idx) => {
            const pct = Math.round(((item.count || 0) / total) * 100);
            if (pct === 0) return null;
            return (
              <div
                key={idx}
                className="h-full transition-all duration-500 first:rounded-r-full last:rounded-l-full"
                style={{
                  width: `${pct}%`,
                  backgroundColor: item.barColor || '#0F8F83'
                }}
                title={`${item.label}: ${item.count} (${pct}%)`}
              />
            );
          })}
        </div>
      </div>

      {/* Structured Category Breakdown Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
        {data.map((item, idx) => {
          const pct = Math.round(((item.count || 0) / total) * 100);
          return (
            <div
              key={idx}
              className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 flex flex-col justify-between hover:bg-slate-50/80 transition-colors"
            >
              <div className="flex items-center gap-2 mb-3">
                <span
                  className="w-3 h-3 rounded-full shrink-0 shadow-xs"
                  style={{ backgroundColor: item.barColor || '#0F8F83' }}
                />
                <span className="text-xs font-bold text-slate-700 truncate">
                  {item.label}
                </span>
              </div>

              <div className="flex items-baseline justify-between pt-1">
                <span className="text-2xl font-black text-slate-900 font-cairo">
                  {item.count.toLocaleString('ar-EG')}
                </span>
                <span
                  className="text-xs font-bold px-2 py-0.5 rounded-md font-tajawal"
                  style={{
                    backgroundColor: `${item.barColor}15`,
                    color: item.barColor
                  }}
                >
                  {pct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Large, Clean SVG Area Trend Chart for activity / researches over time
 */
export const ActivityTrendChart = ({ points = [] }) => {
  // points: [{ label: 'السبت', value: 4 }, { label: 'الأحد', value: 8 }, ...]
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!points || points.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-slate-400 font-cairo">
        لا توجد بيانات كافية لعرض مسار النشاط
      </div>
    );
  }

  const values = points.map((p) => p.value);
  const maxVal = Math.max(...values, 5);
  const minVal = 0;
  const range = maxVal - minVal || 1;

  const width = 600;
  const height = 220;
  const padX = 40;
  const padY = 25;
  const chartW = width - padX * 2;
  const chartH = height - padY * 2;

  // RTL-friendly coordinates: in RTL, day 0 (start of period) is at right edge, or right-to-left
  const coords = points.map((p, idx) => {
    const step = chartW / (points.length - 1 || 1);
    // Right to left chronology
    const x = width - padX - idx * step;
    const y = height - padY - ((p.value - minVal) / range) * chartH;
    return { x, y, ...p };
  });

  // Construct SVG path line & area
  const linePath = coords.reduce((acc, c, idx) => {
    return idx === 0 ? `M ${c.x} ${c.y}` : `${acc} L ${c.x} ${c.y}`;
  }, '');

  const firstC = coords[0];
  const lastC = coords[coords.length - 1];
  const areaPath = `${linePath} L ${lastC.x} ${height - padY} L ${firstC.x} ${height - padY} Z`;

  return (
    <div className="w-full font-cairo" dir="rtl">
      <div className="relative w-full aspect-[600/220] min-h-[200px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="premiumTrendGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0F8F83" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0F8F83" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid lines */}
          <line
            x1={padX}
            y1={padY}
            x2={width - padX}
            y2={padY}
            stroke="#f1f5f9"
            strokeDasharray="4 4"
          />
          <line
            x1={padX}
            y1={padY + chartH / 2}
            x2={width - padX}
            y2={padY + chartH / 2}
            stroke="#f1f5f9"
            strokeDasharray="4 4"
          />
          <line
            x1={padX}
            y1={height - padY}
            x2={width - padX}
            y2={height - padY}
            stroke="#e2e8f0"
          />

          {/* Area Fill */}
          <path d={areaPath} fill="url(#premiumTrendGradient)" />

          {/* Smooth Stroke Line */}
          <path
            d={linePath}
            fill="none"
            stroke="#0F8F83"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data Points */}
          {coords.map((c, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g key={idx}>
                {isHovered && (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={9}
                    fill="#0F8F83"
                    fillOpacity="0.15"
                  />
                )}
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={isHovered ? 6 : 4}
                  fill="#ffffff"
                  stroke="#0F8F83"
                  strokeWidth={isHovered ? 3.5 : 2.5}
                  className="transition-all duration-150 cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                />
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {hoveredIdx !== null && coords[hoveredIdx] && (
          <div
            className="absolute z-10 -translate-x-1/2 -translate-y-full mb-3 bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-xl pointer-events-none transition-all duration-150 whitespace-nowrap"
            style={{
              left: `${(coords[hoveredIdx].x / width) * 100}%`,
              top: `${(coords[hoveredIdx].y / height) * 100}%`
            }}
          >
            <div className="text-[11px] text-slate-300 font-tajawal">{coords[hoveredIdx].label}</div>
            <div className="text-teal-300 font-cairo font-black text-xs">
              {coords[hoveredIdx].value} عملية مسجلة
            </div>
          </div>
        )}
      </div>

      {/* X-Axis Labels */}
      <div className="flex justify-between items-center px-8 pt-3 text-xs text-slate-400 font-tajawal">
        {coords.map((c, idx) => (
          <span
            key={idx}
            className={`transition-colors ${hoveredIdx === idx ? 'text-teal-700 font-bold' : ''}`}
          >
            {c.label}
          </span>
        ))}
      </div>
    </div>
  );
};
