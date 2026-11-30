import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Show, UserButton } from '@clerk/react';
import { motion } from 'framer-motion';
import { ArrowUpRight, BookOpen, Check, Menu, Play, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { useCMSContent } from '../../hooks/useCMSContent';

const Hero = ({ onOpenHowItWorks }) => {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const { content: navContent, tField } = useCMSContent('navigation');
  const [mobileOpen, setMobileOpen] = useState(false);
  const isArabic = i18n.language === 'ar';
  const isSomali = i18n.language === 'so';
  const startUrl = isAuthenticated ? '/research/new' : '/login?redirect=/research/new';
  const copy = isArabic
    ? { eyebrow: 'مساحة بحث أهدأ. نتائج أقوى.', title: 'حوّل فكرتك إلى بحث أكاديمي متكامل.', body: 'اكتب، نظّم، وثّق، وصدّر بحثك في مساحة ذكية مصممة للباحثين.', start: 'ابدأ بحثاً جديداً', demo: 'شاهد كيف تعمل', login: 'تسجيل الدخول', nav: ['الرئيسية', 'المميزات', 'كيف يعمل'] }
    : isSomali
    ? { eyebrow: 'Goob cilmi-baaris oo deggan. Natiijo xooggan.', title: 'Fikraddaada u beddel cilmi-baaris dhamaystiran.', body: 'Qor, habee, tixraac oo dhoofiso cilmi-baaristaada adigoo adeegsanaya hal meel oo caqli badan.', start: 'Bilow cilmi-baaris', demo: 'Daawo sida ay u shaqeyso', login: 'Gal', nav: ['Bogga hore', 'Astaamaha', 'Sida ay u shaqeyso'] }
    : { eyebrow: 'A calmer research workspace. Stronger outcomes.', title: 'Turn your idea into a finished academic paper.', body: 'Write, structure, cite, and export your research in one focused workspace built for scholars.', start: 'Start a new research', demo: 'See how it works', login: 'Sign in', nav: ['Home', 'Features', 'How it works'] };
  const websiteName = tField(navContent?.websiteName) || t('common.appName', 'Academic Research Assistant');
  const toggleLanguage = () => { const nextLang = isArabic ? 'en' : 'ar'; i18n.changeLanguage(nextLang); document.documentElement.dir = nextLang === 'ar' ? 'rtl' : 'ltr'; document.documentElement.lang = nextLang; };

  return <section className="ra-lp-hero">
    <div className="ra-lp-noise" aria-hidden="true" />
    <header className="ra-lp-nav">
      <Link to="/" className="ra-lp-brand" aria-label={websiteName}><span className="ra-lp-brand-mark"><BookOpen size={18} /></span><span><strong>{websiteName}</strong><small>RESEARCH / STUDIO</small></span></Link>
      <nav className="ra-lp-nav-links" aria-label="Main navigation"><a href="#features">{copy.nav[1]}</a><a href="#workflow">{copy.nav[2]}</a><Link to="/about">{isArabic ? 'من نحن' : isSomali ? 'Nagu saabsan' : 'About'}</Link></nav>
      <div className="ra-lp-nav-actions"><button type="button" className="ra-lp-language" onClick={toggleLanguage}>{isArabic ? 'EN' : 'عربي'}</button><Show when="signed-in"><UserButton afterSignOutUrl="/" /><Link to="/dashboard" className="ra-lp-nav-login">{user ? (isArabic ? 'لوحة التحكم' : 'Workspace') : 'Dashboard'}</Link></Show><Show when="signed-out"><Link to="/login" className="ra-lp-nav-login">{copy.login}</Link></Show><button type="button" className="ra-lp-menu" onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle menu">{mobileOpen ? <X size={19} /> : <Menu size={19} />}</button></div>
    </header>
    {mobileOpen && <nav className="ra-lp-mobile-nav"><a href="#features" onClick={() => setMobileOpen(false)}>{copy.nav[1]}</a><a href="#workflow" onClick={() => setMobileOpen(false)}>{copy.nav[2]}</a><Link to="/about" onClick={() => setMobileOpen(false)}>About</Link><Link to={startUrl} onClick={() => setMobileOpen(false)}>{copy.start}</Link></nav>}
    <div className="ra-lp-hero-grid">
      <motion.div className="ra-lp-hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}><div className="ra-lp-eyebrow"><span className="ra-lp-eyebrow-dot" />{copy.eyebrow}</div><h1>{copy.title}</h1><p>{copy.body}</p><div className="ra-lp-cta-row"><Link to={startUrl} className="ra-lp-btn-primary">{copy.start}<ArrowUpRight size={17} /></Link><button type="button" className="ra-lp-btn-ghost" onClick={onOpenHowItWorks}><span className="ra-lp-play"><Play size={12} fill="currentColor" /></span>{copy.demo}</button></div><div className="ra-lp-trust-row"><span><Check size={14} /> Free to start</span><span><Check size={14} /> Word &amp; PDF export</span><span><Check size={14} /> Built for scholars</span></div></motion.div>
      <motion.div className="ra-lp-hero-visual" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.1 }}><div className="ra-lp-visual-orbit orbit-one" /><div className="ra-lp-visual-orbit orbit-two" /><div className="ra-lp-visual-card"><img src="/images/landing-hero-art.png" alt="Books and a laptop in a focused research workspace" /></div><div className="ra-lp-floating-card ra-lp-citation-card"><span className="ra-lp-floating-icon"><Sparkles size={15} /></span><span><strong>Smart citations</strong><small>Sources organized as you write</small></span></div><div className="ra-lp-floating-card ra-lp-progress-card"><div className="ra-lp-progress-ring">82%</div><span><strong>Research progress</strong><small>Almost ready to export</small></span></div><span className="ra-lp-visual-tag">01 / FOCUS</span></motion.div>
    </div><div className="ra-lp-scroll-note"><span />Scroll to explore</div>
  </section>;
};
export default Hero;
