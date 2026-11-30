import React from 'react';
import { Link } from 'react-router-dom';
import { FileCheck2, Scale, BookOpen, AlertTriangle, Shield, CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const TermsOfServicePage = () => {
  const { i18n } = useTranslation();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 font-cairo">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4 mb-14">
        <div className="inline-flex w-14 h-14 rounded-2xl bg-teal-50 text-teal-800 items-center justify-center border border-teal-100 shadow-sm mb-2">
          <Scale className="w-7 h-7" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
          شروط الخدمة والاستخدام
        </h1>
        <p className="text-sm text-slate-500 font-amiri">
          آخر تحديث: أكتوبر 2026 | baxthifududeye.online
        </p>
        <p className="text-base text-slate-600 font-amiri leading-relaxed">
          أهلاً بكم في منصة مساعد البحث الأكاديمي (baxthifududeye.online). تحدد هذه الشروط والأحكام ضوابط استخدام منصتنا الرقمية المخصصة للبحث الأكاديمي لطلاب الجامعات والباحثين.
        </p>
      </div>

      {/* Content Sections */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/90 shadow-sm space-y-10">

        {/* Section 1 */}
        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-sm shrink-0">
              ١
            </span>
            <h2 className="text-xl font-bold text-slate-900">قبول الشروط وطبيعة الاستخدام</h2>
          </div>
          <p className="text-slate-600 font-amiri leading-relaxed pr-13 text-justify">
            باستخدامك لمنصة (<a href="https://baxthifududeye.online" className="text-teal-700 underline font-sans font-semibold">baxthifududeye.online</a>)، فإنك تقر وتوافق على الالتزام بهذه الشروط. صُممت المنصة حصرياً لتكون عوناً تقنياً وتنظيمياً للطلاب والباحثين في تنسيق أبحاثهم الجامعية، وتوليد صفحات الغلاف المعتمدة، وضبط المباحث والمطالب والهوامش وتصدير الملفات بصيغتي PDF و Word.
          </p>
        </section>

        {/* Section 2 */}
        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-sm shrink-0">
              ٢
            </span>
            <h2 className="text-xl font-bold text-slate-900">الأمانة الأكاديمية والاستخدام الأخلاقي</h2>
          </div>
          <p className="text-slate-600 font-amiri leading-relaxed pr-13 text-justify">
            المنصة توفر أدوات تنظيمية وأكاديمية لمساعدة الطالب في صياغة بحثه بأسلوبه الخاص. يتحمل الباحث وحده المسؤولية الأكاديمية والأخلاقية عن صحة مصادره وهوامشه ومحتوى دراسته، ولا تشجع المنصة على أي شكل من أشكال الانتحال العلمي أو التزوير.
          </p>
        </section>

        {/* Section 3 */}
        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-sm shrink-0">
              ٣
            </span>
            <h2 className="text-xl font-bold text-slate-900">حقوق الملكية الفكرية</h2>
          </div>
          <p className="text-slate-600 font-amiri leading-relaxed pr-13 text-justify">
            نحن نحترم حقوق الملكية الفكرية للباحثين احتراماً كاملاً. إن المحتوى والبحوث والرسائل التي يقوم المستخدم بكتابتها أو تنسيقها تظل ملكية فكرية حصرية وخاصة به، ولا تدعي المنصة أي ملكية على أي مستند يتم إنشاؤه عبر نظامنا.
          </p>
        </section>

        {/* Section 4 */}
        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-sm shrink-0">
              ٤
            </span>
            <h2 className="text-xl font-bold text-slate-900">حساب المستخدم والأمان</h2>
          </div>
          <p className="text-slate-600 font-amiri leading-relaxed pr-13 text-justify">
            المستخدم مسؤول عن الحفاظ على سرية حسابه وكلمة مروره. ونحن نتعهد بتوفير أعلى معايير الحماية والتشفير والنسخ الاحتياطي المستمر لمسوداتك لحمايتها من الفقدان.
          </p>
        </section>

        {/* Section 5 */}
        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-sm shrink-0">
              ٥
            </span>
            <h2 className="text-xl font-bold text-slate-900">توافر الخدمة والدعم الفني</h2>
          </div>
          <p className="text-slate-600 font-amiri leading-relaxed pr-13 text-justify">
            نسعى جاهدين لضمان استمرارية المنصة وعملها على مدار الساعة بنسبة 99.9%. يتوفر فريق الدعم الفني لحل أي معضلة تقنية ومساعدة الطلاب على مدار الأسبوع عبر البريد: <a href="mailto:support@baxthifududeye.online" className="text-teal-700 underline font-sans font-bold">support@baxthifududeye.online</a>.
          </p>
        </section>

      </div>

      {/* Bottom Navigation Link */}
      <div className="mt-8 text-center flex items-center justify-center gap-4 text-sm font-semibold">
        <Link to="/privacy" className="text-teal-700 hover:text-teal-900 hover:underline">
          سياسة الخصوصية
        </Link>
        <span className="text-slate-300">•</span>
        <Link to="/about" className="text-teal-700 hover:text-teal-900 hover:underline">
          عن المنصة
        </Link>
        <span className="text-slate-300">•</span>
        <Link to="/contact" className="text-teal-700 hover:text-teal-900 hover:underline">
          اتصل بنا
        </Link>
      </div>
    </div>
  );
};

export default TermsOfServicePage;
