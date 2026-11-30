import React from 'react';
import {
  Lightbulb,
  Sparkles,
  BookOpen,
  FileDown,
  Quote,
  CheckCircle2,
  Layers,
  PenTool,
  CheckCheck,
  GraduationCap
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCMSContent } from '../../hooks/useCMSContent';

const StorySections = () => {
  const { t, i18n } = useTranslation();
  const { content, tField } = useCMSContent('home');
  const sections = content?.sections || [];

  const journeySec = sections[0] || {};
  const aiSec = sections[1] || {};
  const exportSec = sections[2] || {};

  return (
    <div className="w-full bg-[#021814] text-white space-y-24 sm:space-y-32 py-16 sm:py-28 relative overflow-hidden">
      
      {/* Soft Ambient Background Lighting */}
      <div className="absolute top-1/4 -right-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-1/3 -left-40 w-96 h-96 bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />

      {/* =========================================================================
          SECTION 1: Horizontal Research Journey Process Visual (Dark Luxury)
         ========================================================================= */}
      {journeySec.enabled !== false && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-12 relative z-10">
          
          {/* Text Header */}
          <div className="max-w-3xl mx-auto space-y-3">
            <div data-label="eyebrow" className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-950/60 backdrop-blur-md border border-emerald-500/30 text-emerald-300 text-xs font-bold shadow-lg">
              <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
              <span>{tField(journeySec.label) || 'رحلة البحث الأكاديمي المتكامل'}</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight">
              {tField(journeySec.title) || 'ابدأ بحثك من فكرة واضحة إلى رسالة مكتملة'}
            </h2>

            <p data-label="desc" className="text-base sm:text-lg text-emerald-100/70 leading-relaxed max-w-2xl mx-auto font-medium">
              {tField(journeySec.description) || 'حوّل فكرتك إلى بحث أكاديمي منظم من خلال خطوات منهجية واضحة ترشدك بدقة حتى مرحلة التقديم.'}
            </p>
          </div>

          {/* 5-Step Process Timeline Cards */}
          <div className="relative pt-6 pb-2">
            {/* Glowing Golden & Emerald Connected Line */}
            <div className="hidden lg:block absolute top-[52px] inset-inline-start-[7%] inset-inline-end-[7%] h-[3px] bg-gradient-to-r from-emerald-500 via-amber-400 to-teal-400 rounded-full z-0 opacity-70 shadow-[0_0_15px_rgba(251,191,36,0.4)]" />

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 sm:gap-4">
              
              {/* Step 1 */}
              <div className="flex flex-col items-center p-4 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 hover:border-emerald-400/50 shadow-xl shadow-black/40 transition-all hover:scale-102 group">
                <div className="relative w-16 h-16 rounded-2xl bg-emerald-950/70 border-2 border-emerald-500/80 flex items-center justify-center text-emerald-300 transition-transform group-hover:scale-105 shadow-lg shadow-emerald-950">
                  <Lightbulb className="w-7 h-7 text-amber-400" />
                  <span className="absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 text-xs font-black flex items-center justify-center shadow-md">
                    ٠١
                  </span>
                </div>
                <h4 className="mt-4 text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
                  الفكرة والإشكالية
                </h4>
                <p className="mt-1 text-xs text-emerald-200/60 leading-relaxed">
                  تحديد المشكلة والأسئلة والفرضيات
                </p>
              </div>

              {/* Step 2 */}
              <div className="flex flex-col items-center p-4 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 hover:border-emerald-400/50 shadow-xl shadow-black/40 transition-all hover:scale-102 group">
                <div className="relative w-16 h-16 rounded-2xl bg-slate-950/80 border-2 border-slate-700 flex items-center justify-center text-slate-300 transition-transform group-hover:scale-105 shadow-md">
                  <Layers className="w-7 h-7 text-teal-400" />
                  <span className="absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-slate-700 text-white text-xs font-black flex items-center justify-center shadow-md">
                    ٠٢
                  </span>
                </div>
                <h4 className="mt-4 text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
                  هيكل وخطة البحث
                </h4>
                <p className="mt-1 text-xs text-emerald-200/60 leading-relaxed">
                  بناء الفصول والمباحث المنهجية
                </p>
              </div>

              {/* Step 3 */}
              <div className="flex flex-col items-center p-4 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 hover:border-emerald-400/50 shadow-xl shadow-black/40 transition-all hover:scale-102 group">
                <div className="relative w-16 h-16 rounded-2xl bg-slate-950/80 border-2 border-slate-700 flex items-center justify-center text-slate-300 transition-transform group-hover:scale-105 shadow-md">
                  <PenTool className="w-7 h-7 text-emerald-400" />
                  <span className="absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-slate-700 text-white text-xs font-black flex items-center justify-center shadow-md">
                    ٠٣
                  </span>
                </div>
                <h4 className="mt-4 text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
                  الصياغة والتحرير
                </h4>
                <p className="mt-1 text-xs text-emerald-200/60 leading-relaxed">
                  كتابة علمية رصينة وموضوعية
                </p>
              </div>

              {/* Step 4 */}
              <div className="flex flex-col items-center p-4 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/10 hover:border-emerald-400/50 shadow-xl shadow-black/40 transition-all hover:scale-102 group">
                <div className="relative w-16 h-16 rounded-2xl bg-slate-950/80 border-2 border-slate-700 flex items-center justify-center text-slate-300 transition-transform group-hover:scale-105 shadow-md">
                  <CheckCheck className="w-7 h-7 text-teal-400" />
                  <span className="absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-slate-700 text-white text-xs font-black flex items-center justify-center shadow-md">
                    ٠٤
                  </span>
                </div>
                <h4 className="mt-4 text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
                  التدقيق والتوثيق
                </h4>
                <p className="mt-1 text-xs text-emerald-200/60 leading-relaxed">
                  ضبط الحواشي والمصادر بدقة
                </p>
              </div>

              {/* Step 5 */}
              <div className="flex flex-col items-center p-4 rounded-2xl bg-gradient-to-b from-emerald-950/80 via-slate-900/90 to-slate-950 border-2 border-emerald-400/60 shadow-xl shadow-emerald-500/15 transition-all hover:scale-102 group">
                <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-slate-950 border border-emerald-300 flex items-center justify-center shadow-lg shadow-emerald-500/30 transition-transform group-hover:scale-105">
                  <GraduationCap className="w-7 h-7 text-slate-950" />
                  <span className="absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 text-xs font-black flex items-center justify-center shadow-md">
                    ٠٥
                  </span>
                </div>
                <h4 className="mt-4 text-base font-bold text-emerald-300">
                  بحث مكتمل ومعتمد
                </h4>
                <p className="mt-1 text-xs text-emerald-100/70 font-medium leading-relaxed">
                  جاهز للتحكيم والطباعة والمناقشة
                </p>
              </div>

            </div>
          </div>

        </section>
      )}

      {/* =========================================================================
          SECTION 2: AI Academic Writing Interface Mockup (Dark Luxury Paper)
         ========================================================================= */}
      {aiSec.enabled !== false && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            
            {/* AI Writing Interface Mockup */}
            <div className="lg:col-span-6 flex justify-center order-2 lg:order-1">
              <div className="relative w-full max-w-[490px] rounded-3xl bg-slate-950/80 backdrop-blur-2xl border border-emerald-500/30 shadow-2xl shadow-emerald-950/50 p-5 sm:p-7 space-y-4">
                
                {/* Document Header Bar */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                    </div>
                    <span className="text-xs font-bold text-emerald-100/90 px-2 border-inline-start border-white/15">
                      المبحث الأول: الإطار المنهجي والنظري
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-400/40 px-2.5 py-1 rounded-lg">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                    <span>المساعد الأكاديمي الذكي</span>
                  </span>
                </div>

                {/* Scholarly Body in Amiri Font */}
                <div className="space-y-3 text-start font-amiri text-emerald-50 text-sm sm:text-base leading-relaxed">
                  <p className="text-emerald-100/70">
                    تهدف هذه الدراسة إلى استقصاء المنهجيات المعاصرة في ترقية جودة البحث الأكاديمي وضبط أدوات التحليل العلمي الرصين...
                  </p>

                  <div className="relative my-2 p-4 rounded-2xl bg-emerald-950/60 border-inline-start-4 border-emerald-400 text-emerald-100 font-medium space-y-2.5">
                    <p className="leading-relaxed">
                      «وقد تبين من خلال استقراء الأدبيات السابقة أن اعتماد الهيكلة المنظمة يسهم بشكل مباشر في رفع مؤشرات القبول الأكاديمي»<sup className="text-amber-400 font-bold px-0.5">[١]</sup>.
                    </p>

                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-emerald-500/40 shadow-xs text-xs font-sans font-bold text-emerald-200">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="text-amber-300">توجيه ذكي:</span>
                      <span className="font-medium text-emerald-100/80">تم توثيق الحاشية السفلية بنظام (APA) المعتمد وتنسيق الاقتباس.</span>
                    </div>
                  </div>
                </div>

                {/* Document Footer Status */}
                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-emerald-200/60 font-sans">
                  <span>الصفحة ١ من ٢٤</span>
                  <span className="text-emerald-300 font-bold flex items-center gap-1.5 bg-emerald-950/80 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-ping" />
                    تم التدقيق الأكاديمي بنجاح
                  </span>
                </div>

              </div>
            </div>

            {/* Text Content */}
            <div className="lg:col-span-6 text-start space-y-5 order-1 lg:order-2">
              <div data-label="eyebrow" className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-bold shadow-lg">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>{tField(aiSec.label) || 'صياغة علمية بمساعدة الذكاء الاصطناعي'}</span>
              </div>

              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight">
                {tField(aiSec.title) || 'صياغة علمية رصينة وتوثيق دقيق للمراجع'}
              </h2>

              <p data-label="desc" className="text-base sm:text-lg text-emerald-100/70 leading-relaxed max-w-lg font-medium">
                {tField(aiSec.description) || 'نوفر لك أدوات ذكية متخصصة لصياغة المقدمات والمباحث والخاتمة وفق أصول البحث العلمي، مع ضبط تلقائي للحواشي السفلية وقائمة المصادر.'}
              </p>
            </div>

          </div>
        </section>
      )}

      {/* =========================================================================
          SECTION 3: Print Ready Dual Export Section (Dark Luxury)
         ========================================================================= */}
      {exportSec.enabled !== false && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            
            {/* Academic Dual Export Illustration Card */}
            <div className="lg:col-span-6 flex justify-center order-2 lg:order-1">
              <div className="relative w-full max-w-[480px] rounded-3xl bg-slate-950/80 backdrop-blur-2xl border border-emerald-500/30 p-6 sm:p-8 shadow-2xl shadow-emerald-950/50 space-y-5">
                
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 text-slate-950 shadow-lg shadow-emerald-500/30 flex items-center justify-center font-black">
                      <FileDown className="w-6 h-6 text-slate-950" />
                    </div>
                    <div className="text-start">
                      <h4 className="font-bold text-white text-sm sm:text-base">تصدير فوري مزدوج معتمد</h4>
                      <p className="text-xs text-emerald-200/60 font-medium">جاهز للطباعة والتحكيم الجامعي</p>
                    </div>
                  </div>
                  <span className="text-emerald-300 font-bold text-xs bg-emerald-950/80 border border-emerald-500/40 px-2.5 py-1 rounded-lg">
                    A4 معتمد
                  </span>
                </div>

                {/* Dual Format Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* PDF Card */}
                  <div className="p-4 rounded-2xl bg-slate-900/80 border border-emerald-500/30 shadow-xs flex flex-col justify-between space-y-3 text-start hover:border-emerald-400 transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded-md bg-rose-950/80 text-rose-300 border border-rose-500/40 font-bold text-xs">
                        PDF
                      </span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <div className="font-bold text-white text-sm">مستند PDF رسمي</div>
                      <div className="text-[11px] text-emerald-200/60 font-medium">منسق للطباعة المباشرة</div>
                    </div>
                  </div>

                  {/* Word Card */}
                  <div className="p-4 rounded-2xl bg-slate-900/80 border border-emerald-500/30 shadow-xs flex flex-col justify-between space-y-3 text-start hover:border-teal-400 transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded-md bg-sky-950/80 text-sky-300 border border-sky-500/40 font-bold text-xs">
                        Word
                      </span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div>
                      <div className="font-bold text-white text-sm">ملف DOCX مفتوح</div>
                      <div className="text-[11px] text-emerald-200/60 font-medium">قابل للتعديل والإضافة</div>
                    </div>
                  </div>
                </div>

                {/* Features Checklist */}
                <div className="pt-2 grid grid-cols-2 gap-2 text-xs text-emerald-100/80 font-medium text-start">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>صفحة غلاف جامعية أنيقة</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>فهرس آلي للمحتويات</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>هوامش رسمية قياسية</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>ترقيم تلقائي للصفحات</span>
                  </div>
                </div>

              </div>
            </div>

            {/* Text Content */}
            <div className="lg:col-span-6 text-start space-y-5 order-1 lg:order-2">
              <div data-label="eyebrow" className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-bold shadow-lg">
                <FileDown className="w-3.5 h-3.5 text-amber-400" />
                <span>{tField(exportSec.label) || 'تصدير قياسي معتمد'}</span>
              </div>

              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white leading-tight">
                {tField(exportSec.title) || 'تصدير جاهز للطباعة والتقديم للمناقشة'}
              </h2>

              <p data-label="desc" className="text-base sm:text-lg text-emerald-100/70 leading-relaxed max-w-lg font-medium">
                {tField(exportSec.description) || 'قم بتحميل بحثك فوراً بصيغة PDF الأكاديمية القياسية المنسقة بصفحة غلاف وهوامش رسمية، أو بصيغة Word (DOCX) للتعديل عليه بحرية كاملة.'}
              </p>
            </div>

          </div>
        </section>
      )}

    </div>
  );
};

export default StorySections;
