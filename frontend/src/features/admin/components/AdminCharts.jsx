import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { BarChart2, PieChart as PieIcon, Calendar, ArrowUpRight } from 'lucide-react';
import { useAdminLang } from '../context/AdminLanguageContext';
import { useAdminTheme } from '../context/AdminThemeContext';

const BRAND_PALETTE = ['#0F8F83', '#3B82F6', '#8B5CF6', '#F59E0B', '#10B981', '#F43F5E'];

/**
 * Custom Recharts Tooltip for Research Activity
 */
const CustomAreaTooltip = ({ active, payload, label, isRtl, t, isDark }) => {
  if (active && payload && payload.length) {
    const val = payload[0].value;
    return (
      <div
        className={`p-3 rounded-xl border shadow-xl backdrop-blur-md text-xs ${
          isDark
            ? 'bg-slate-900/95 border-slate-700 text-white'
            : 'bg-white/95 border-slate-200 text-slate-800'
        }`}
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        <div className="font-semibold text-slate-400 mb-1">{label}</div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0F8F83]" />
          <span className="font-bold text-sm text-[#0F8F83]">
            {val} {t('Researches', 'أبحاث')}
          </span>
        </div>
      </div>
    );
  }
  return null;
};

/**
 * Research Activity Area Chart (Recharts)
 */
export const ResearchActivitySplineChart = ({
  points = [],
  title,
  subtitle,
  onRangeChange
}) => {
  const { isRtl, t } = useAdminLang();
  const { isDark } = useAdminTheme();
  const [activeRange, setActiveRange] = useState('7d');

  // Sample fallback data if database is fresh
  const samplePoints = [
    { label: 'Mon', labelAr: 'الإثنين', value: 12 },
    { label: 'Tue', labelAr: 'الثلاثاء', value: 24 },
    { label: 'Wed', labelAr: 'الأربعاء', value: 18 },
    { label: 'Thu', labelAr: 'الخميس', value: 38 },
    { label: 'Fri', labelAr: 'الجمعة', value: 45 },
    { label: 'Sat', labelAr: 'السبت', value: 30 },
    { label: 'Sun', labelAr: 'الأحد', value: 52 }
  ];

  const chartData = points && points.length >= 2 ? points : samplePoints;

  const formattedData = chartData.map((pt) => ({
    ...pt,
    displayLabel: isRtl ? (pt.labelAr || pt.label) : pt.label
  }));

  const handleRange = (rangeKey) => {
    setActiveRange(rangeKey);
    if (onRangeChange) onRangeChange(rangeKey);
  };

  const totalInPeriod = chartData.reduce((acc, p) => acc + (p.value || 0), 0);

  return (
    <div
      className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between h-full"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-[#0F8F83] dark:text-teal-400 flex items-center justify-center shadow-xs">
              <BarChart2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                {title || t('Research Activity', 'نشاط إعداد البحوث')}
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                {subtitle ||
                  t(
                    'Created documents and drafts over time',
                    'وثائق ومسودات البحوث المنشأة خلال الفترة'
                  )}
              </p>
            </div>
          </div>
        </div>

        {/* Range Selector Pills */}
        <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl text-xs font-semibold self-start sm:self-auto">
          {[
            { id: '7d', labelEn: '7 Days', labelAr: '7 أيام' },
            { id: '30d', labelEn: '30 Days', labelAr: '30 يوماً' },
            { id: '90d', labelEn: '3 Months', labelAr: '3 أشهر' }
          ].map((r) => (
            <button
              key={r.id}
              onClick={() => handleRange(r.id)}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeRange === r.id
                  ? 'bg-white dark:bg-slate-700 text-[#0F8F83] dark:text-teal-300 font-bold shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isRtl ? r.labelAr : r.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Main Chart Container */}
      <div className="w-full h-[250px] sm:h-[270px] pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={formattedData}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="researchTealAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0F8F83" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#0F8F83" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke={isDark ? '#334155' : '#F1F5F9'}
            />
            <XAxis
              dataKey="displayLabel"
              tickLine={false}
              axisLine={false}
              tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 11, fontWeight: 500 }}
              dy={10}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: isDark ? '#94A3B8' : '#94A3B8', fontSize: 11 }}
              dx={-5}
            />
            <Tooltip
              content={
                <CustomAreaTooltip isRtl={isRtl} t={t} isDark={isDark} />
              }
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#0F8F83"
              strokeWidth={3}
              fillOpacity={1}
              fill="url(#researchTealAreaGrad)"
              activeDot={{
                r: 6,
                fill: '#0F8F83',
                stroke: isDark ? '#0F172A' : '#FFFFFF',
                strokeWidth: 3
              }}
              isAnimationActive={true}
              animationDuration={1200}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Bottom Summary Metric */}
      <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{t('Total in period:', 'إجمالي الفترة:')}</span>
        <span className="font-bold text-slate-900 dark:text-white">
          {totalInPeriod} {t('researches completed', 'بحثاً مكتمل')}
        </span>
      </div>
    </div>
  );
};

/**
 * Custom Recharts Tooltip for Donut Chart
 */
