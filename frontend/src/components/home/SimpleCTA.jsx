import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { ArrowLeft, Sparkles, ShieldCheck, FileCheck, Zap } from 'lucide-react';

const SimpleCTA = () => {
  const { isAuthenticated } = useAuth();

  return (
    <section data-section="final-cta" className="py-16 sm:py-24 bg-[#021814] font-cairo" dir="rtl">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-800 via-teal-900 to-slate-950 text-white p-8 sm:p-14 text-center space-y-6 shadow-2xl shadow-teal-950/20">
          
          {/* Decorative ambient background glows */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-teal-400/10 rounded-full blur-3xl pointer-events-none" />

          {/* Top Pill */}
          <div className="relative z-10 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-teal-200 text-xs font-bold">
            <Sparkles className="w-3.5 h-3.5 text-teal-300" />
            <span>انضم إلى مئات الباحثين والطلاب الأكاديميين</span>
          </div>
          
          {/* Main Heading */}
          <h2 className="relative z-10 text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight max-w-2xl mx-auto">
            جاهز لإعداد وتنسيق بحثك الجامعي باحترافية كاملة؟
          </h2>

          {/* Subtext */}
          <p className="relative z-10 text-sm sm:text-base text-teal-100/90 font-medium max-w-xl mx-auto leading-relaxed">
            حوّل فكرتك إلى بحث أكاديمي منظم وموثق بخطوات بسيطة، مع تصدير فوري ومباشر بصيغتي Word و PDF.
          </p>

          {/* CTA Button */}
          <div className="relative z-10 pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to={isAuthenticated ? "/research/new" : "/register"}
              className="w-full sm:w-auto px-9 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 text-base font-extrabold shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 hover:scale-102 transition-all inline-flex items-center justify-center gap-2"
            >
              <span>{isAuthenticated ? "إنشاء بحث جديد الآن" : "إنشاء حساب وبدء البحث مجاناً"}</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>
          </div>

          {/* Trust Badges */}
          <div className="relative z-10 pt-4 border-t border-white/10 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs font-medium text-teal-200/80">
            <div className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>إعداد فوري بدون تعقيد</span>
            </div>
            <div className="flex items-center gap-1.5">
              <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>تصدير Word و PDF معتمد</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>متوافق مع معايير الجامعات</span>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default SimpleCTA;
