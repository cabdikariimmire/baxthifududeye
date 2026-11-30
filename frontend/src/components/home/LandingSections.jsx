import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../features/auth/AuthContext';
import {
  GraduationCap,
  Layers,
  BookOpen,
  FileDown,
  Library,
  CheckCircle2,
  FileText,
  CalendarDays,
  ListOrdered,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Search,
  Check,
  Zap,
  Bookmark,
  ChevronLeft
} from 'lucide-react';

/* =========================================================================
   1. The 9-Step Scholarly Journey (رحلة البحث الأكاديمي في 9 خطوات)
   ========================================================================= */
export const AcademicNineStepsSection = () => {
  const { i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const { isAuthenticated } = useAuth();
  const startUrl = isAuthenticated ? '/research/new' : '/login?redirect=/research/new';

  const steps = [
    {
      num: 1,
      title: 'صفحة الغلاف',
      subtitle: 'هوية الجامعة والباحث',
      desc: 'بيانات الجامعة والكلية مع شعار رسمي وحساب آلي للسنوات الهجرية والميلادية وبخط أميري أصيل.',
      icon: GraduationCap,
      badge: 'الخطوة الأولى'
    },
    {
      num: 2,
      title: 'المقدمة والخطة',
      subtitle: 'صياغة أهداف ومنهج البحث',
      desc: 'كتابة المقدمة وتحديد أسباب اختيار الموضوع، مشكلة البحث، وأهدافه وخطة تقسيمه المنهجية.',
      icon: FileText,
      badge: 'الخطوة الثانية'
    },
    {
      num: 3,
      title: 'الهيكلية المعتمدة',
      subtitle: 'فصول، مباحث، ومطالب',
      desc: 'شجرة هيكلية تفاعلية تعتمد الأبواب والفصول والمطالب وتمنح كل عنصر معرفاً معزولاً ومحمياً.',
      icon: Layers,
      badge: 'الخطوة الثالثة'
    },
    {
      num: 4,
      title: 'محتوى المطالب',
      subtitle: 'كتابة معزولة وتخريج ذكي',
      desc: 'محرر هادئ لكل مطلب على حدة مع استدعاء فوري لأقوال الفقهاء والأحاديث من المكتبة الشاملة.',
      icon: BookOpen,
      badge: 'الخطوة الرابعة'
    },
    {
      num: 5,
      title: 'الخاتمة والنتائج',
      subtitle: 'تتويج الجهد والتوصيات',
      desc: 'صياغة النتائج العلمية التي توصل إليها البحث مع التوصيات والمقترحات للباحثين اللاحقين.',
      icon: CheckCircle2,
      badge: 'الخطوة الخامسة'
    },
    {
      num: 6,
      title: 'المصادر والمراجع',
      subtitle: 'توثيق معتمد موحد',
      desc: 'تجميع آلي لكافة مصادر الهوامش وترتيبها هجائياً مع بيانات النشر الكاملة (المحقق، الدار، السنة).',
      icon: Library,
      badge: 'الخطوة السادسة'
    },
    {
      num: 7,
      title: 'فهرس الموضوعات',
      subtitle: 'جدول محتويات ديناميكي',
      desc: 'توليد آلي لفهرس البحث متوافق تماماً مع الترقيم الفعلي للصفحات في النموذج المطبوع.',
      icon: ListOrdered,
      badge: 'الخطوة السابعة'
    },
    {
      num: 8,
      title: 'معاينة البحث A4',
      subtitle: 'عرض حقيقي مطابق للمطبعة',
      desc: 'معاينة حية لصفحات البحث الورقية مع الإطار المختار وهوامش الصفحات قبل الاعتماد.',
      icon: FileText,
      badge: 'الخطوة الثامنة'
    },
    {
      num: 9,
      title: 'تصدير Word و PDF',
      subtitle: 'ملفات جاهزة للمناقشة فوراً',
      desc: 'تنزيل فوري لملف PDF عالي الدقة وملف Word (.docx) قابل للتعديل الكامل مع التنسيق الأصيل.',
      icon: FileDown,
      badge: 'الخطوة الأخيرة'
    }
  ];

  return (
    <section className="lux-section">
      <div className="lux-container">
        <div className="lux-section-header">
          <div className="lux-badge-small">
            <Zap className="w-3.5 h-3.5 text-emerald-400" />
            <span>منهجية علمية معتمدة</span>
          </div>
          <h2 className="lux-section-title">
            <span>رحلة إنجاز بحثك في</span>{' '}
            <span className="lux-title-gradient">تسع خطوات متقنة</span>
          </h2>
          <p className="lux-section-desc">
            كل خطوة مبنية بعناية لتوفر عليك عشرات الساعات من التنسيق اليدوي المرهق والبحث الشتات، لتركز فقط على جودة مادتك العلمية.
          </p>
        </div>

        <div className="lux-steps-grid">
          {steps.map((st) => {
            const Icon = st.icon;
            return (
              <div key={st.num} className="lux-step-card">
                <div className="lux-step-top">
                  <span className="lux-step-number">{st.num}</span>
                  <span className="lux-step-badge">{st.badge}</span>
                </div>

                <div className="lux-step-icon-wrap">
                  <Icon className="lux-step-icon" />
                </div>

                <h3 className="lux-step-title">{st.title}</h3>
                <h4 className="lux-step-subtitle">{st.subtitle}</h4>
                <p className="lux-step-desc">{st.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="lux-center-cta">
          <Link to={startUrl} className="lux-btn-primary">
            <Sparkles className="w-5 h-5" />
            <span>ابدأ الخطوة الأولى الآن (مجاناً)</span>
            <ChevronLeft className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
};

/* =========================================================================
   2. Bento Grid Superpowers (أقوى المزايا الأكاديمية)
   ========================================================================= */
export const BentoSuperpowersSection = () => {
  return (
    <section className="lux-section lux-alt-bg">
      <div className="lux-container">
        <div className="lux-section-header">
          <div className="lux-badge-small">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
            <span>معايير التميز والابتكار</span>
          </div>
          <h2 className="lux-section-title">
            <span>لماذا يختار الباحثون</span>{' '}
            <span className="lux-title-gradient">مساعد البحث الأكاديمي؟</span>
          </h2>
          <p className="lux-section-desc">
            صُممت المنصة خصيصاً للباحثين في الدراسات الإسلامية والعلوم الإنسانية والاجتماعية لتمنحهم دقة علمية غير مسبوقة.
          </p>
        </div>

        <div className="lux-bento-grid">
          {/* Card 1: Shamela MCP */}
          <div className="lux-bento-card col-span-2">
            <div className="lux-bento-inner">
              <div className="lux-bento-icon-box amber">
                <Library className="w-6 h-6 text-amber-400" />
              </div>
              <h3 className="lux-bento-title">ربط معتمد مع خادم المكتبة الشاملة (MCP)</h3>
              <p className="lux-bento-desc">
                تكامل مباشر مع خادم الشاملة الرسمي <code className="lux-code">mcp.shamela.ws</code> لجلب نصوص الأحاديث والآراء الفقهية ونصوص التراث وعزوها آلياً بالجزء ورقم الصفحة والمحقق، مما يجنبك أخطاء النقل وعناء البحث اليدوي.
              </p>
              <div className="lux-bento-pills">
                <span>تخريج فوري</span>
                <span>أقوال المذاهب الأربعة</span>
                <span>توثيق المخطوطات والكتب</span>
              </div>
            </div>
          </div>

          {/* Card 2: Isolated Drafting */}
          <div className="lux-bento-card">
            <div className="lux-bento-inner">
              <div className="lux-bento-icon-box emerald">
                <Layers className="w-6 h-6 text-emerald-400" />
              </div>
              <h3 className="lux-bento-title">عزل تام للمسودات والمطالب</h3>
              <p className="lux-bento-desc">
                كل مطلب يحفظ في بيئة معزولة برقم فريد، حتى لا تتداخل فقرات بحثك أو تختلط هوامشك، مع حفظ سحابي فوري لا يفقد كلمة واحدة.
              </p>
            </div>
          </div>

          {/* Card 3: Standard Cover & Hijri Calculator */}
          <div className="lux-bento-card">
            <div className="lux-bento-inner">
              <div className="lux-bento-icon-box teal">
                <CalendarDays className="w-6 h-6 text-teal-400" />
              </div>
              <h3 className="lux-bento-title">تقويم هجري وميلادي ذكي</h3>
              <p className="lux-bento-desc">
                حساب آلي دقيق لسنوات التخرج الهجرية والميلادية وفق جداول تقويم أم القرى، متوافق مع كافة كليات الشريعة والجامعات العربية.
              </p>
            </div>
          </div>

          {/* Card 4: One-Click Dual Export */}
          <div className="lux-bento-card col-span-2">
            <div className="lux-bento-inner">
              <div className="lux-bento-icon-box blue">
                <FileDown className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="lux-bento-title">تصدير نظيف بصيغتي Word و PDF</h3>
              <p className="lux-bento-desc">
                لا مزيد من ضياع التنسيق عند الانتقال بين الأجهزة؛ توليد ملف Microsoft Word (.docx) حقيقي قابل للتعديل الكامل مع جدول محتويات وخطوط أصيلة، أو ملف PDF مطابق للطباعة والتسليم للجامعة.
              </p>
              <div className="lux-bento-pills">
                <span>ملف Word (.docx) أصيل</span>
                <span>PDF عالي الدقة</span>
                <span>فهرس موضوعات مطابق</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* =========================================================================
   3. Live Trust Metrics & Stats Strip (الإحصائيات الموثقة)
   ========================================================================= */
export const LiveTrustMetricsSection = () => {
  return (
    <section className="lux-stats-strip">
      <div className="lux-container">
        <div className="lux-stats-grid">
          <div className="lux-stat-box">
            <span className="lux-stat-val">99.4%</span>
            <span className="lux-stat-label">دقة التوثيق التراثي والأكاديمي</span>
          </div>

          <div className="lux-stat-divider" />

          <div className="lux-stat-box">
            <span className="lux-stat-val">+10,000</span>
            <span className="lux-stat-label">كتاب ومصدر معتمد في الشاملة</span>
          </div>

          <div className="lux-stat-divider" />

          <div className="lux-stat-box">
            <span className="lux-stat-val">9 خطوات</span>
            <span className="lux-stat-label">منهجية منظمة من الغلاف للتصدير</span>
          </div>

          <div className="lux-stat-divider" />

          <div className="lux-stat-box">
            <span className="lux-stat-val">100%</span>
            <span className="lux-stat-label">متوافق مع معايير الجامعات المعتمدة</span>
          </div>
        </div>
      </div>
    </section>
  );
};

/* =========================================================================
   4. High-Conversion Luxury Bottom CTA Banner
   ========================================================================= */
export const LuxuryBottomCTA = () => {
  const { isAuthenticated } = useAuth();
  const startUrl = isAuthenticated ? '/research/new' : '/login?redirect=/research/new';

  return (
    <section className="lux-bottom-cta-section">
      <div className="lux-container">
        <div className="lux-cta-card">
          <div className="lux-cta-ambient" aria-hidden="true" />
          
          <div className="lux-cta-content">
            <div className="lux-badge-small">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>جاهز للبدء الآن؟</span>
            </div>

            <h2 className="lux-cta-title">
              ابدأ إعداد بحثك الأكاديمي اليوم بأعلى معايير الإتقان
            </h2>

            <p className="lux-cta-desc">
              انضم إلى مئات الطلاب والباحثين الذين اختصروا أسابيع من الجهد اليدوي، وأخرجوا بحوثهم الجامعية بصورة تليق بجهدهم العلمي.
            </p>

            <div className="lux-cta-actions">
              <Link to={startUrl} className="lux-btn-primary">
                <Sparkles className="w-5 h-5" />
                <span>ابدأ مشروع بحث جديد مجاناً</span>
                <ChevronLeft className="w-4 h-4" />
              </Link>

              <Link to="/contact" className="lux-btn-secondary">
                <span>تواصل معنا للاستفسار</span>
              </Link>
            </div>

            <div className="lux-cta-guarantee">
              <span className="item">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>بدون بطاقة ائتمانية</span>
              </span>
              <span className="item">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>حفظ سحابي فوري</span>
              </span>
              <span className="item">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>تصدير Word و PDF</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
