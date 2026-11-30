import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Eye, FileText, Database, UserCheck, ArrowRight, ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const PrivacyPolicyPage = () => {
  const { i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 font-cairo">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4 mb-14">
        <div className="inline-flex w-14 h-14 rounded-2xl bg-teal-50 text-teal-800 items-center justify-center border border-teal-100 shadow-sm mb-2">
          <ShieldCheck className="w-7 h-7" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-950 tracking-tight">
          سياسة الخصوصية وحماية البيانات
        </h1>
        <p className="text-sm text-slate-500 font-amiri">
          آخر تحديث: أكتوبر 2026 | baxthifududeye.online
        </p>
        <p className="text-base text-slate-600 font-amiri leading-relaxed">
          نلتزم في منصة مساعد البحث الأكاديمي (baxthifududeye.online) بحماية خصوصية الباحثين وطلاب الجامعات وأمان وثائقهم العلمية بنسبة 100%. توضح هذه السياسة كيفية جمع البيانات واستخدامها وحمايتها وفقاً للمعايير الدولية للأمان الرقمي.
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
            <h2 className="text-xl font-bold text-slate-900">طبيعة المنصة والأغراض الأكاديمية</h2>
          </div>
          <p className="text-slate-600 font-amiri leading-relaxed pr-13 text-justify">
            منصة مساعد البحث الأكاديمي (<a href="https://baxthifududeye.online" className="text-teal-700 underline font-sans font-semibold">baxthifududeye.online</a>) هي أداة برمجية تعليمية مخصصة لطلاب الجامعات والباحثين للمساعدة في إعداد وتنسيق الخطط والهيكلية البحثية وفق القياسات الجامعية المعتمدة (A4)، واستخراج ملفات PDF وWord. المنصة لا تقدم أي خدمات مالية أو تجارية مشبوهة، واستخدامها مقتصر تماماً على الأغراض البحثية والتعليمية.
          </p>
        </section>

        {/* Section 2 */}
        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-sm shrink-0">
              ٢
            </span>
            <h2 className="text-xl font-bold text-slate-900">الملكية الفكرية للأبحاث والمسودات</h2>
          </div>
          <p className="text-slate-600 font-amiri leading-relaxed pr-13 text-justify">
            جميع الأبحاث والمسودات والنصوص التي يُنشئها الباحث أو يُدخلها في المنصة تظل ملكية حصرية وفكرية تامة للباحث وحده. لا تقوم المنصة ببيع أو مشاركة أو إعادة نشر أو استغلال أبحاث الطلاب ومحتواهم لأي جهة خارجية أو لأغراض تدريبية دون إذن صريح.
          </p>
        </section>

        {/* Section 3 */}
        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-sm shrink-0">
              ٣
            </span>
            <h2 className="text-xl font-bold text-slate-900">البيانات التي نجمعها</h2>
          </div>
          <div className="pr-13 space-y-2 text-slate-600 font-amiri leading-relaxed">
            <p>نجمع فقط البيانات الضرورية لتشغيل الحساب وحفظ مسوداتك البحثية:</p>
            <ul className="list-disc list-inside space-y-1.5 pr-2">
              <li><strong>معلومات الحساب:</strong> البريد الإلكتروني، الاسم الظاهر في صفحة الغلاف، وكلمة المرور المشفرة.</li>
              <li><strong>بيانات البحث:</strong> عنوان البحث، الجامعة، الكلية، نصوص المقدمة والمطالب والهوامش لحفظها ومزامنتها.</li>
              <li><strong>البيانات التقنية:</strong> عنوان IP وبيانات المتصفح المؤقتة لغرض حماية الخادم ومنع الهجمات الإلكترونية.</li>
            </ul>
          </div>
        </section>

        {/* Section 4 */}
        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-sm shrink-0">
              ٤
            </span>
            <h2 className="text-xl font-bold text-slate-900">أمن وحماية البيانات (SSL & Encryption)</h2>
          </div>
          <p className="text-slate-600 font-amiri leading-relaxed pr-13 text-justify">
            يتم تشفير جميع الاتصالات بين متصفحك وخوادم المنصة عبر بروتوكول HTTPS المشفر بمعيار SSL/TLS المعتمد عالمياً. قواعد البيانات محمية بأنظمة عزل وكلمات مرور مشفرة بتقنية التجزئة القوية (Argon2 / bcrypt) مع حماية ضد الهجمات الرقمية.
          </p>
        </section>

        {/* Section 5 */}
        <section className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-sm shrink-0">
              ٥
            </span>
            <h2 className="text-xl font-bold text-slate-900">حقوق المستخدم والتحكم في البيانات</h2>
          </div>
          <p className="text-slate-600 font-amiri leading-relaxed pr-13 text-justify">
            يحق لكل باحث في أي وقت تصدير أبحاثه بصيغتي PDF و Word، أو حذف بحوثه ومسوداته نهائياً من النظام، أو طلب حذف حسابه بالكامل دون قيد أو شرط من خلال لوحة التحكم أو عبر مراسلتنا.
          </p>
        </section>

        {/* Section 6 */}
        <section className="space-y-3 border-t border-slate-100 pt-6">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center font-bold text-sm shrink-0">
              ٦
            </span>
            <h2 className="text-xl font-bold text-slate-900">التواصل والاستفسارات الرسمية</h2>
          </div>
          <p className="text-slate-600 font-amiri leading-relaxed pr-13">
            لأي استفسار حول سياسة الخصوصية أو للتحقق الأمني من نطاقنا، يمكنك التواصل مباشرة مع فريق الدعم الفني عبر البريد الإلكتروني الرسمي:
            <br />
            <a href="mailto:support@baxthifududeye.online" className="text-teal-700 font-bold underline font-sans text-base inline-block mt-2">
              support@baxthifududeye.online
            </a>
          </p>
        </section>

      </div>

      {/* Bottom Navigation Link */}
      <div className="mt-8 text-center flex items-center justify-center gap-4 text-sm font-semibold">
        <Link to="/terms" className="text-teal-700 hover:text-teal-900 hover:underline">
          شروط الاستخدام والأحكام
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

export default PrivacyPolicyPage;
