import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  GraduationCap,
  Target,
  Compass,
  Award,
  Users,
  BookOpen,
  Layers,
  FileCheck,
  Printer,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Mail
} from 'lucide-react';
import { useCMSContent } from '../../hooks/useCMSContent';
import Footer from '../../components/common/Footer';
import '../../styles/about.css';

const AboutPage = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const { content: cmsAbout, tField } = useCMSContent('about');

  const pageTitle = tField(cmsAbout?.title, 'عن منصة مساعد البحث الأكاديمي');
  const pageIntro = tField(
    cmsAbout?.introduction,
    'منظومة متطورة تجمع بين منهجية البحث العلمي الصارمة والذكاء الاصطناعي لتيسير إعداد الأبحاث والرسائل الجامعية وفق الأصول المعيارية.'
  );
  const pageVision = tField(
    cmsAbout?.vision,
    'أن نكون البيئة الرقمية الرائدة في مساندة الباحثين وطلاب الدراسات العليا، وتمكينهم من إنتاج بحوث علمية منضبطة شكلاً ومضموناً، تلبي أعلى معايير النشر والتحكيم الجامعي بأيسر السبل وأعلى درجات الدقة.'
  );
  const pageMission = tField(
    cmsAbout?.mission,
    'توفير أدوات ذكية ومحكمة تأخذ بيد الباحث خطوة بخطوة؛ ابتداءً من تفكيك إشكالية البحث وصياغة خطته، مروراً بتحرير المطالب والتوثيق الدقيق في الهوامش، وانتهاءً بالإخراج والطباعة القياسية A4.'
  );

  const metrics = [
    { val: '٩ خطوات', lbl: 'منهجية بحثية منظمة' },
    { val: '+١٠ آلاف', lbl: 'كتاب ومصدر في الشاملة' },
    { val: 'A4 قياسي', lbl: 'محاكاة طباعة دقيقة' },
    { val: 'Word + PDF', lbl: 'تصدير فوري معتمد' }
  ];

  const reasons = [
    {
      num: '01',
      icon: Layers,
      title: 'تخفيف العبء الشكلي',
      desc: 'يستهلك الباحثون والطلاب وقتاً طويلاً في ضبط المسافات والهوامش والفهارس، مما يصرفهم عن جوهر البحث والتحليل العلمي الرصين.'
    },
    {
      num: '02',
      icon: FileCheck,
      title: 'توحيد المعايير الأكاديمية',
      desc: 'ضمان الالتزام الصارم بقواعد كتابة الهوامش السفلية، والترتيب الهجائي للمصادر والمراجع بعد تجريد أرقام الأجزاء والصفحات.'
    },
    {
      num: '03',
      icon: Printer,
      title: 'تطابق الشاشة مع المطبوع',
      desc: 'حل مشكلة اختلاف تنسيق الصفحات بين برامج المعالجة النصية والطباعة الورقية من خلال محاكاة فيزيائية دقيقة لأبعاد A4.'
    }
  ];

  const audiences = [
    {
      icon: Users,
      title: 'الطلاب والدارسون',
      desc: 'إعداد بحوث التخرج والتكاليف الفصلية وفق مواصفات كلياتهم وأقسامهم العلمية.'
    },
    {
      icon: Award,
      title: 'باحثو الدراسات العليا',
      desc: 'تنظيم رسائل الماجستير والدكتوراه وهيكلة الأبواب والفصول وضبط المراجع.'
    },
    {
      icon: BookOpen,
      title: 'أعضاء هيئة التدريس',
      desc: 'إعداد الأوراق البحثية المحكمة والمراجعات العلمية بسرعة وموثوقية عالية.'
    },
    {
      icon: GraduationCap,
      title: 'المؤسسات التعليمية',
      desc: 'مواءمة أطر البحوث والأغلفة الرسمية مع هوية الكليات والجامعات المختلفة.'
    }
  ];

  return (
    <div className="bax-about" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* 1. Panoramic Campus Hero Header */}
      <section className="bax-about-hero">
        <img
          src="/images/campus-hero-panorama.jpg"
          alt="الحرم الجامعي — عن المنصة"
          className="bax-about-hero-bg"
        />
        <div className="bax-about-hero-overlay" aria-hidden="true" />

        <motion.div
          className="bax-about-hero-inner"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="bax-about-breadcrumb">
            <Link to="/">الرئيسية</Link>
            <span>/</span>
            <span>عن المنصة</span>
          </div>

          <div className="bax-about-emblem">
            <GraduationCap className="w-7 h-7" />
          </div>

          <h1 className="bax-about-title">{pageTitle}</h1>
          <p className="bax-about-intro">{pageIntro}</p>

          <div className="bax-about-metrics">
            {metrics.map((m) => (
              <div key={m.val} className="bax-about-metric">
                <span className="bax-about-metric-val">{m.val}</span>
                <span className="bax-about-metric-lbl">{m.lbl}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* Main Content Sections */}
      <div className="bax-about-container">
        {/* 2. Vision & Mission Cards */}
        <section className="bax-about-vm-grid">
          <motion.div
            className="bax-about-vm-card"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35 }}
          >
            <div className="bax-about-vm-accent vision" />
            <span className="bax-about-vm-watermark" aria-hidden="true">٠١</span>
            <div className="bax-about-vm-icon vision">
              <Compass className="w-6 h-6" />
            </div>
            <h2 className="bax-about-vm-title">{t('about.visionTitle', 'رؤيتنا الأكاديمية')}</h2>
            <p className="bax-about-vm-body">{pageVision}</p>
          </motion.div>

          <motion.div
            className="bax-about-vm-card"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: 0.08 }}
          >
            <div className="bax-about-vm-accent mission" />
            <span className="bax-about-vm-watermark" aria-hidden="true">٠٢</span>
            <div className="bax-about-vm-icon mission">
              <Target className="w-6 h-6" />
            </div>
            <h2 className="bax-about-vm-title">{t('about.missionTitle', 'رسالتنا')}</h2>
            <p className="bax-about-vm-body">{pageMission}</p>
          </motion.div>
        </section>

        {/* 3. Why Platform Was Built */}
        <section className="bax-about-why">
          <div className="bax-about-section-head">
            <span className="bax-about-pill">
              <Sparkles className="w-3.5 h-3.5" />
              <span>دوافع التطوير</span>
            </span>
            <h2 className="bax-about-heading">لماذا تم إنشاء هذه المنصة؟</h2>
          </div>

          <div className="bax-about-why-grid">
            {reasons.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.num} className="bax-about-why-card">
                  <div className="bax-about-why-top">
                    <div className="bax-about-why-icon">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="bax-about-why-num">{item.num}</span>
                  </div>
                  <h3 className="bax-about-why-title">{item.title}</h3>
                  <p className="bax-about-why-desc">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Target Audiences */}
        <section>
          <div className="bax-about-section-head centered">
            <span className="bax-about-pill">
              <Users className="w-3.5 h-3.5" />
              <span>المجتمع الأكاديمي</span>
            </span>
            <h2 className="bax-about-heading">الفئات المستهدفة</h2>
            <p className="bax-about-sub">
              صُممت المنصة لتلبي احتياجات مختلف أطراف المجتمع الأكاديمي والبحثي
            </p>
          </div>

          <div className="bax-about-aud-grid">
            {audiences.map((aud) => {
              const Icon = aud.icon;
              return (
                <div key={aud.title} className="bax-about-aud-card">
                  <div className="bax-about-aud-icon">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="bax-about-aud-title">{aud.title}</h3>
                  <p className="bax-about-aud-desc">{aud.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Bottom CTA Banner */}
        <section className="bax-about-cta">
          <div className="bax-about-cta-glow" aria-hidden="true" />
          <div className="bax-about-cta-inner">
            <h2 className="bax-about-cta-title">
              {t('about.ctaTitle', 'ابدأ بتجربة المنصة اليوم')}
            </h2>
            <p className="bax-about-cta-sub">
              {t(
                'about.ctaSubtitle',
                'انضم إلى مئات الباحثين الذين يعتمدون على المنصة في إخراج أبحاثهم الجامعية بجودة لا تضاهى.'
              )}
            </p>
            <div className="bax-about-cta-actions">
              <Link to="/research/new" className="bax-about-btn-white">
                <span>{t('hero.startFree', 'بدء بحث جديد الآن')}</span>
                <ArrowIcon className="w-4 h-4" />
              </Link>
              <Link to="/contact" className="bax-about-btn-glass">
                <Mail className="w-4 h-4" />
                <span>تواصل معنا</span>
              </Link>
            </div>
          </div>
        </section>
      </div>

      <Footer />
    </div>
  );
};

export default AboutPage;
