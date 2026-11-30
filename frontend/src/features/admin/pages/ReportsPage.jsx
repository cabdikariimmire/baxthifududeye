import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Download,
  Calendar,
  CreditCard,
  FileText,
  Users,
  Sparkles,
  ArrowUpRight,
  Filter,
  RefreshCw,
  CheckCircle2,
  PieChart as PieIcon,
  Layers,
  Printer,
  ChevronDown,
  DollarSign
} from 'lucide-react';
import api from '../../../services/api';
import { useAdminLang } from '../context/AdminLanguageContext';
import { useAdminTheme } from '../context/AdminThemeContext';
import LoadingState from '../components/LoadingState';
import { ResearchActivitySplineChart } from '../components/AdminCharts';

export default function ReportsPage() {
  const { isRtl, t } = useAdminLang();
  const { isDark } = useAdminTheme();
  const [range, setRange] = useState('30d'); // 7d, 30d, 90d, all
  const [loading, setLoading] = useState(() => {
    try {
      return !sessionStorage.getItem('admin_reports_cache');
    } catch (_) {
      return true;
    }
  });
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState(() => {
    try {
      const cached = sessionStorage.getItem('admin_reports_cache');
      return cached ? JSON.parse(cached) : null;
    } catch (_) {
      return null;
    }
  });
  const [error, setError] = useState(null);

  const fetchReports = async (selectedRange = range) => {
    try {
      setRefreshing(true);
      const res = await api.get(`/admin/reports/analytics?range=${selectedRange}`);
      if (res.data?.success) {
        setData(res.data.data);
        setError(null);
        try {
          sessionStorage.setItem('admin_reports_cache', JSON.stringify(res.data.data));
        } catch (_) {}
      } else {
        if (!data) setError(t('Failed to load reports', 'تعذر تحميل بيانات التقارير'));
      }
    } catch (err) {
      console.error('Reports fetch error:', err);
      if (!data) setError(err.friendlyMessage || t('Could not connect to server', 'فشل الاتصال بالخادم'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchReports(range);
  }, [range]);

  // Export as CSV
  const handleExportCSV = () => {
    if (!data) return;

    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Metric,Category,Value,Unit\n';

    // Financial
    csvContent += `Total Revenue,Payments,$${data.payments?.totalRevenue || 0},USD\n`;
    csvContent += `Total Donations,Payments,${data.payments?.totalDonations || 0},Transactions\n`;
    csvContent += `Average Donation,Payments,$${Number(data.payments?.averageDonation || 0).toFixed(2)},USD\n`;

    // Methods
    (data.payments?.methodBreakdown || []).forEach((m) => {
      csvContent += `Payment Method - ${m.method},Payments,$${m.total},${m.count} txns\n`;
    });

    // Research
    csvContent += `Total Researches,Research,${data.researches?.total || 0},Docs\n`;
    csvContent += `Completed Researches,Research,${data.researches?.completed || 0},Docs\n`;
    csvContent += `PDF Exports,Research,${data.researches?.exportsCount || 0},Downloads\n`;

    // Users
    csvContent += `Total Users,Users,${data.users?.total || 0},Accounts\n`;
    csvContent += `Active Users,Users,${data.users?.active || 0},Accounts\n`;

    // AI
    csvContent += `Total AI Requests,AI,${data.ai?.totalRequests || 0},Requests\n`;
    csvContent += `Today AI Requests,AI,${data.ai?.todayRequests || 0},Requests\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `academic_research_reports_${range}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Printable view
  const handlePrint = () => {
    window.print();
  };

  if (loading && !data) {
    return <LoadingState message={t('Loading aggregated analytics...', 'جاري تجميع وتحميل بيانات التقارير الشاملة...')} fullPage />;
  }

  const pStats = data?.payments || {};
  const rStats = data?.researches || {};
  const uStats = data?.users || {};
  const aStats = data?.ai || {};

  // Convert daily research trend into spline points format
  const researchTrendPoints = (rStats.dailyTrend || []).map((item) => {
    const d = new Date(item.date);
    const dayNamesAr = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const dayNamesEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return {
      label: dayNamesEn[d.getDay()],
      labelAr: dayNamesAr[d.getDay()],
      value: item.count
    };
  });

  return (
    <div className="space-y-6 sm:space-y-8 select-none" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* 1. Header & Controls Card */}
      <div className="bg-white dark:bg-[#0B132B] rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5 transition-colors">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-[#0F9F92] dark:text-teal-400 flex items-center justify-center shadow-xs">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {t('Reports & Business Analytics', 'مركز التقارير والإحصائيات')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
                {t(
                  'Comprehensive overview of payments, research activities, user growth, and AI usage.',
                  'نظرة تحليلية شاملة للمدفوعات، نشاط إعداد وتصدير البحوث، نمو الباحثين واستهلاك الذكاء الاصطناعي.'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Range Selector & Export Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Time Range Pills */}
          <div className="inline-flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300">
            {[
              { id: '7d', labelEn: '7 Days', labelAr: '7 أيام' },
              { id: '30d', labelEn: '30 Days', labelAr: '30 يوماً' },
              { id: '90d', labelEn: '90 Days', labelAr: '3 أشهر' },
              { id: 'all', labelEn: 'All Time', labelAr: 'الكل' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setRange(tab.id)}
                className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer select-none ${
                  range === tab.id
                    ? 'bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-300 shadow-xs font-extrabold'
                    : 'hover:text-slate-900 dark:hover:text-white text-slate-500 dark:text-slate-400'
                }`}
              >
                {isRtl ? tab.labelAr : tab.labelEn}
              </button>
            ))}
          </div>

          {/* Refresh Button */}
          <button
            onClick={() => fetchReports(range)}
            disabled={refreshing}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title={t('Refresh Data', 'تحديث البيانات')}
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-teal-600 dark:text-teal-400' : ''}`} />
          </button>

          {/* Print Button */}
          <button
            onClick={handlePrint}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>{t('Print', 'طباعة')}</span>
          </button>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0F9F92] to-[#12B8A6] text-white text-xs font-bold shadow-md shadow-teal-600/20 hover:opacity-95 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t('Export CSV', 'تصدير كتقرير Excel / CSV')}</span>
          </button>
        </div>
      </div>

      {/* 2. Top-Level Summary Cards (4 Balanced KPI Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Card 1: Revenue & Donations */}
        <div className="bg-white dark:bg-[#0B132B] rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {t('Total Support & Revenue', 'إجمالي دعم المطورين')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              ${(pStats.totalRevenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md border border-emerald-200/50 dark:border-emerald-800/40">
              {pStats.totalDonations || 0} {t('contributions', 'مساهمة')}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-2">
            {t('Average donation: $', 'متوسط المساهمة: $')}
            {Number(pStats.averageDonation || 0).toFixed(2)} USD
          </p>
        </div>

        {/* Card 2: Researches Created & Completed */}
        <div className="bg-white dark:bg-[#0B132B] rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {t('Academic Researches', 'وثائق ومشاريع البحوث')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {(rStats.total || 0).toLocaleString('en-US')}
            </span>
            <span className="text-xs text-teal-600 dark:text-teal-400 font-bold bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-md border border-teal-200/50 dark:border-teal-800/40">
              {rStats.completed || 0} {t('completed', 'مكتمل')}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-2">
            {t('Total PDF Exports: ', 'إجمالي مرات التحميل والتصدير: ')}
            <strong className="text-slate-700 dark:text-slate-300">{rStats.exportsCount || 0}</strong>
          </p>
        </div>

        {/* Card 3: User Accounts */}
        <div className="bg-white dark:bg-[#0B132B] rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {t('Registered Students & Users', 'الباحثين والطلاب المسجلين')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-[#0F8F83] dark:text-teal-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {(uStats.total || 0).toLocaleString('en-US')}
            </span>
            <span className="text-xs text-teal-700 dark:text-teal-300 font-bold bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-md border border-teal-200/50 dark:border-teal-800/40">
              {uStats.active || 0} {t('active', 'نشط')}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-2">
            {t('Suspended accounts: ', 'حسابات موقوفة: ')}
            <span className="text-slate-600 dark:text-slate-400">{uStats.suspended || 0}</span>
          </p>
        </div>

        {/* Card 4: AI Assistant Requests */}
        <div className="bg-white dark:bg-[#0B132B] rounded-2xl p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs relative overflow-hidden group hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              {t('AI Requests (Gemini)', 'استهلاك الذكاء الاصطناعي')}
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {(aStats.totalRequests || 0).toLocaleString('en-US')}
            </span>
            <span className="text-xs text-purple-600 dark:text-purple-400 font-bold bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded-md border border-purple-200/50 dark:border-purple-800/40">
              {aStats.todayRequests || 0} {t('today', 'اليوم')}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-2">
            {t('Active Model: Gemini 2.5 Flash', 'النموذج النشط: Gemini 2.5 Flash')}
          </p>
        </div>
      </div>

      {/* 3. Deep Dive Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Financial & Payment Method Breakdown (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0B132B] rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {t('Payment Gateways Breakdown', 'توزيع بوابات الدفع (SoomarPay)')}
                  </h2>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    {t('Contributions across Somali mobile wallets', 'حجم المدفوعات عبر المحافظ الصومالية')}
                  </p>
                </div>
              </div>
            </div>

            {/* Methods List */}
            {pStats.methodBreakdown && pStats.methodBreakdown.length > 0 ? (
              <div className="space-y-3 mt-4">
                {pStats.methodBreakdown.map((item, idx) => {
                  const totalRev = pStats.totalRevenue || 1;
                  const pct = Math.min(100, Math.round((item.total / totalRev) * 100));

                  const methodMeta = {
                    EVC: { name: 'EVC Plus (Hormuud)', badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40' },
                    ZAAD: { name: 'ZAAD (Telesom)', badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800/40' },
                    SAHAL: { name: 'Sahal (Golis)', badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800/40' },
                    EDAHAB: { name: 'eDahab (Somtel)', badge: 'bg-yellow-50 text-yellow-800 dark:bg-yellow-950/60 dark:text-yellow-300 border-yellow-200 dark:border-yellow-800/40' }
                  }[item.method] || { name: item.method, badge: 'bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' };

                  return (
                    <div key={idx} className="p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60">
                      <div className="flex items-center justify-between text-xs font-bold mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold ${methodMeta.badge}`}>
                            {item.method}
                          </span>
                          <span className="text-slate-700 dark:text-slate-200">{methodMeta.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-slate-900 dark:text-white font-extrabold">${item.total.toFixed(2)}</span>
                          <span className="text-slate-400 dark:text-slate-500 text-[11px] mr-1.5">({item.count} {t('txns', 'عملية')})</span>
                        </div>
                      </div>
                      {/* Progress Bar */}
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs">
                {t('No completed donations recorded yet for this period.', 'لا توجد مساهمات مسجلة حتى الآن خلال هذه الفترة.')}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t('Integrated with SoomarPay Gateway', 'بوابة الدفع المعتمدة: SoomarPay')}</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">LIVE / SANDBOX</span>
          </div>
        </div>

        {/* Right: Academic Research Category Distribution (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0B132B] rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                <PieIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {t('Research Specializations & Fields', 'توزيع الأبحاث حسب المجالات والتخصصات')}
                </h2>
                <p className="text-xs text-slate-400 dark:text-slate-500">
                  {t('Most frequent colleges and research subjects', 'التخصصات الأكثر طلباً بين طلاب وباحثي المنصة')}
                </p>
              </div>
            </div>
          </div>

          {rStats.categoryDistribution && rStats.categoryDistribution.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 my-2">
              {rStats.categoryDistribution.map((cat, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800/80 bg-[#FBFDFD] dark:bg-slate-800/40 flex items-center justify-between"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {cat.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">{cat.count}</span>
                    <span className="text-[10px] text-teal-600 dark:text-teal-400 font-bold bg-teal-50 dark:bg-teal-950/60 border border-teal-200/50 dark:border-teal-800/40 px-1.5 py-0.5 rounded">
                      {cat.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-slate-400 dark:text-slate-500 text-xs">
              {t('No category classification available yet.', 'لا توجد تصنيفات متوفرة حالياً.')}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t('Total academic works analyzed: ', 'إجمالي البحوث المصنفة: ')} {rStats.total || 0}</span>
            <span className="font-bold text-teal-600 dark:text-teal-400">{rStats.completed || 0} {t('finished drafts', 'مسودة منجزة بالكامل')}</span>
          </div>
        </div>
      </div>

      {/* 4. Research Activity Timeline Spline Chart (Self-contained dark-mode card) */}
      <ResearchActivitySplineChart
        points={researchTrendPoints}
        title={t('Research Production Trend', 'منحنى إنتاج ومسودات البحوث اليومي')}
        subtitle={t('Historical creation of research papers across the platform', 'معدل إنشاء الأبحاث اليومي للباحثين المسجلين')}
      />
    </div>
  );
}