const CustomPieTooltip = ({ active, payload, isRtl, t, isDark }) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    return (
      <div
        className={`p-3 rounded-xl border shadow-xl backdrop-blur-md text-xs ${
          isDark
            ? 'bg-slate-900/95 border-slate-700 text-white'
            : 'bg-white/95 border-slate-200 text-slate-800'
        }`}
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        <div className="flex items-center gap-2 mb-1">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          <span className="font-bold">{item.name}</span>
        </div>
        <div className="text-slate-400">
          <span className="font-extrabold text-white">{item.count}</span> {t('researches', 'أبحاث')}{' '}
          ({item.percentage || 0}%)
        </div>
      </div>
    );
  }
  return null;
};

/**
 * Research by Category Donut Chart (Recharts)
 */
export const ResearchCategoryDonutChart = ({
  categories = [],
  totalCount = 149,
  title,
  subtitle
}) => {
  const { isRtl, t } = useAdminLang();
  const { isDark } = useAdminTheme();
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const defaultCategories = [
    { name: 'Islamic Studies', nameAr: 'كلية الشريعة والقيادة', count: 42, percentage: 28, color: '#0F8F83' },
    { name: 'Law & Sharia', nameAr: 'الفقه وأصوله', count: 31, percentage: 21, color: '#10B981' },
    { name: 'Education', nameAr: 'العلوم التربوية واللغوية', count: 25, percentage: 17, color: '#3B82F6' },
    { name: 'Technology', nameAr: 'التكنولوجيا والذكاء الاصطناعي', count: 18, percentage: 12, color: '#F59E0B' },
    { name: 'Business', nameAr: 'الإدارة والاقتصاد', count: 16, percentage: 11, color: '#8B5CF6' },
    { name: 'Other', nameAr: 'عام', count: 17, percentage: 11, color: '#F43F5E' }
  ];

  const categoryArMap = {
    'Islamic Studies': 'كلية الشريعة والقيادة',
    'Law & Sharia': 'الفقه وأصوله',
    'Education': 'العلوم التربوية واللغوية',
    'Technology': 'التكنولوجيا والذكاء الاصطناعي',
    'Business': 'الإدارة والاقتصاد',
    'Other': 'عام'
  };

  const rawData = categories && categories.length > 0 ? categories : defaultCategories;

  const totalCalculated =
    rawData.reduce((acc, c) => acc + (c.count || 0), 0) || totalCount || 149;

  const data = rawData.map((c, idx) => ({
    name: isRtl ? (c.nameAr || categoryArMap[c.name] || c.name) : c.name,
    count: c.count || 1,
    percentage: c.percentage || Math.round(((c.count || 1) / totalCalculated) * 100),
    color: c.color || BRAND_PALETTE[idx % BRAND_PALETTE.length]
  }));

  return (
    <div
      className="bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between h-full"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center shadow-xs">
            <PieIcon className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
              {title || t('Research by Category', 'توزيع البحوث حسب التخصص')}
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              {subtitle || t('Distribution across faculties and disciplines', 'التوزيع الأكاديمي للمجالات')}
            </p>
          </div>
        </div>
      </div>

      {/* Donut and Legend Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center my-auto py-2">
        {/* Donut Chart (5 cols) with centered total */}
        <div className="sm:col-span-5 relative flex items-center justify-center">
          <div className="w-44 h-44 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip content={<CustomPieTooltip isRtl={isRtl} t={t} isDark={isDark} />} />
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="count"
                  isAnimationActive={true}
                  animationDuration={1000}
                  onMouseEnter={(_, idx) => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  {data.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      stroke={isDark ? '#0F172A' : '#FFFFFF'}
                      strokeWidth={2}
                      className="transition-all duration-300 cursor-pointer"
                      style={{
                        transform: hoveredIndex === index ? 'scale(1.04)' : 'scale(1)',
                        transformOrigin: 'center center'
                      }}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>

            {/* Inner Center Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-2xl font-black text-slate-900 dark:text-white leading-none font-mono">
                {totalCalculated.toLocaleString('en-US')}
              </span>
              <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider mt-1">
                {t('Total Research', 'إجمالي البحوث')}
              </span>
            </div>
          </div>
        </div>

        {/* Legend List (7 cols) */}
        <div className="sm:col-span-7 space-y-2 max-h-56 overflow-y-auto pr-1">
          {data.map((cat, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <div
                key={idx}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className={`flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer ${
                  isHovered
                    ? 'bg-slate-100 dark:bg-slate-800/80 scale-[1.01]'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-2xs"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">
                    {cat.name}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs shrink-0 font-mono">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {cat.count}
                  </span>
                  <span className="text-slate-400 text-[11px]">
                    ({cat.percentage}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Insight */}
      <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>{t('Primary category:', 'المجال الأكثر نشاطاً:')}</span>
        <span className="font-bold text-[#0F8F83] dark:text-teal-400">
          {data[0]?.name} ({data[0]?.percentage}%)
        </span>
      </div>
    </div>
  );
};

export default {
  ResearchActivitySplineChart,
  ResearchCategoryDonutChart
};
