import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Crown,
  FileText,
  RefreshCw,
  Settings,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users
} from 'lucide-react';
import api from '../../../services/api';
import { useAuth } from '../../auth/AuthContext';
import { useAdminLang } from '../context/AdminLanguageContext';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';

const AnimatedCounter = ({ value }) => {
  const numeric = typeof value === 'number' && !Number.isNaN(value) ? value : null;
  const [display, setDisplay] = useState(numeric === null ? '—' : 0);

  useEffect(() => {
    if (numeric === null) {
      setDisplay('—');
      return undefined;
    }
    const duration = 650;
    const start = performance.now();
    let rafId;
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(numeric * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [numeric]);

  return <span>{typeof display === 'number' ? display.toLocaleString('en-US') : display}</span>;
};

const cardBase =
  'relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900/95 border border-slate-200/90 dark:border-slate-800 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)]';

const SectionCard = ({ title, subtitle, icon: Icon, to, linkLabel, empty, isRtl, delay = 0, children }) => {
  const Arrow = isRtl ? ArrowLeft : ArrowRight;
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`${cardBase} p-5 min-w-0`}
    >
      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          {Icon && (
            <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 text-[#0F5C4F] dark:text-emerald-300 flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4" />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white truncate">{title}</h2>
            {subtitle && <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>}
          </div>
        </div>
        <Link
          to={to}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-emerald-950/60 text-xs font-bold text-[#0F5C4F] dark:text-teal-300 transition-colors shrink-0"
        >
          <span>{linkLabel}</span>
          <Arrow className="w-3.5 h-3.5" />
        </Link>
      </div>
      {React.Children.count(children) ? (
        <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-1">{children}</ul>
      ) : (
        <p className="py-10 text-center text-sm text-slate-400">{empty}</p>
      )}
    </motion.section>
  );
};

// Every number on this page comes from the server; a missing value shows as a dash.
const DashboardPage = () => {
  const { user } = useAuth();
  const { isRtl, t } = useAdminLang();
  const [data, setData] = useState(null);
  const [payments, setPayments] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    const [stats, pay] = await Promise.allSettled([
      api.get('/admin/stats'),
      api.get('/admin/payments?limit=50')
    ]);
    if (stats.status === 'fulfilled' && stats.value.data?.success) setData(stats.value.data.data);
    else setError(t('Could not load statistics from the server', 'تعذر تحميل الإحصائيات من الخادم'));
    if (pay.status === 'fulfilled') setPayments(pay.value.data?.data?.payments || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) return <LoadingState message={t('Loading…', 'جاري التحميل…')} fullPage />;

  const stats = data?.stats || {};
  const value = (v) => (v === undefined || v === null ? null : Number(v));
  const userCount = value(stats.userCount);
  const researchCount = value(stats.researchCount);
  const completedCount = value(stats.completedResearchCount);
  const waiting = payments ? payments.filter((p) => p.gateway === 'MANUAL_PDF' && p.status === 'PENDING').length : null;
  const completionPct =
    researchCount && completedCount !== null ? Math.min(100, Math.round((completedCount / researchCount) * 100)) : 0;

  const researches = data?.recentResearches || [];
  const users = data?.recentUsers || [];
  const date = (d) => (d ? new Date(d).toLocaleDateString(isRtl ? 'ar-EG-u-nu-latn' : 'en-GB') : '');
  const Arrow = isRtl ? ArrowLeft : ArrowRight;

  const kpiCards = [
    {
      label: t('Registered Users', 'إجمالي المستخدمين'),
      badge: t('Active Scholars', 'باحثون مسجلون'),
      value: userCount,
      icon: Users,
      to: '/admin/users',
      accent: 'from-emerald-500 to-teal-600',
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/60'
    },
    {
      label: t('Total Researches', 'إجمالي البحوث'),
      badge: t('All Projects', 'كافة المشاريع'),
      value: researchCount,
      icon: FileText,
      to: '/admin/reports',
      accent: 'from-teal-500 to-cyan-600',
      iconBg: 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-200/70 dark:border-teal-800/60'
    },
    {
      label: t('Completed Papers', 'البحوث المكتملة'),
      badge: `${completionPct}% ${t('Rate', 'نسبة الإنجاز')}`,
      value: completedCount,
      icon: CheckCircle2,
      to: '/admin/reports',
      accent: 'from-[#d9b56c] to-amber-500',
      iconBg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/60'
    },
    {
      label: t('Pending Payments', 'مدفوعات تنتظرك'),
      badge: waiting > 0 ? t('Action Needed', 'بانتظار المراجعة') : t('All Clear', 'لا توجد طلبات'),
      value: waiting,
      icon: CreditCard,
      to: '/admin/settings?tab=payment',
      highlight: waiting > 0,
      accent: waiting > 0 ? 'from-amber-500 to-orange-500' : 'from-slate-400 to-slate-500',
      iconBg:
        waiting > 0
          ? 'bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    }
  ];

  const quickActions = [
    { label: t('Manage Users', 'إدارة الباحثين'), icon: UserCheck, to: '/admin/users' },
    { label: t('Analytics & Reports', 'التقارير والإحصائيات'), icon: BarChart3, to: '/admin/reports' },
    { label: t('Payment Approvals', 'مراجعة المدفوعات'), icon: CreditCard, to: '/admin/settings?tab=payment' },
    { label: t('System Settings', 'إعدادات المنصة'), icon: Settings, to: '/admin/settings' }
  ];

  return (
    <div className="space-y-6 pb-12 font-cairo" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Executive Animated Hero Banner */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061513] via-[#0b2722] to-[#061513] border border-[#d9b56c]/35 p-5 sm:p-7 text-white shadow-[0_20px_50px_-12px_rgba(6,21,19,0.5)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 end-10 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 start-10 w-64 h-64 rounded-full bg-[#d9b56c]/15 blur-3xl"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d9b56c]/15 border border-[#d9b56c]/40 text-[#ECD29A] text-xs font-bold">
              <Crown className="w-3.5 h-3.5" />
              <span>{t('Executive Control Center', 'مركز القيادة والإدارة الذكية')}</span>
              <span className="inline-flex items-center gap-1 text-emerald-300 ms-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {t('Welcome,', 'مرحباً،')} <span className="text-[#ECD29A]">{user?.name}</span>
            </h1>
            <p className="text-xs sm:text-sm text-[#b9cbc4] max-w-xl">
              {t(
                'Real-time overview of scholars, academic papers, and platform activity.',
                'نظرة لحظية شاملة على الباحثين، الأبحاث الأكاديمية، وحركة المنصة.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="px-4 py-2.5 rounded-2xl bg-white/6 border border-white/10 backdrop-blur-xs">
              <span className="block text-[10px] text-[#b9cbc4] font-semibold">
                {t('Completion Rate', 'معدل إتمام البحوث')}
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <strong className="text-base font-extrabold text-[#ECD29A]">{completionPct}%</strong>
              </div>
            </div>

            <motion.button
              type="button"
              onClick={load}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-[#ECD29A] to-[#D9B56C] text-[#061513] text-xs sm:text-sm font-extrabold shadow-lg cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{t('Refresh Data', 'تحديث البيانات')}</span>
            </motion.button>
          </div>
        </div>
      </motion.header>

      {error && (
        <p role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-bold">
          {error}
        </p>
      )}

      {/* 4 Animated KPI Stat Cards (2x2 on Mobile, 4-Col on Desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpiCards.map(({ label, badge, value: v, icon: Icon, to, highlight, accent, iconBg }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.06 * idx, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ y: -4, scale: 1.015 }}
            whileTap={{ scale: 0.98 }}
          >
            <Link
              to={to}
              className={`${cardBase} group block p-4 sm:p-5 h-full transition-shadow hover:shadow-[0_18px_35px_-10px_rgba(15,92,79,0.2)] hover:border-[#0F5C4F]/50 ${
                highlight ? '!border-amber-400 !bg-amber-50/70 dark:!bg-amber-950/30' : ''
              }`}
            >
              {/* Top Gradient Accent Bar */}
              <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent}`} />

              <div className="flex items-center justify-between gap-2">
                <span className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 ${iconBg}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-600 dark:text-slate-300 truncate">
                  {badge}
                </span>
              </div>

              <div className="mt-4">
                <strong className="block text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  <AnimatedCounter value={v} />
                </strong>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 truncate">{label}</span>
                  <Arrow className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0F5C4F] dark:group-hover:text-teal-300 transition-transform group-hover:translate-x-0.5 shrink-0" />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Quick Action Bento Strip */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.22 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3"
      >
        {quickActions.map(({ label, icon: Icon, to }) => (
          <Link
            key={label}
            to={to}
            className="group flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#D9B56C] hover:bg-[#faf7ef] dark:hover:bg-slate-800/80 transition-all shadow-2xs"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-[#0F5C4F]/10 dark:bg-teal-950/70 text-[#0F5C4F] dark:text-teal-300 flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </span>
              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">{label}</span>
            </div>
            <Arrow className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0F5C4F] shrink-0" />
          </Link>
        ))}
      </motion.div>

      {/* Recent Researches & Newest Users */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <SectionCard
          title={t('Latest researches', 'أحدث البحوث')}
          subtitle={t('Recently created or updated projects', 'آخر المشاريع البحثية المسجلة')}
          icon={Activity}
          to="/admin/reports"
          linkLabel={t('Reports', 'التقارير')}
          empty={t('No researches yet', 'لا توجد بحوث بعد')}
          isRtl={isRtl}
          delay={0.28}
        >
          {researches.map((r, i) => (
            <motion.li
              key={r._id || r.id}
              initial={{ opacity: 0, x: isRtl ? 10 : -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.28, delay: 0.04 * i }}
              className="py-3 px-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-[#0F5C4F] dark:text-teal-300 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                    {r.title || t('Untitled', 'بدون عنوان')}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {r.userId?.name || t('Scholar', 'باحث')} · {date(r.createdAt)}
                  </p>
                </div>
              </div>
              <StatusBadge status={r.status} />
            </motion.li>
          ))}
        </SectionCard>

        <SectionCard
          title={t('Newest users', 'أحدث المستخدمين')}
          subtitle={t('Latest joined scholars & students', 'آخر الباحثين المنضمين للمنصة')}
          icon={Sparkles}
          to="/admin/users"
          linkLabel={t('All users', 'كل المستخدمين')}
          empty={t('No users yet', 'لا يوجد مستخدمون بعد')}
          isRtl={isRtl}
          delay={0.34}
        >
          {users.map((u, i) => {
            const initial = (u.name || 'U').trim().charAt(0).toUpperCase();
            return (
              <motion.li
                key={u._id || u.id}
                initial={{ opacity: 0, x: isRtl ? 10 : -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.28, delay: 0.04 * i }}
                className="py-3 px-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[#0F5C4F] to-[#061513] border border-[#D9B56C]/40 text-[#ECD29A] text-xs font-extrabold flex items-center justify-center shrink-0">
                    {initial}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{u.name}</p>
                    <p className="text-xs text-slate-400 truncate" dir="ltr">
                      {u.email}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-300 shrink-0">
                  {date(u.createdAt)}
                </span>
              </motion.li>
            );
          })}
        </SectionCard>
      </div>
    </div>
  );
};

export default DashboardPage;
