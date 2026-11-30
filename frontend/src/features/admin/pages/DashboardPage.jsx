import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, FileText, RefreshCw, Users } from 'lucide-react';
import api from '../../../services/api';
import { useAuth } from '../../auth/AuthContext';
import { useAdminLang } from '../context/AdminLanguageContext';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';

const card = 'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800';

const List = ({ title, to, linkLabel, empty, children }) => (
  <section className={`${card} p-5 min-w-0`}>
    <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
      <h2 className="text-base font-extrabold text-slate-900 dark:text-white">{title}</h2>
      <Link to={to} className="text-xs font-bold text-[#0F5C4F] dark:text-teal-300">{linkLabel}</Link>
    </div>
    {React.Children.count(children) ? (
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">{children}</ul>
    ) : (
      <p className="py-10 text-center text-sm text-slate-400">{empty}</p>
    )}
  </section>
);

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
    const [stats, pay] = await Promise.allSettled([api.get('/admin/stats'), api.get('/admin/payments?limit=50')]);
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
  const value = (v) => (v === undefined || v === null ? '—' : v);
  const waiting = payments?.filter((p) => p.gateway === 'MANUAL_PDF' && p.status === 'PENDING').length;
  const researches = data?.recentResearches || [];
  const users = data?.recentUsers || [];
  const date = (d) => (d ? new Date(d).toLocaleDateString(isRtl ? 'ar-EG-u-nu-latn' : 'en-GB') : '');

  const cards = [
    { label: t('Users', 'المستخدمون'), value: value(stats.userCount), icon: Users, to: '/admin/users' },
    { label: t('Researches', 'البحوث'), value: value(stats.researchCount), icon: FileText, to: '/admin/reports' },
    { label: t('Completed', 'البحوث المكتملة'), value: value(stats.completedResearchCount), icon: CheckCircle2, to: '/admin/reports' },
    { label: t('Payments waiting', 'مدفوعات تنتظرك'), value: value(waiting), icon: CreditCard, to: '/admin/settings?tab=payment', highlight: waiting > 0 }
  ];

  return (
    <div className="space-y-6 pb-12 font-cairo" dir={isRtl ? 'rtl' : 'ltr'}>
      <header className="flex flex-wrap items-center justify-between gap-4 p-6 rounded-2xl bg-[#061513] text-white">
        <div>
          <h1 className="text-2xl font-extrabold text-[#ECD29A]">
            {t('Welcome,', 'مرحباً،')} {user?.name}
          </h1>
          <p className="text-sm text-slate-300">{t('A summary of your platform', 'ملخص منصتك')}</p>
        </div>
        <button type="button" onClick={load} className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D9B56C] text-sm font-bold cursor-pointer">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          {t('Refresh', 'تحديث')}
        </button>
      </header>

      {error && <p role="alert" className="p-4 rounded-xl bg-rose-50 text-rose-800 text-sm font-bold">{error}</p>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {cards.map(({ label, value: v, icon: Icon, to, highlight }) => (
          <Link key={label} to={to} className={`${card} p-4 sm:p-5 hover:border-[#0F5C4F] ${highlight ? '!border-amber-400 !bg-amber-50 dark:!bg-amber-950/30' : ''}`}>
            <Icon className="w-5 h-5 text-[#0F5C4F] dark:text-teal-300" />
            <strong className="block mt-3 text-3xl text-slate-900 dark:text-white">{v}</strong>
            <span className="text-xs font-bold text-slate-500">{label}</span>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <List title={t('Latest researches', 'أحدث البحوث')} to="/admin/reports" linkLabel={t('Reports', 'التقارير')} empty={t('No researches yet', 'لا توجد بحوث بعد')}>
          {researches.map((r) => (
            <li key={r._id || r.id} className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{r.title || t('Untitled', 'بدون عنوان')}</p>
                <p className="text-xs text-slate-400 truncate">{r.userId?.name} · {date(r.createdAt)}</p>
              </div>
              <StatusBadge status={r.status} />
            </li>
          ))}
        </List>

        <List title={t('Newest users', 'أحدث المستخدمين')} to="/admin/users" linkLabel={t('All users', 'كل المستخدمين')} empty={t('No users yet', 'لا يوجد مستخدمون بعد')}>
          {users.map((u) => (
            <li key={u._id || u.id} className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{u.name}</p>
                <p className="text-xs text-slate-400 truncate" dir="ltr">{u.email}</p>
              </div>
              <span className="text-xs text-slate-400 shrink-0">{date(u.createdAt)}</span>
            </li>
          ))}
        </List>
      </div>
    </div>
  );
};

export default DashboardPage;
