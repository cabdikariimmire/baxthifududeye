import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BookMarked,
  Crown,
  FileDown,
  FileText,
  GraduationCap,
  Layers3,
  LogIn,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  UserPlus
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../features/auth/AuthContext';

const NativeAppHome = () => {
  const { user, isAuthenticated, isAdmin, isSuperAdmin } = useAuth();
  const canAccessAdmin = isAdmin || isSuperAdmin || user?.role === 'editor';
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    if (!isAuthenticated) return;
    api
      .get('/researches')
      .then((res) => {
        if (res.data?.success) {
          setRecent((res.data.data?.researches || []).slice(0, 3));
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-gradient-to-b from-[#061513] via-[#0a231f] to-[#061513] text-[#f6f1e4] flex flex-col justify-between px-5 pt-10 pb-24 font-cairo"
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-4 mt-4"
        >
          <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-[#0F5C4F] to-[#061513] border-2 border-[#d9b56c]/70 flex items-center justify-center shadow-[0_18px_40px_rgba(0,0,0,0.45)]">
            <GraduationCap className="w-10 h-10 text-[#ecd29a]" />
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d9b56c]/15 border border-[#d9b56c]/40 text-[#ecd29a] text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>تطبيق مساعد البحث الأكاديمي</span>
          </span>

          <h1 className="font-amiri text-3xl font-bold text-white leading-snug">
            استوديو بحوثك العلمية
            <span className="block text-[#ecd29a]">في جيبك أينما كنت</span>
          </h1>

          <p className="text-xs text-[#b9cbc4] leading-relaxed max-w-xs mx-auto">
            اكتب بحثك خطوة بخطوة، وثّق من المكتبة الشاملة، وصدّر ملف PDF بقياس A4 في ثانية واحدة.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 gap-2.5 my-6">
          {[
            { icon: Crown, title: 'غلاف جامعي', sub: 'إطارات وشعارات' },
            { icon: BookMarked, title: 'المكتبة الشاملة', sub: 'توثيق مباشر' },
            { icon: Layers3, title: '٩ خطوات ذكية', sub: 'فهرس ومراجع' },
            { icon: FileDown, title: 'PDF فوري', sub: 'جاهز للطباعة' }
          ].map(({ icon: Icon, title, sub }) => (
            <div
              key={title}
              className="p-3.5 rounded-2xl bg-white/6 border border-white/10 text-right space-y-1.5"
            >
              <span className="w-8 h-8 rounded-xl bg-[#d9b56c]/20 text-[#ecd29a] flex items-center justify-center">
                <Icon className="w-4 h-4" />
              </span>
              <strong className="block text-xs font-extrabold text-white">{title}</strong>
              <span className="block text-[11px] text-[#a9c0b8]">{sub}</span>
            </div>
          ))}
        </div>

        <div className="space-y-2.5">
          <Link
            to="/login"
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#ecd29a] to-[#d9b56c] text-[#061513] font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg"
          >
            <LogIn className="w-4 h-4" />
            <span>تسجيل الدخول</span>
          </Link>
          <Link
            to="/register"
            className="w-full py-3.5 px-4 rounded-2xl bg-white/8 border border-white/20 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            <UserPlus className="w-4 h-4" />
            <span>إنشاء حساب مجاني</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-screen bg-[#faf7ef] dark:bg-[#070D1A] px-4 pt-4 pb-24 space-y-5 font-cairo">
      {/* Native App Top Welcome Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061513] via-[#0b2a24] to-[#061513] border border-[#d9b56c]/40 p-5 text-white shadow-xl"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[11px] font-bold text-[#ecd29a]">أهلاً بك في التطبيق 👋</span>
            <h1 className="text-lg font-extrabold text-white truncate mt-0.5">{user?.name || 'باحث أكاديمي'}</h1>
          </div>
          {canAccessAdmin && (
            <Link
              to="/admin"
              className="px-3 py-1.5 rounded-full bg-[#ecd29a] text-[#061513] text-xs font-extrabold flex items-center gap-1 shrink-0"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>الإدارة</span>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <Link
            to="/research/new"
            className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#ecd29a] to-[#d9b56c] text-[#061513] text-xs font-extrabold flex items-center justify-center gap-1.5 shadow"
          >
            <PlusCircle className="w-4 h-4" />
            <span>بحث جديد</span>
          </Link>
          <Link
            to="/dashboard"
            className="py-2.5 px-3 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <FileText className="w-4 h-4 text-[#ecd29a]" />
            <span>كل أبحاثي</span>
          </Link>
        </div>
      </motion.div>

      {/* Quick Feature Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <Link
          to="/research/new"
          className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-[#e6dfcf] dark:border-slate-800 shadow-2xs space-y-1"
        >
          <span className="w-8 h-8 rounded-xl bg-[#0F5C4F]/10 text-[#0F5C4F] flex items-center justify-center">
            <Crown className="w-4 h-4" />
          </span>
          <strong className="block text-xs font-extrabold text-slate-900 dark:text-white">تصميم الغلاف</strong>
          <span className="block text-[11px] text-slate-500">إطارات وشعارات A4</span>
        </Link>
        <Link
          to="/how-it-works"
          className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-[#e6dfcf] dark:border-slate-800 shadow-2xs space-y-1"
        >
          <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <BookMarked className="w-4 h-4" />
          </span>
          <strong className="block text-xs font-extrabold text-slate-900 dark:text-white">دليل الاستخدام</strong>
          <span className="block text-[11px] text-slate-500">شرح الـ 9 خطوات</span>
        </Link>
      </div>

      {/* Recent Researches */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">أحدث أبحاثك</h2>
          <Link to="/dashboard" className="text-xs font-bold text-[#0F5C4F] dark:text-teal-300">
            عرض الكل
          </Link>
        </div>

        {recent.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-[#e6dfcf] dark:border-slate-800 text-center space-y-2">
            <p className="text-xs text-slate-500">لم تبدأ أي بحث بعد</p>
            <Link
              to="/research/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F5C4F] text-white text-xs font-bold"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>ابدأ بحثك الأول</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {recent.map((r) => (
              <Link
                key={r._id || r.id}
                to={`/research/${r._id || r.id}`}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-[#e6dfcf] dark:border-slate-800 shadow-2xs"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    {r.title || r.cover?.title || 'بحث بدون عنوان'}
                  </p>
                  <span className="text-[11px] text-slate-400">الخطوة {r.currentStep || 1} من 9</span>
                </div>
                <span className="w-8 h-8 rounded-xl bg-[#0F5C4F]/10 text-[#0F5C4F] flex items-center justify-center shrink-0">
                  <ArrowLeft className="w-4 h-4" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default NativeAppHome;
