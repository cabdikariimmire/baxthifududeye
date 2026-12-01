import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { UserButton } from '@clerk/react';
import { useTranslation } from 'react-i18next';
import { useAuth, SignedIn, SignedOut } from '../../features/auth/AuthContext';
import { isNativeApk } from '../../utils/nativePlatform';
import { useCMSContent } from '../../hooks/useCMSContent';
import LanguageSwitcher from './LanguageSwitcher';
import PWAInstallButton from './PWAInstallButton';
import { useTheme } from '../../context/ThemeContext';
import {
  GraduationCap,
  LayoutDashboard,
  Menu,
  X,
  LogIn,
  UserPlus,
  ShieldCheck,
  Sun,
  Moon
} from 'lucide-react';

const Navbar = () => {
  const { t } = useTranslation();
  const { user, isAdmin, isSuperAdmin, logout } = useAuth();
  const isNative = isNativeApk();
  const { isDark, toggleTheme } = useTheme();
  const { content: navContent, tField } = useCMSContent('navigation');
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dynamic navbar height calculation for seamless sticky child offset
  useEffect(() => {
    const updateNavbarHeight = () => {
      const bar = document.getElementById('navbar-main-bar') || document.getElementById('site-navbar');
      if (bar) {
        const height = bar.offsetHeight || bar.getBoundingClientRect().height;
        if (height > 0) {
          const totalHeight = bar.id === 'navbar-main-bar' ? Math.round(height) + 1 : Math.round(height);
          document.documentElement.style.setProperty('--navbar-height', `${totalHeight}px`);
        }
      }
    };

    updateNavbarHeight();
    window.addEventListener('resize', updateNavbarHeight);
    return () => window.removeEventListener('resize', updateNavbarHeight);
  }, []);

  const websiteName = tField(navContent?.websiteName) || t('common.appName');
  const subtitle = tField(navContent?.subtitle) || t('common.appSubtitle');
  const loginText = tField(navContent?.loginButtonText) || t('common.login');
  const registerText = tField(navContent?.registerButtonText) || t('common.register');

  return (
    <header id="site-navbar" className="no-print sticky top-0 z-50 w-full bg-white/95 dark:bg-[#070D1A]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-[0_1px_3px_rgba(0,0,0,0.05)] font-cairo m-0 rounded-none transition-colors">
      <div id="navbar-main-bar" className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-[66px] sm:h-[76px] flex items-center justify-between gap-2">
        
        {/* Right (Brand Identity & Logo) */}
        <Link to="/" className="flex items-center gap-2 sm:gap-3 group transition-transform min-w-0 flex-1 sm:flex-initial sm:shrink-0 overflow-hidden">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-teal-700 via-teal-800 to-teal-950 flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-all shrink-0">
            <GraduationCap className="w-5 h-5 text-teal-100" />
          </div>
          <div className="flex flex-col min-w-0 text-start">
            <span className="font-extrabold text-[13px] sm:text-base text-slate-900 dark:text-white leading-tight tracking-tight truncate">
              {websiteName}
            </span>
            <span className="hidden sm:block text-xs text-teal-700 dark:text-teal-400 font-medium truncate">
              {subtitle}
            </span>
          </div>
        </Link>

        {/* Left Controls & Actions (Clean Rectangular & Compact Alignment) */}
        <div className="hidden sm:flex items-center gap-2.5 lg:gap-3 flex-shrink-0">
          {/* Light / Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-all cursor-pointer shadow-2xs group"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Theme"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400 group-hover:rotate-45 transition-transform" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700 dark:text-slate-300 group-hover:-rotate-12 transition-transform" />
            )}
          </button>

          {/* PWA Install Button */}
          <PWAInstallButton />

          {/* Language Switcher */}
          <LanguageSwitcher />

          <SignedIn>
            {/* Admin Dashboard Link */}
            {(isAdmin || isSuperAdmin || user?.role === 'editor') && (
              <Link
                to="/admin"
                className={`text-xs font-bold py-2 px-3 rounded-lg transition-all flex items-center gap-1.5 ${
                  location.pathname.startsWith('/admin')
                    ? 'bg-[#0B192C] text-white shadow-xs'
                    : 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200/80 dark:border-teal-800/80'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>لوحة الإدارة</span>
              </Link>
            )}

            {/* Dashboard Link */}
            <Link
              to="/dashboard"
              className={`text-xs sm:text-sm font-semibold py-2 px-3 rounded-lg transition-colors ${
                location.pathname === '/dashboard'
                  ? 'bg-slate-100 dark:bg-slate-800 text-teal-900 dark:text-teal-300 font-bold'
                  : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <span>{t('nav.dashboard')}</span>
            </Link>

            {/* User Avatar or Native Logout */}
            <div className="flex items-center ps-1">
              {isNative ? (
                <button
                  type="button"
                  onClick={logout}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  خروج
                </button>
              ) : (
                <UserButton afterSignOutUrl="/" />
              )}
            </div>
          </SignedIn>

          <SignedOut>
            <Link
              to="/login"
              className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 hover:text-teal-900 dark:hover:text-teal-300 px-3.5 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <span>{loginText || 'تسجيل الدخول'}</span>
            </Link>

            <Link
              to="/register"
              className="btn btn-primary text-xs sm:text-sm py-2 px-4.5 rounded-lg shadow-2xs hover:shadow-xs transition-all font-bold"
            >
              <span>{registerText || 'إنشاء حساب'}</span>
            </Link>
          </SignedOut>
        </div>

        {/* Mobile Hamburger Toggle */}
        <div className="sm:hidden flex items-center gap-1.5 shrink-0">
          {/* Mobile Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Theme"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700 dark:text-slate-300" />
            )}
          </button>

          <LanguageSwitcher compact />
          <SignedIn>
            {!isNative && (
              <div className="inline-flex items-center shrink-0">
                <UserButton afterSignOutUrl="/" />
              </div>
            )}
          </SignedIn>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-9 h-9 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Menu"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-slate-200 dark:border-slate-800 bg-white/98 dark:bg-[#070D1A]/98 backdrop-blur-md px-4 pt-3 pb-5 shadow-lg rounded-none transition-colors">
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-1.5 pb-2 border-b border-slate-100 dark:border-slate-800">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-center"
              >
                الرئيسية
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-center"
              >
                من نحن
              </Link>
              <Link
                to="/features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-center"
              >
                المميزات
              </Link>
              <Link
                to="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 px-3 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-center"
              >
                التواصل
              </Link>
            </div>
            <SignedIn>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-2 px-3 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4 text-teal-600" />
                <span>{t('nav.dashboard')}</span>
              </Link>
              {(isAdmin || isSuperAdmin || user?.role === 'editor') && (
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-2 px-3 rounded-lg text-sm font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/80 flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4 text-teal-600" />
                  <span>لوحة الإدارة</span>
                </Link>
              )}
              {isNative && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="w-full py-2 px-3 rounded-lg text-sm font-bold text-rose-600 hover:bg-rose-50 text-start cursor-pointer"
                >
                  تسجيل الخروج
                </button>
              )}
            </SignedIn>
            <SignedOut>
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 py-2 text-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-xs"
                >
                  {loginText || 'تسجيل الدخول'}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 py-2 text-center rounded-lg btn btn-primary font-bold text-xs"
                >
                  {registerText || 'إنشاء حساب'}
                </Link>
              </div>
            </SignedOut>
            <PWAInstallButton mobile={true} />
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
