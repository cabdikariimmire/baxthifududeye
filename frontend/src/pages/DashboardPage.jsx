import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  BookOpen,
  Clock,
  Trash2,
  ArrowLeft,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  GraduationCap,
  FileDown,
  Layers,
  Search,
  ChevronLeft,
  Flame,
  FileCheck,
  ShieldCheck
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../features/auth/AuthContext';

const DashboardPage = () => {
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const canAccessAdmin = isAdmin || isSuperAdmin || user?.role === 'editor';
  const navigate = useNavigate();
  const [researches, setResearches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchResearches = async () => {
    try {
      const res = await api.get('/researches');
      if (res.data.success) {
        setResearches(res.data.data.researches || []);
      }
    } catch (err) {
      console.error('Fetch researches error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResearches();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('هل أنت متأكد من رغبتك في حذف هذا المشروع البحثي نهائياً؟')) return;
    setDeletingId(id);
    try {
      await api.delete(`/researches/${id}`);
      setResearches((prev) => prev.filter((r) => (r._id || r.id) !== id));
    } catch (err) {
      alert('حدث خطأ أثناء الحذف');
    } finally {
      setDeletingId(null);
    }
  };

  const getStatusBadge = (status, step = 1) => {
    if (status === 'exported') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
          <FileCheck className="w-3.5 h-3.5" />
          <span>مكتمل وجاهز A4</span>
        </span>
      );
    }
    if (step >= 8) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>جاهز للمعاينة (خطوة {step}/9)</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
        <Flame className="w-3.5 h-3.5" />
        <span>قيد الإعداد (خطوة {step}/9)</span>
      </span>
    );
  };

  // Metrics calculation
  const totalCount = researches.length;
  const readyCount = researches.filter((r) => r.status === 'exported' || (r.currentStep || 1) >= 8).length;
  const inProgressCount = totalCount - readyCount;

  // Filtered researches
  const filtered = researches.filter((r) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const title = (r.title || r.cover?.title || '').toLowerCase();
    const uni = (r.cover?.university || '').toLowerCase();
    const student = (r.cover?.studentName || '').toLowerCase();
    return title.includes(q) || uni.includes(q) || student.includes(q);
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070D1A] py-8 transition-colors font-cairo">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Top Executive Header Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-[#0d2825] to-slate-900 border border-emerald-500/20 p-6 sm:p-10 text-white shadow-2xl">
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>أهلاً بك، {user?.name || 'الباحث الأكاديمي'}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                لوحة مشاريع البحوث الأكاديمية
              </h1>
              <p className="text-slate-300 text-sm sm:text-base font-tajawal max-w-2xl leading-relaxed">
                مساحتك المركزية لمتابعة مسوداتك البحثية، استرجاع التوثيق من المكتبة الشاملة، وإخراج رسائلك الجامعية بتنسيق A4 المعتمد.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start md:self-auto shrink-0">
              {canAccessAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 px-5 py-4 rounded-2xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 font-extrabold text-sm sm:text-base transition-all"
                >
                  <ShieldCheck className="w-5 h-5 text-amber-300" />
                  <span>لوحة الإدارة</span>
                </Link>
              )}
              <Link
                to="/research/new"
                className="inline-flex items-center gap-2 px-6 py-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-extrabold text-sm sm:text-base shadow-lg shadow-emerald-900/40 hover:shadow-emerald-700/50 hover:-translate-y-0.5 transition-all"
              >
                <PlusCircle className="w-5 h-5" />
                <span>بدء بحث أكاديمي جديد</span>
              </Link>
            </div>
          </div>

          {/* 3 Quick Metric Pills */}
          <div className="relative z-10 mt-8 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
              <span className="text-xs text-slate-400 block mb-1">إجمالي المشاريع</span>
              <span className="text-2xl sm:text-3xl font-black text-white">{totalCount}</span>
            </div>
            <div className="bg-white/5 rounded-2xl p-4 border border-white/5">
              <span className="text-xs text-slate-400 block mb-1">قيد الإعداد والتحرير</span>
              <span className="text-2xl sm:text-3xl font-black text-amber-400">{inProgressCount}</span>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-white/5 rounded-2xl p-4 border border-white/5">
              <span className="text-xs text-slate-400 block mb-1">جاهزة للمعاينة والتصدير</span>
              <span className="text-2xl sm:text-3xl font-black text-emerald-400">{readyCount}</span>
            </div>
          </div>
        </div>

        {/* Search & Actions Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              بحوثك المسجلة
            </h2>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {filtered.length}
            </span>
          </div>

          {totalCount > 0 && (
            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="ابحث بالعنوان أو الجامعة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-10 py-2.5 text-xs sm:text-sm rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          )}
        </div>

        {/* Researches Grid or Empty State */}
        {loading ? (
          <div className="py-24 text-center">
            <div className="animate-spin w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto mb-4" />
            <span className="text-sm text-slate-500 dark:text-slate-400 font-bold">جاري تحميل بحوثك الأكاديمية...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white dark:bg-slate-900/60 rounded-3xl p-12 sm:p-16 text-center border border-dashed border-slate-300 dark:border-slate-800 space-y-5">
            <div className="w-20 h-20 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-800/40 rounded-3xl flex items-center justify-center mx-auto text-emerald-600 dark:text-emerald-400 shadow-sm">
              <BookOpen className="w-10 h-10" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">
                {searchQuery ? 'لم يتم العثور على نتائج تطابق بحثك' : 'لا توجد مشاريع بحثية مسجلة بعد'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                {searchQuery
                  ? 'جرب البحث بكلمات أخرى أو امسح شريط البحث لرؤية جميع بحوثك.'
                  : 'ابدأ الآن بإنشاء أول مستند بحثي أكاديمي؛ خطوة بخطوة من الغلاف إلى التصدير الفوري Word و PDF.'}
              </p>
            </div>
            {!searchQuery && (
              <Link
                to="/research/new"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-md shadow-emerald-700/20 transition-all"
              >
                <PlusCircle className="w-4 h-4" />
                <span>إنشاء بحثك الأول الآن</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((res) => {
              const resId = res._id || res.id;
              const step = res.currentStep || 1;
              const progressPercent = Math.min(100, Math.round(((step - 1) / 8) * 100));

              return (
                <div
                  key={resId}
                  className="group bg-white dark:bg-slate-900/80 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500/50 shadow-xs hover:shadow-xl hover:shadow-emerald-950/20 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    {/* Status & Date */}
                    <div className="flex items-center justify-between gap-2">
                      {getStatusBadge(res.status, step)}
                      <span className="text-xs text-slate-400 flex items-center gap-1 font-mono">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(res.updatedAt || res.createdAt).toLocaleDateString('ar-EG')}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      {res.title || res.cover?.title || 'بحث أكاديمي غير معنون'}
                    </h3>

                    {/* Metadata Card */}
                    <div className="text-xs bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 space-y-1.5">
                      <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <GraduationCap className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span className="truncate">
                          <b>الجامعة:</b> {res.cover?.university || 'لم تحدد الجامعة بعد'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
                        <span className="truncate">
                          <b>الباحث:</b> {res.cover?.studentName || user?.name || 'غير محدد'}
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
                        <span>إنجاز الخطوات</span>
                        <span className="text-emerald-600 dark:text-emerald-400">{progressPercent}%</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 rounded-full transition-all duration-300"
                          style={{ width: `${Math.max(8, progressPercent)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 mt-5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(resId)}
                        disabled={deletingId === resId}
                        title="حذف هذا البحث"
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      {step >= 8 && (
                        <Link
                          to={`/research/${resId}/step/9`}
                          title="معاينة A4 وتصدير"
                          className="p-2 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl transition-colors text-xs font-bold inline-flex items-center gap-1"
                        >
                          <FileDown className="w-4 h-4" />
                          <span>تصدير</span>
                        </Link>
                      )}
                    </div>

                    <Link
                      to={`/research/${resId}/step/${step}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm shadow-emerald-700/20 transition-all"
                    >
                      <span>متابعة العمل</span>
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
