import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Show, UserButton } from '@clerk/react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Menu, Play, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { useCMSContent } from '../../hooks/useCMSContent';

const Hero = ({ copy, startUrl, onOpenHowItWorks }) => {
  const { t, i18n } = useTranslation();
  const { user, isAuthenticated, isAdmin, isSuperAdmin } = useAuth();
  const canAccessAdmin = isAdmin || isSuperAdmin || user?.role === 'editor';
  const { content: navContent, tField } = useCMSContent('navigation');
  const [mobileOpen, setMobileOpen] = useState(false);
  const isArabic = i18n.language === 'ar';
  const Arrow = isArabic ? ArrowLeft : ArrowRight;
  const websiteName = tField(navContent?.websiteName) || t('common.appName', 'Academic Research Assistant');
  const closeMenu = () => setMobileOpen(false);
  const toggleLanguage = () => i18n.changeLanguage(isArabic ? 'en' : 'ar');

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKeyDown = (e) => e.key === 'Escape' && setMobileOpen(false);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const links = (
    <>
      <a href="#features" onClick={closeMenu}>{copy.nav.features}</a>
      <a href="#steps" onClick={closeMenu}>{copy.nav.steps}</a>
      <Link to="/about" onClick={closeMenu}>{copy.nav.about}</Link>
      <Link to="/contact" onClick={closeMenu}>{copy.nav.contact}</Link>
    </>
  );

  return (
    <>
      <header className="ra-lp-header">
        <div className="ra-lp-container ra-lp-nav">
          <Link to="/" className="ra-lp-brand">
            <span className="ra-lp-brand-mark"><BookOpen size={18} /></span>
            <strong>{websiteName}</strong>
          </Link>
          <nav className="ra-lp-nav-links">{links}</nav>
          <div className="ra-lp-nav-actions">
            <button type="button" className="ra-lp-language ra-lp-language-desktop" onClick={toggleLanguage}>{copy.nav.language}</button>
            <Show when="signed-in">
              {canAccessAdmin && (
                <Link to="/admin" className="ra-lp-nav-admin">
                  <ShieldCheck size={14} />
                  <span>{copy.nav.admin || 'لوحة الإدارة'}</span>
                </Link>
              )}
              <Link to="/dashboard" className="ra-lp-nav-login">{copy.nav.dashboard}</Link>
              <UserButton afterSignOutUrl="/" />
            </Show>
            <Show when="signed-out">
              <Link to="/login" className="ra-lp-nav-login">{copy.nav.login}</Link>
            </Show>
            <button type="button" className="ra-lp-menu" onClick={() => setMobileOpen((v) => !v)} aria-label={copy.nav.menu} aria-expanded={mobileOpen}>
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {mobileOpen && (
          <nav className="ra-lp-mobile-nav">
            {links}
            <button
              type="button"
              className="ra-lp-mobile-lang"
              onClick={() => {
                toggleLanguage();
                closeMenu();
              }}
            >
              {copy.nav.language}
            </button>
            {isAuthenticated && canAccessAdmin && (
              <Link to="/admin" onClick={closeMenu}>{copy.nav.admin || 'لوحة الإدارة'}</Link>
            )}
            {isAuthenticated
              ? <Link to="/dashboard" onClick={closeMenu}>{copy.nav.dashboard}</Link>
              : <Link to="/login" onClick={closeMenu}>{copy.nav.login}</Link>}
          </nav>
        )}
      </header>

      <section className="ra-lp-hero">
        <div className="ra-lp-container ra-lp-hero-grid">
          <div className="ra-lp-hero-copy">
            <span className="ra-lp-eyebrow">{copy.hero.eyebrow}</span>
            <h1>{copy.hero.title} <em>{copy.hero.accent}</em></h1>
            <p>{copy.hero.body}</p>
            <div className="ra-lp-cta-row">
              <Link to={startUrl} className="ra-lp-btn ra-lp-btn-primary">{copy.hero.start}<Arrow size={17} /></Link>
              <button type="button" className="ra-lp-btn ra-lp-btn-secondary" onClick={onOpenHowItWorks}><Play size={15} />{copy.hero.demo}</button>
            </div>
            <ul className="ra-lp-points">
              {copy.hero.points.map((point) => <li key={point}><Check size={15} />{point}</li>)}
            </ul>
          </div>
          <div className="ra-lp-art" aria-hidden="true">
            <img src="/images/landing-hero-art.png" alt="" width="1200" height="896" />
          </div>
        </div>
      </section>
    </>
  );
};

export default Hero;
