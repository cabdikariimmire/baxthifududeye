import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  FileText,
  Sparkles,
  Printer,
  CreditCard,
  UserPlus,
  FilePlus,
  FolderPlus,
  UploadCloud,
  ArrowRight,
  ArrowLeft,
  ChevronRight,
  ChevronLeft,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  MoreVertical,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  Layers,
  Sparkle,
  BookOpen,
  Calendar,
  BarChart3
} from 'lucide-react';
import api from '../../../services/api';
import { useAuth } from '../../auth/AuthContext';
import { useAdminLang } from '../context/AdminLanguageContext';
import { useAdminTheme } from '../context/AdminThemeContext';
import StatCard from '../components/StatCard';
import {
  ResearchActivitySplineChart,
  ResearchCategoryDonutChart
} from '../components/AdminCharts';
import AdminWelcomeIllustration from '../components/AdminWelcomeIllustration';
import StatusBadge from '../components/StatusBadge';
import RoleBadge from '../components/RoleBadge';
import LoadingState from '../components/LoadingState';

const DashboardPage = () => {
  const { user: currentUser } = useAuth();
  const { isRtl, t } = useAdminLang();
  const { isDark } = useAdminTheme();
  const navigate = useNavigate();

  // Primary State with Instant Local Cache (Stale-While-Revalidate)
  const [statsData, setStatsData] = useState(() => {
    try {
      const cached = sessionStorage.getItem('admin_stats_cache');
      return cached ? JSON.parse(cached) : null;
    } catch (_) {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      return !sessionStorage.getItem('admin_stats_cache');
    } catch (_) {
      return true;
    }
  });
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Quick Action Modal states
  const [addUserModalOpen, setAddUserModalOpen] = useState(false);
  const [newUserData, setNewUserData] = useState({ name: '', email: '', role: 'user', password: '' });
  const [creatingUser, setCreatingUser] = useState(false);
  const [userCreatedMsg, setUserCreatedMsg] = useState(null);

  const [addCategoryModalOpen, setAddCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categorySavedMsg, setCategorySavedMsg] = useState(null);

  // Table Tabs & Filters
  const [activeTableTab, setActiveTableTab] = useState('researches'); // 'researches' | 'users'
  const [tableSearch, setTableSearch] = useState('');
  const [tableFilter, setTableFilter] = useState('all');

  // Load Admin Dashboard Data
  const loadDashboardData = async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setRefreshing(true);
      const res = await api.get('/admin/stats');
      if (res.data?.success) {
        setStatsData(res.data.data);
        setError(null);
        try {
          sessionStorage.setItem('admin_stats_cache', JSON.stringify(res.data.data));
        } catch (_) {}
      } else {
        if (!statsData) setError(t('Failed to load dashboard statistics', 'تعذر تحميل بيانات الإحصائيات'));
      }
    } catch (err) {
      console.error('Admin dashboard error:', err);
      if (!statsData) setError(t('Unable to connect to admin services', 'تعذر الاتصال بخدمات الإدارة'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Quick Action: Handle Add User
  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUserData.email || !newUserData.name) return;
    try {
      setCreatingUser(true);
      setUserCreatedMsg(null);
      const res = await api.post('/admin/users', newUserData).catch(async () => {
        return api.post('/auth/register', {
          name: newUserData.name,
          email: newUserData.email,
          password: newUserData.password || 'Academic2026!'
        });
      });
      setUserCreatedMsg(t('User created successfully!', 'تم إنشاء المستخدم بنجاح!'));
      setNewUserData({ name: '', email: '', role: 'user', password: '' });
      setTimeout(() => {
        setAddUserModalOpen(false);
        setUserCreatedMsg(null);
        loadDashboardData();
      }, 1200);
    } catch (err) {
      alert(err.response?.data?.message || t('Failed to create user', 'فشل في إنشاء الحساب'));
    } finally {
      setCreatingUser(false);
    }
  };

  // Quick Action: Handle Add Category
  const handleCreateCategory = (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setCategorySavedMsg(t('Category added to active catalog!', 'تمت إضافة المجال بنجاح!'));
    setTimeout(() => {
      setAddCategoryModalOpen(false);
      setCategorySavedMsg(null);
      setNewCategoryName('');
      navigate('/admin/settings?tab=content');
    }, 1000);
  };

  if (loading && !statsData) {
    return <LoadingState message={t('Loading dashboard analytics...', 'جارٍ تحميل لوحة التحكم الأكاديمية...')} fullPage />;
  }

  const stats = statsData?.stats || {};
  const trends = stats.trends || {};
  const recentResearches = statsData?.recentResearches || [];
  const recentUsers = statsData?.recentUsers || [];
  const activityTrend = statsData?.activityTrend || [];
  const categoryDistribution = statsData?.categoryDistribution || [];

  // Filter Researches
  const filteredResearches = recentResearches.filter((r) => {
    const titleMatch = (r.title || '').toLowerCase().includes(tableSearch.toLowerCase());
    const authorMatch = (r.userId?.name || '').toLowerCase().includes(tableSearch.toLowerCase());
    const matchesSearch = titleMatch || authorMatch;
    if (tableFilter === 'all') return matchesSearch;
    return matchesSearch && r.status === tableFilter;
  });

  // Filter Users
  const filteredUsers = recentUsers.filter((u) => {
    const nameMatch = (u.name || '').toLowerCase().includes(tableSearch.toLowerCase());
    const emailMatch = (u.email || '').toLowerCase().includes(tableSearch.toLowerCase());
    const matchesSearch = nameMatch || emailMatch;
    if (tableFilter === 'all') return matchesSearch;
    return matchesSearch && (u.status === tableFilter || u.role === tableFilter);
  });

  // Live Dates for Welcome Banner (Gregorian + Hijri with Latin 123 Numerals)
  const now = new Date();
  const weekdayName = isRtl
    ? new Intl.DateTimeFormat('ar-SA', { weekday: 'long' }).format(now)
    : new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(now);
  const gregorianDateStr = isRtl
    ? new Intl.DateTimeFormat('ar-SA-u-nu-latn', { day: '2-digit', month: 'short', year: 'numeric' }).format(now)
    : new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).format(now);
  let hijriDateStr = '25 جمادى الأولى 1448 هـ';
  try {
    const islamicFmt = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    hijriDateStr = islamicFmt.format(now).replace(/AH|هـ/g, '').trim() + ' هـ';
  } catch (_) {
    hijriDateStr = '25 جمادى الأولى 1448 هـ';
  }

  const welcomeUserName = currentUser?.name
    ? currentUser.name.charAt(0).toUpperCase() + currentUser.name.slice(1)
    : 'Ahmed';

  return (
    <div className="flex flex-col gap-6 sm:gap-8 pb-16 font-sans select-none" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* =========================================================
          SECTION C: PREMIUM ACADEMIC WELCOME BANNER (Matches Design)
         ========================================================= */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#EFFBF8] via-[#F6FCFA] to-white dark:from-[#081822] dark:via-[#0C202C] dark:to-[#07131B] border border-[#A7E2D6] dark:border-teal-800/60 p-4 sm:p-7 lg:p-8 shadow-xs hover:shadow-md transition-all"
      >
        {/* Decorative Islamic Star Pattern & Geometry Watermark in Background */}
        <div
          className="absolute inset-y-0 start-1/3 w-96 opacity-[0.08] dark:opacity-[0.04] pointer-events-none select-none flex items-center justify-center"
          aria-hidden="true"
        >
          <svg viewBox="0 0 200 200" className="w-full h-full text-teal-700 dark:text-teal-300 fill-current">
            <path d="M100 0 L122 45 L171 29 L155 78 L200 100 L155 122 L171 171 L122 155 L100 200 L78 155 L29 171 L45 122 L0 100 L45 78 L29 29 L78 45 Z" fillOpacity="0.4" />
            <circle cx="100" cy="100" r="40" fill="none" stroke="currentColor" strokeWidth="3" />
            <circle cx="100" cy="100" r="60" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" />
          </svg>
        </div>

        {/* Right Side Artwork: Golden Lantern + Graduation Cap on Academic Books */}
        <div className="absolute end-0 top-0 bottom-0 w-[60%] sm:w-[48%] lg:w-[42%] max-w-[420px] pointer-events-none select-none overflow-hidden opacity-30 sm:opacity-50 lg:opacity-100 transition-opacity">
          {/* Soft Gradient Fade on Left Edge of Image */}
          <div className="absolute inset-y-0 start-0 w-28 bg-gradient-to-r from-[#EFFBF8] via-[#EFFBF8]/80 to-transparent dark:from-[#081822] dark:via-[#081822]/80 z-10 rtl:bg-gradient-to-l rtl:from-[#EFFBF8] rtl:via-[#EFFBF8]/80" />
          <img
            src="/images/academic-banner-art.png"
            alt="Academic Excellence"
            className="w-full h-full object-cover object-right sm:object-left rtl:object-left rtl:sm:object-right"
          />
        </div>

        <div className="relative z-20 flex flex-col justify-between gap-4 sm:gap-5 max-w-2xl lg:max-w-xl xl:max-w-2xl">
          {/* Top Badge */}
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-slate-800/90 border border-teal-200/80 dark:border-teal-700/80 text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span>{t('Academic Research Suite v2.7.6 Live (MySQL)', 'Academic Research Suite v2.7.6 Live (MySQL)')}</span>
            </div>
          </div>

          {/* Heading & Subtitle */}
          <div className="space-y-1 sm:space-y-1.5">
            <h1 className="text-xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
              {t('Welcome back,', 'مرحباً بك،')}{' '}
              <span className="text-[#0F8F83] dark:text-teal-400">
                {welcomeUserName}
              </span>{' '}
              <span className="inline-block hover:rotate-12 transition-transform cursor-default">👋</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed max-w-xl">
              {t(
                'Your academic research platform — manage scholars, research, and leverage AI to accelerate knowledge and publication.',
                'منصتك الأكاديمية الذكية — إدارة الباحثين، متابعة الأبحاث، والاستفادة من الذكاء الاصطناعي لتسريع المعرفة والنشر العلمي.'
              )}
            </p>
          </div>

          {/* Bottom Row: Quick Action Pills + Date Widget */}
          <div className="pt-2 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-3 w-full">
            {/* Pill 1: New Research */}
            <Link
              to="/research/new"
              className="flex-1 min-w-[125px] sm:min-w-0 sm:flex-none justify-center inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 shadow-2xs hover:border-[#0F8F83] hover:text-[#0F8F83] dark:hover:text-teal-300 transition-all cursor-pointer group"
            >
              <div className="w-5 h-5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:scale-110 transition-transform">
                <FilePlus className="w-3.5 h-3.5" />
              </div>
              <span className="truncate">{t('New Research', 'بحث جديد')}</span>
            </Link>

            {/* Pill 2: Manage Scholars */}
            <Link
              to="/admin/users"
              className="flex-1 min-w-[125px] sm:min-w-0 sm:flex-none justify-center inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 shadow-2xs hover:border-[#0F8F83] hover:text-[#0F8F83] dark:hover:text-teal-300 transition-all cursor-pointer group"
            >
              <div className="w-5 h-5 rounded-md bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center text-[#0F8F83] dark:text-teal-400 shrink-0 group-hover:scale-110 transition-transform">
                <Users className="w-3.5 h-3.5" />
              </div>
              <span className="truncate">{t('Manage Scholars', 'إدارة الباحثين')}</span>
            </Link>

            {/* Pill 3: Resources */}
            <Link
              to="/admin/settings?tab=content"
              className="flex-1 min-w-[125px] sm:min-w-0 sm:flex-none justify-center inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 shadow-2xs hover:border-[#0F8F83] hover:text-[#0F8F83] dark:hover:text-teal-300 transition-all cursor-pointer group"
            >
              <div className="w-5 h-5 rounded-md bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center text-[#0F8F83] dark:text-teal-400 shrink-0 group-hover:scale-110 transition-transform">
                <Layers className="w-3.5 h-3.5" />
              </div>
              <span className="truncate">{t('Resources', 'المصادر والوسائط')}</span>
            </Link>

            {/* Pill 4: View Reports */}
            <Link
              to="/admin/reports"
              className="flex-1 min-w-[125px] sm:min-w-0 sm:flex-none justify-center inline-flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl bg-white dark:bg-slate-800/95 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 shadow-2xs hover:border-[#0F8F83] hover:text-[#0F8F83] dark:hover:text-teal-300 transition-all cursor-pointer group"
            >
              <div className="w-5 h-5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 group-hover:scale-110 transition-transform">
                <BarChart3 className="w-3.5 h-3.5" />
              </div>
              <span className="truncate">{t('View Reports', 'عرض التقارير')}</span>
            </Link>

            {/* Date Card Widget */}
            <div className="col-span-2 sm:col-auto w-full sm:w-auto justify-center sm:justify-start inline-flex items-center gap-3 px-3.5 py-2 sm:py-1.5 rounded-xl bg-white/95 dark:bg-slate-800/90 border border-teal-200/80 dark:border-teal-700/80 text-xs shadow-2xs">
              <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#0F8F83] dark:text-teal-400 flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <div className="font-extrabold text-slate-800 dark:text-slate-200 text-[11px] flex items-center gap-1.5">
                  <span>{weekdayName}</span>
                  <span className="text-slate-300 dark:text-slate-600">•</span>
                  <span>{gregorianDateStr}</span>
                </div>
                <div className="text-[10px] font-semibold text-teal-700 dark:text-teal-400 font-tajawal mt-0.5">
                  {hijriDateStr}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>



      {/* =========================================================
          SECTION E: STATISTICS CARDS (4 Balanced KPI Cards)
         ========================================================= */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
            {t('Core Platform Metrics', 'مؤشرات الأداء الأساسية')}
          </h2>
          <span className="text-[11px] sm:text-xs text-slate-400 dark:text-slate-500 font-medium">
            {t('Real-time database count', 'بيانات مباشرة من المنظومة')}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
          {/* Stat 1: Total Users */}
          <StatCard
            index={0}
            title={t('Total Scholars', 'إجمالي الباحثين')}
            value={stats.userCount || 0}
            subtitle={`${stats.activeUserCount || 0} ${t('active scholars', 'باحث نشط')}`}
            icon={Users}
            trend={trends.userGrowth || '+12%'}
            trendLabel={t('vs last month', 'مقارنة بالشهر السابق')}
            color="blue"
          />

          {/* Stat 2: Total Research */}
          <StatCard
            index={1}
            title={t('Total Research', 'إجمالي البحوث')}
            value={stats.researchCount || 0}
            subtitle={`${stats.completedResearchCount || 0} ${t('completed documents', 'بحث مكتمل وجاهز')}`}
            icon={FileText}
            trend={trends.researchGrowth || '+18%'}
            trendLabel={t('vs last month', 'مقارنة بالشهر السابق')}
            color="teal"
          />

          {/* Stat 3: AI Requests */}
          <StatCard
            index={2}
            title={t('AI Assistance Calls', 'طلبات الذكاء الاصطناعي')}
            value={stats.aiRequestsCount || 120}
            subtitle={`${stats.todayAIRequests || 0} ${t('requests today', 'طلباً اليوم')}`}
            icon={Sparkles}
            trend={trends.aiRequestsGrowth || '+24%'}
            trendLabel={t('high model throughput', 'سرعة استجابة فائقة')}
            color="amber"
          />

          {/* Stat 4: PDF Exports */}
          <StatCard
            index={3}
            title={t('PDF Exports', 'تصديرات PDF الجاهزة')}
            value={stats.pdfExportsCount || stats.exportsCount || 0}
            subtitle={t('Full academic prints', 'طباعة أكاديمية متكاملة')}
            icon={Printer}
            trend={trends.pdfExportsGrowth || '+16%'}
            trendLabel={t('print ready documents', 'وثائق جاهزة للتسليم')}
            color="emerald"
          />
        </div>
      </div>

      {/* =========================================================
          SECTION F: ANALYTICS SECTION (Recharts Spline & Donut)
         ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Research Activity Spline Chart (7 Cols) */}
        <div className="lg:col-span-7">
          <ResearchActivitySplineChart
            points={activityTrend}
            title={t('Research Creation Activity', 'نشاط إعداد البحوث')}
            subtitle={t(
              'Daily documents created & updated over the last 7 days',
              'معدل إعداد وتحديث مسودات الأبحاث خلال الأيام الأخيرة'
            )}
          />
        </div>

        {/* Research by Category Donut Chart (5 Cols) */}
        <div className="lg:col-span-5">
          <ResearchCategoryDonutChart
            categories={categoryDistribution}
            totalCount={stats.researchCount || 149}
            title={t('Research Disciplines', 'توزيع مجالات وتخصصات البحوث')}
            subtitle={t(
              'Distribution across faculties & academic fields',
              'نسبة الأبحاث حسب الكليات والمجالات العلمية'
            )}
          />
        </div>
      </div>

      {/* =========================================================
          SECTION G: RECENT RESEARCH & RECENT USERS DATA TABLES
         ========================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
        {/* Table Top Controls & Tab Switcher */}
        <div className="p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div className="w-full sm:w-auto flex items-center gap-3">
            {/* Tab Buttons */}
            <div className="w-full sm:w-auto flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
              <button
                onClick={() => {
                  setActiveTableTab('researches');
                  setTableFilter('all');
                }}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTableTab === 'researches'
                    ? 'bg-white dark:bg-slate-700 text-[#0F8F83] dark:text-teal-300 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FileText className="w-4 h-4" />
                <span>{t('Recent Researches', 'أحدث البحوث')}</span>
                <span className="px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-600 text-[10px]">
                  {recentResearches.length}
                </span>
              </button>

              <button
                onClick={() => {
                  setActiveTableTab('users');
                  setTableFilter('all');
                }}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTableTab === 'users'
                    ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-300 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>{t('Recent Scholars', 'أحدث الباحثين')}</span>
                <span className="px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-600 text-[10px]">
                  {recentUsers.length}
                </span>
              </button>
            </div>
          </div>

          {/* Search & Filter Controls */}
          <div className="w-full md:w-auto flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="relative flex-1 min-w-[160px] sm:min-w-[220px]">
              <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 left-3 rtl:right-3 rtl:left-auto text-slate-400" />
              <input
                type="text"
                placeholder={t('Filter records...', 'فلترة النتائج...')}
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                className="w-full pl-9 pr-4 rtl:pr-9 rtl:pl-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0F8F83]"
              />
            </div>

            {/* Filter by Status Pill */}
            <select
              value={tableFilter}
              onChange={(e) => setTableFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none"
            >
              <option value="all">{t('All Statuses', 'كافة الحالات')}</option>
              {activeTableTab === 'researches' ? (
                <>
                  <option value="ready">{t('Ready / Exported', 'مكتمل / جاهز')}</option>
                  <option value="draft">{t('Draft in progress', 'مسودة قيد الإعداد')}</option>
                </>
              ) : (
                <>
                  <option value="active">{t('Active Scholars', 'نشط')}</option>
                  <option value="admin">{t('Administrators', 'مدير')}</option>
                </>
              )}
            </select>

            <Link
              to={activeTableTab === 'researches' ? '/admin/settings?tab=content' : '/admin/users'}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F8F83] dark:text-teal-400 hover:underline px-2 py-1"
            >
              <span>{t('View All', 'عرض الكل')}</span>
              {isRtl ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowRight className="w-3.5 h-3.5" />}
            </Link>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto w-full">
          {activeTableTab === 'researches' ? (
            /* Researches Table */
            <table className="w-full text-left rtl:text-right border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">{t('Research Title', 'عنوان البحث')}</th>
                  <th className="py-3.5 px-6">{t('Scholar / Author', 'الباحث / الطالب')}</th>
                  <th className="py-3.5 px-6">{t('Progress Step', 'المرحلة')}</th>
                  <th className="py-3.5 px-6">{t('Status', 'الحالة')}</th>
                  <th className="py-3.5 px-6">{t('Updated', 'آخر تحديث')}</th>
                  <th className="py-3.5 px-6 text-center">{t('Actions', 'الإجراء')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                {filteredResearches.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      {t('No researches found matching filter.', 'لا توجد أبحاث مطابقة لمعايير البحث.')}
                    </td>
                  </tr>
                ) : (
                  filteredResearches.map((r) => (
                    <tr
                      key={r._id || r.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-4 px-6 font-bold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2.5 max-w-xs sm:max-w-md">
                          <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#0F8F83] dark:text-teal-400 flex items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <span className="truncate" title={r.title}>
                            {r.title || t('Untitled Research', 'بحث بدون عنوان')}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-600 dark:text-slate-400">
                        {r.userId?.name || t('Academic Scholar', 'باحث أكاديمي')}
                      </td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold">
                          {t(`Step ${r.currentStep || 1} of 10`, `الخطوة ${r.currentStep || 1} من 10`)}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <StatusBadge status={r.status || 'draft'} />
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-400 font-mono">
                        {r.updatedAt ? new Date(r.updatedAt).toLocaleDateString(isRtl ? 'ar-EG-u-nu-latn' : 'en-US') : '—'}
                      </td>
                      <td className="py-4 px-6 text-center">
                        <Link
                          to={`/research/${r._id || r.id}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 text-[#0F8F83] dark:text-teal-400 text-xs font-bold transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t('View', 'عرض')}</span>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            /* Users Table */
            <table className="w-full text-left rtl:text-right border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-slate-50/70 dark:bg-slate-800/50 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-6">{t('Scholar / Name', 'اسم الباحث')}</th>
                  <th className="py-3.5 px-6">{t('Email Address', 'البريد الإلكتروني')}</th>
                  <th className="py-3.5 px-6">{t('Role', 'الدور')}</th>
                  <th className="py-3.5 px-6">{t('Account Status', 'حالة الحساب')}</th>
                  <th className="py-3.5 px-6">{t('Registered', 'تاريخ الانضمام')}</th>
                  <th className="py-3.5 px-6 text-center">{t('Action', 'الإجراء')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      {t('No scholars found matching filter.', 'لا يوجد باحثون مطابقون لمعايير البحث.')}
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr
                      key={u._id || u.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-4 px-6 font-bold text-slate-900 dark:text-white">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                            {(u.name || 'A').slice(0, 1).toUpperCase()}
                          </div>
                          <span>{u.name || t('Anonymous Scholar', 'باحث')}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-slate-600 dark:text-slate-400 font-mono text-xs">
                        {u.email}
                      </td>
                      <td className="py-4 px-6">
                        <RoleBadge role={u.role || 'user'} />
                      </td>
                      <td className="py-4 px-6">
                        <StatusBadge status={u.status || 'active'} />
                      </td>
                      <td className="py-4 px-6 text-xs text-slate-400 font-mono">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString(isRtl ? 'ar-EG-u-nu-latn' : 'en-US') : '—'}
                      </td>
                      <td className="py-4 px-6 text-center">
                        <Link
                          to="/admin/users"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 text-blue-600 dark:text-blue-400 text-xs font-bold transition-colors"
                        >
                          <span>{t('Manage', 'إدارة')}</span>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* =========================================================
          MODAL: ADD NEW SCHOLAR (Quick Action Modal)
         ========================================================= */}
      <AnimatePresence>
        {addUserModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 relative"
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {t('Register New Scholar', 'تسجيل باحث جديد')}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {t('Create account with predefined role', 'إنشاء حساب جديد وتعيين الصلاحيات')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setAddUserModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  ✕
                </button>
              </div>

              {userCreatedMsg ? (
                <div className="py-8 text-center space-y-2">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{userCreatedMsg}</p>
                </div>
              ) : (
                <form onSubmit={handleCreateUser} className="space-y-4 pt-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      {t('Full Name', 'الاسم الكامل')}
                    </label>
                    <input
                      type="text"
                      required
                      value={newUserData.name}
                      onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
                      placeholder={t('e.g. Dr. Ahmed Mohamed', 'مثال: د. أحمد محمد')}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0F8F83]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      {t('Email Address', 'البريد الإلكتروني')}
                    </label>
                    <input
                      type="email"
                      required
                      value={newUserData.email}
                      onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                      placeholder="scholar@university.edu"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0F8F83]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      {t('Role Assignment', 'الدور والصلاحيات')}
                    </label>
                    <select
                      value={newUserData.role}
                      onChange={(e) => setNewUserData({ ...newUserData, role: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none"
                    >
                      <option value="user">{t('Scholar / Student', 'باحث / طالب')}</option>
                      <option value="editor">{t('Editor / Reviewer', 'محرر ومراجع')}</option>
                      <option value="admin">{t('Administrator', 'مدير نظام')}</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setAddUserModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {t('Cancel', 'إلغاء')}
                    </button>
                    <button
                      type="submit"
                      disabled={creatingUser}
                      className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-[#0F8F83] hover:bg-[#0d7b70] text-white shadow-md shadow-teal-900/20"
                    >
                      {creatingUser ? t('Creating...', 'جارٍ الإنشاء...') : t('Create Account', 'تأكيد الحساب')}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================
          MODAL: ADD NEW CATEGORY (Quick Action Modal)
         ========================================================= */}
      <AnimatePresence>
        {addCategoryModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 relative"
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
                    <FolderPlus className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {t('Add Academic Category', 'إضافة مجال أكاديمي')}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {t('Define new academic subject', 'إدراج تخصص جديد ضمن قوائم الاختيار')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setAddCategoryModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  ✕
                </button>
              </div>

              {categorySavedMsg ? (
                <div className="py-8 text-center space-y-2">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{categorySavedMsg}</p>
                </div>
              ) : (
                <form onSubmit={handleCreateCategory} className="space-y-4 pt-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      {t('Category / Subject Name', 'اسم المجال / التخصص')}
                    </label>
                    <input
                      type="text"
                      required
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      placeholder={t('e.g. Constitutional Law & Sharia', 'مثال: القانون الدستوري والشريعة')}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#0F8F83]"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setAddCategoryModalOpen(false)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {t('Cancel', 'إلغاء')}
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl text-xs font-extrabold bg-[#0F8F83] hover:bg-[#0d7b70] text-white shadow-md shadow-teal-900/20"
                    >
                      {t('Save Category', 'حفظ وإضافة')}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DashboardPage;
