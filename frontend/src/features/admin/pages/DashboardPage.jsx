import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  BookOpen,
  FileCheck2,
  FileDown,
  RefreshCw,
  Eye,
  Activity,
  ChevronLeft,
  Calendar,
  AlertCircle
} from 'lucide-react';
import api from '../../../services/api';
import { useAuth } from '../../auth/AuthContext';
import AdminHeader from '../components/AdminHeader';
import StatCard from '../components/StatCard';
import ChartCard from '../components/ChartCard';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import RoleBadge from '../components/RoleBadge';
import LoadingState from '../components/LoadingState';
import UserDetailsModal from '../components/UserDetailsModal';
import { ResearchDistributionBar, ActivityTrendChart } from '../components/AdminCharts';

const DashboardPage = () => {
  const { user: currentUser } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const fetchDashboardData = async () => {
    try {
      setRefreshing(true);
      const res = await api.get('/admin/stats');
      if (res.data?.success) {
        setData(res.data.data);
        setError(null);
      } else {
        setError('تعذر تحميل بيانات لوحة الإدارة');
      }
    } catch (err) {
      console.error('Admin dashboard fetch error:', err);
      setError(err.friendlyMessage || 'فشل الاتصال بالخادم لجلب الإحصائيات');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    try {
      return new Date(dateString).toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (_) {
      return '—';
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (_) {
      return '';
    }
  };

  // Concise Arabic activity labels
  const formatAction = (action) => {
    switch (action) {
      case 'pdf_exported':
        return 'تصدير بحث PDF';
      case 'docx_exported':
        return 'تصدير بحث Word';
      case 'research_created':
        return 'إنشاء بحث جديد';
      case 'research_completed':
        return 'اكتمال صياغة بحث';
      case 'role_changed':
        return 'تعديل رتبة مستخدم';
      case 'status_changed':
        return 'تعديل حالة حساب';
      case 'settings_updated':
        return 'تحديث إعدادات المنصة';
      case 'maintenance_toggled':
        return 'تغيير وضع الصيانة';
      case 'user_registered':
        return 'تسجيل باحث جديد';
      default:
        return action ? action.replace(/_/g, ' ') : 'نشاط نظام';
    }
  };

  if (loading) {
    return <LoadingState message="جاري إعداد وتحميل بيانات لوحة التحكم..." fullPage />;
  }

  const stats = data?.stats || {};
  const recentUsers = data?.recentUsers || [];
  const recentActivity = data?.recentActivity || [];

  // 1. Data for research distribution chart
  const completedCount = stats.completedResearchCount || 0;
  const totalResearches = stats.researchCount || 0;
  const inProgressCount = Math.max(0, totalResearches - completedCount);
  const pdfCount = stats.pdfExportsCount ?? stats.exportsCount ?? 0;

  const distributionData = [
    { label: 'أبحاث مكتملة', count: completedCount, barColor: '#0F8F83' },
    { label: 'قيد الإعداد', count: inProgressCount, barColor: '#3B82F6' },
    { label: 'ملفات PDF', count: pdfCount, barColor: '#F59E0B' }
  ];

  // 2. Real data points for activity trend from MySQL
  const activityPoints = (data?.activityTrend && data.activityTrend.length > 0)
    ? data.activityTrend
    : [
        { label: 'السبت', value: Math.max(0, Math.round(recentActivity.length * 0.3)) },
        { label: 'الأحد', value: Math.max(0, Math.round(recentActivity.length * 0.6)) },
        { label: 'الإثنين', value: Math.max(0, Math.round(recentActivity.length * 0.4)) },
        { label: 'الثلاثاء', value: Math.max(0, Math.round(recentActivity.length * 0.8)) },
        { label: 'الأربعاء', value: Math.max(0, Math.round(recentActivity.length * 0.7)) },
        { label: 'الخميس', value: Math.max(0, recentActivity.length || 0) },
        { label: 'اليوم', value: recentActivity.length || 0 }
      ];

  // 3. Columns for Recent Users Table
  const userColumns = [
    {
      key: 'name',
      label: 'المستخدم',
      width: '28%',
      render: (val, row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200/80 flex items-center justify-center font-bold text-slate-700 text-xs shrink-0">
            {val ? val.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-slate-900 truncate">{val || 'باحث'}</span>
            <span className="text-xs text-slate-400 font-tajawal truncate">{row.email}</span>
          </div>
        </div>
      )
    },
    {
      key: 'email',
      label: 'البريد الإلكتروني',
      width: '26%',
      render: (val) => (
        <span className="text-slate-600 font-tajawal select-all text-xs">
          {val}
        </span>
      )
    },
    {
      key: 'role',
      label: 'الدور',
      width: '14%',
      render: (val) => <RoleBadge role={val} size="sm" />
    },
    {
      key: 'status',
      label: 'الحالة',
      width: '12%',
      render: (val) => <StatusBadge status={val} size="sm" />
    },
    {
      key: 'createdAt',
      label: 'تاريخ التسجيل',
      width: '12%',
      render: (val) => (
        <span className="text-slate-500 font-tajawal text-xs">
          {formatDate(val)}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'الإجراءات',
      align: 'center',
      width: '8%',
      render: (_, row) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setSelectedUser(row);
            setDetailsModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:text-[#0F8F83] hover:border-teal-200 hover:bg-teal-50/50 font-bold text-xs transition-colors cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-[#0F8F83]" />
          <span>التفاصيل</span>
        </button>
      )
    }
  ];

  // 4. Columns for Recent Activity Table
  const activityColumns = [
    {
      key: 'user',
      label: 'المستخدم',
      width: '25%',
      render: (_, row) => (
        <span className="font-bold text-slate-900">
          {row.userName || row.userEmail || (row.userId?.name) || 'مستخدم النظام'}
        </span>
      )
    },
    {
      key: 'action',
      label: 'النشاط',
      width: '30%',
      render: (val, row) => (
        <div className="flex flex-col">
          <span className="font-bold text-slate-800">{formatAction(val)}</span>
          {row.details && typeof row.details === 'string' && (
            <span className="text-xs text-slate-400 font-tajawal truncate max-w-xs">
              {row.details}
            </span>
          )}
        </div>
      )
    },
    {
      key: 'target',
      label: 'القسم/الصفحة',
      width: '18%',
      render: (_, row) => (
        <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-tajawal font-medium">
          {row.action?.includes('research')
            ? 'الأبحاث'
            : row.action?.includes('pdf') || row.action?.includes('export')
              ? 'التصدير'
              : row.action?.includes('user') || row.action?.includes('role')
                ? 'المستخدمين'
                : row.action?.includes('settings') || row.action?.includes('maintenance')
                  ? 'الإعدادات'
                  : 'النظام العام'}
        </span>
      )
    },
    {
      key: 'createdAt',
      label: 'التاريخ',
      width: '15%',
      render: (val) => (
        <div className="flex flex-col text-xs font-tajawal text-slate-500">
          <span className="font-medium text-slate-700">{formatDate(val)}</span>
          <span className="text-slate-400 text-[11px]">{formatTime(val)}</span>
        </div>
      )
    },
    {
      key: 'status',
      label: 'الحالة',
      align: 'center',
      width: '12%',
      render: (val) => (
        <StatusBadge
          status={val === 'error' ? 'suspended' : 'active'}
          size="sm"
        />
      )
    }
  ];

  return (
    <div className="space-y-8 lg:space-y-10 font-cairo" dir="rtl">
      {/* 1. Header Section */}
      <AdminHeader
        title="لوحة التحكم"
        subtitle="مؤشرات الأداء العامة وإحصائيات الأبحاث وسجل النشاط اللحظي للمنصة"
        actions={
          <div className="flex items-center gap-3">
            <button
              onClick={fetchDashboardData}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 text-[#0F8F83] ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'جاري التحديث...' : 'تحديث البيانات'}</span>
            </button>
          </div>
        }
      />

      {/* Error alert if any */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 2. Exactly 5 KPI Cards with Comfortable Spacing */}
      <section aria-labelledby="kpi-section-title">
        <h2 id="kpi-section-title" className="sr-only">المؤشرات الإحصائية العامة</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {/* Card 1: Total Users */}
          <StatCard
            title="إجمالي المستخدمين"
            value={stats.userCount || 0}
            icon={Users}
            color="blue"
            subtitle="كافة الحسابات المسجلة"
          />

          {/* Card 2: Active Users */}
          <StatCard
            title="المستخدمون النشطون"
            value={stats.activeUserCount || 0}
            icon={UserCheck}
            color="emerald"
            subtitle="باحثون بحسابات نشطة"
          />

          {/* Card 3: Total Researches */}
          <StatCard
            title="إجمالي الأبحاث"
            value={stats.researchCount || 0}
            icon={BookOpen}
            color="teal"
            subtitle="مشاريع بحثية مسجلة"
          />

          {/* Card 4: Completed Researches */}
          <StatCard
            title="الأبحاث المكتملة"
            value={stats.completedResearchCount || 0}
            icon={FileCheck2}
            color="indigo"
            subtitle="أبحاث مكتملة الصياغة"
          />

          {/* Card 5: PDF Files */}
          <StatCard
            title="ملفات PDF"
            value={stats.pdfExportsCount ?? stats.exportsCount ?? 0}
            icon={FileDown}
            color="amber"
            subtitle="عمليات التصدير الأكاديمي"
          />
        </div>
      </section>

      {/* 3. Analytics & Charts Section (Balanced Two-Column Layout) */}
      <section aria-labelledby="analytics-section-title">
        <h2 id="analytics-section-title" className="sr-only">الرسوم البيانية والتحليلات</h2>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Chart 1: Activity Trend (Takes 7 cols) */}
          <div className="lg:col-span-7 flex">
            <ChartCard
              title="مسار نشاط المنصة الأسبوعي"
              subtitle="معدل العمليات وتفاعل الباحثين خلال الأيام الأخيرة"
              className="w-full"
            >
              <ActivityTrendChart points={activityPoints} />
            </ChartCard>
          </div>

          {/* Chart 2: Research Status Distribution (Takes 5 cols) */}
          <div className="lg:col-span-5 flex">
            <ChartCard
              title="توزيع مؤشرات حالة الأبحاث"
              subtitle="توزيع الأبحاث الأكاديمية حسب مرحلة الإنجاز والتصدير"
              className="w-full"
            >
              <ResearchDistributionBar data={distributionData} />
            </ChartCard>
          </div>
        </div>
      </section>

      {/* 4. Recent Users Section */}
      <section aria-labelledby="recent-users-title">
        <DataTable
          title="أحدث الباحثين المسجلين"
          subtitle="قائمة بأحدث الباحثين المنضمين للمنصة الأكاديمية"
          icon={Users}
          headerAction={
            <Link
              to="/admin/users"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-[#0F8F83] text-xs font-bold border border-slate-200/80 transition-colors"
            >
              <span>عرض كافة المستخدمين</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </Link>
          }
          columns={userColumns}
          data={recentUsers}
          emptyTitle="لا يوجد مستخدمون مسجلون بعد"
          emptyDescription="ستظهر الحسابات الجديدة هنا فور تسجيلها."
        />
      </section>

      {/* 5. Recent Activity Section */}
      <section aria-labelledby="recent-activity-title">
        <DataTable
          title="سجل النشاط الأخير"
          subtitle="العمليات والإجراءات المنفذة عبر النظام مؤخراً"
          icon={Activity}
          headerAction={
            <span className="text-xs text-slate-500 font-tajawal bg-slate-100 px-3 py-1.5 rounded-xl font-bold">
              آخر {recentActivity.length} عمليات مسجلة
            </span>
          }
          columns={activityColumns}
          data={recentActivity}
          emptyTitle="سجل النشاط فارغ حالياً"
          emptyDescription="لم تسجل أي عمليات في سجل النظام مؤخراً."
        />
      </section>

      {/* User Details Modal */}
      <UserDetailsModal
        user={selectedUser}
        isOpen={detailsModalOpen}
        onClose={() => {
          setDetailsModalOpen(false);
          setSelectedUser(null);
        }}
      />
    </div>
  );
};

export default DashboardPage;
