import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  FileEdit,
  Sparkles,
  LayoutTemplate,
  BookOpen,
  FileDown,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  GraduationCap,
  BookMarked,
  Clock,
  Compass
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { useCMSContent } from '../../hooks/useCMSContent';
import Footer from '../../components/common/Footer';
import '../../styles/features.css';

const iconMap = {
  FileEdit,
  Sparkles,
  LayoutTemplate,
  BookOpen,
  FileDown,
  ShieldCheck,
  Clock,
  BookMarked
};

const defaultFeaturesAr = [
  {
    id: 'plan',
    icon: 'FileEdit',
    title: 'خطة بحث متكاملة',
    description: 'توليد واقتراح خطة بحث محكمة ومقسمة إلى أبواب وفصول ومطالب منطقية مع عزل تام للمسودات.'
  },
  {
    id: 'writing',
    icon: 'Sparkles',
    title: 'صياغة علمية متخصصة',
    description: 'مساعدة ذكية في صياغة المحتوى الأكاديمي بلغة عربية فصحى رصينة ومتسقة مع سياق البحث.'
  },
  {
    id: 'shamela',
    icon: 'BookOpen',
    title: 'توثيق المراجع والهوامش',
    description: 'تنظيم المصادر والمراجع الأكاديمية والربط المباشر مع المكتبة الشاملة وترتيبها هجائياً.'
  },
  {
    id: 'export',
    icon: 'FileDown',
    title: 'تصدير Word و PDF',
    description: 'تصدير فوري للبحث بصيغة DOCX القابلة للتحرير أو PDF بمعايير A4 وبجودة طباعة فائقة.'
  },
  {
    id: 'security',
    icon: 'ShieldCheck',
    title: 'أمان وخصوصية تامة',
    description: 'بياناتك وبحوثك محفوظة بأعلى درجات التشفير والسحابة الآمنة مع حفظ تلقائي فوري.'
  },
  {
    id: 'time',
    icon: 'Clock',
    title: 'توفير الوقت والجهد',
    description: 'اختصار ساعات طويلة من التنسيق والترتيب اليدوي للهوامش والفهارس بنقرة زر واحدة.'
  }
];

const colorVariants = ['teal', 'emerald', 'blue', 'amber', 'indigo', 'cyan'];

const FeaturesPage = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const { isAuthenticated } = useAuth();
  const { content: cmsFeatures, tField } = useCMSContent('features');

  const pageBadge =
    tField(cmsFeatures?.badge) ||
    (isRtl ? 'ميزات المنصة الأكاديمية' : 'Platform Capabilities');
  const pageTitle =
    tField(cmsFeatures?.title) ||
    (isRtl ? 'المميزات الأكاديمية والتقنية' : 'Academic & Technical Features');
  const pageDesc =
    tField(cmsFeatures?.description) ||
    (isRtl
      ? 'كل ما تحتاجه لإعداد بحث جامعي رصين متكامل في مكان واحد وبأعلى معايير الجودة الأكاديمية.'
      : 'Everything you need to author, cite, and export publication-grade academic research in one calm workspace.');

  const rawFeatures =
    Array.isArray(cmsFeatures?.features) && cmsFeatures.features.length > 0
      ? cmsFeatures.features
      : defaultFeaturesAr;

  const featuresList = rawFeatures.map((f, idx) => {
    const IconComp =
      f.icon && iconMap[f.icon]
        ? iconMap[f.icon]
        : [FileEdit, Sparkles, BookOpen, FileDown, ShieldCheck, Clock][idx % 6];

    return {
      id: f.id || `f-${idx}`,
      num: String(idx + 1).padStart(2, '0'),
      title: typeof f.title === 'string' ? f.title : tField(f.title),
      desc: typeof f.description === 'string' ? f.description : tField(f.description),
      icon: IconComp,
      variant: colorVariants[idx % colorVariants.length],
      linkTarget: isAuthenticated ? '/research/new' : '/how-it-works'
    };
  });

  const viewDetailsLabel =
    t('common.viewDetails') !== 'common.viewDetails'
      ? t('common.viewDetails')
      : isRtl
        ? 'عرض التفاصيل'
        : 'View details';

  return (
    <div className="bax-features" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* 1. Panoramic Campus Hero Banner */}
      <section className="bax-features-hero">
        <img
          src="/images/campus-hero-panorama.jpg"
          alt={isRtl ? 'الحرم الجامعي — المميزات' : 'University Campus — Features'}
          className="bax-features-hero-bg"
        />
        <div className="bax-features-hero-overlay" aria-hidden="true" />

        <motion.div
          className="bax-features-hero-inner"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="bax-features-breadcrumb">
            <Link to="/">{isRtl ? 'الرئيسية' : 'Home'}</Link>
            <span>/</span>
            <span>{pageBadge}</span>
          </div>

          <div className="bax-features-emblem">
            <Sparkles className="w-7 h-7" />
          </div>

          <h1 className="bax-features-title">{pageTitle}</h1>
          <p className="bax-features-subtitle">{pageDesc}</p>
        </motion.div>
      </section>

      {/* 2. Features Grid + CTA */}
      <main className="bax-features-container">
        <section className="bax-features-grid">
          {featuresList.map((feature, idx) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.id}
                className="bax-features-card"
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
              >
                <div className={`bax-features-card-rail ${feature.variant}`} />

                <div>
                  <div className="bax-features-card-top">
                    <div className={`bax-features-icon-box ${feature.variant}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="bax-features-num">{feature.num}</span>
                  </div>

                  <h2 className="bax-features-card-title">{feature.title}</h2>
                  <p className="bax-features-card-desc">{feature.desc}</p>
                </div>

                <div className="bax-features-card-foot">
                  <Link to={feature.linkTarget} className="bax-features-card-link">
                    <span>{viewDetailsLabel}</span>
                    <ArrowIcon className="w-4 h-4" />
                  </Link>
                </div>
              </motion.article>
            );
          })}
        </section>

        {/* 3. Refined Deep Navy-Emerald CTA Banner */}
        <section className="bax-features-cta">
          <div className="bax-features-cta-glow" aria-hidden="true" />
          <div className="bax-features-cta-inner">
            <div className="bax-features-cta-icon">
              <GraduationCap className="w-7 h-7" />
            </div>

            <h2 className="bax-features-cta-title">
              {isRtl ? 'جاهز لإعداد بحثك الأكاديمي المتكامل؟' : 'Ready to Craft Your Academic Research?'}
            </h2>
            <p className="bax-features-cta-sub">
              {isRtl
                ? 'ابدأ الآن مجاناً واكتشف كيف تختصر المنصة وقت التنسيق والتوثيق مع إخراج قياسي جاهز للطباعة.'
                : 'Start free today and experience streamlined citation, formatting, and instant A4 export.'}
            </p>

            <div className="bax-features-cta-actions">
              <Link
                to={isAuthenticated ? '/research/new' : '/register'}
                className="bax-features-btn-white"
              >
                <span>
                  {isAuthenticated
                    ? isRtl
                      ? 'ابدأ بحثاً جديداً'
                      : 'Start New Research'
                    : isRtl
                      ? 'إنشاء حساب مجاني'
                      : 'Create Free Account'}
                </span>
                <ArrowIcon className="w-4 h-4" />
              </Link>

              <Link to="/how-it-works" className="bax-features-btn-glass">
                <Compass className="w-4 h-4" />
                <span>{isRtl ? 'شاهد كيف يعمل' : 'How It Works'}</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default FeaturesPage;
