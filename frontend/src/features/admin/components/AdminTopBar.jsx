import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Bell,
  Menu,
  User,
  Settings,
  LogOut,
  ExternalLink,
  X,
  Sun,
  Moon,
  Globe,
  CheckCircle2,
  Check,
  ChevronDown,
  FileText,
  Users as UsersIcon,
  Sparkles,
  Shield,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useAdminLang } from '../context/AdminLanguageContext';
import { useAdminTheme } from '../context/AdminThemeContext';
import api from '../../../services/api';

const AdminTopBar = ({ onToggleMobileMenu, siteSettings }) => {
  const { user, logout } = useAuth();
  const { lang, isRtl, setLang, t } = useAdminLang();
  const { isDark, toggleTheme } = useAdminTheme();
  const navigate = useNavigate();

  // Search dialog state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // Dropdown states
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: 'New research generated via AI Assistant',
      titleAr: 'تم إنشاء بحث جديد عبر مساعد الذكاء الاصطناعي',
      time: '10 min ago',
      unread: true,
      icon: Sparkles,
      color: 'text-amber-500 bg-amber-50 dark:bg-amber-950/50'
    },
    {
      id: 2,
      title: 'System backup completed successfully',
      titleAr: 'تم النسخ الاحتياطي للنظام بنجاح',
      time: '1 hour ago',
      unread: true,
      icon: CheckCircle2,
      color: 'text-teal-500 bg-teal-50 dark:bg-teal-950/50'
    },
    {
      id: 3,
      title: 'New scholar account registered',
      titleAr: 'تم تسجيل حساب باحث جديد',
      time: '3 hours ago',
      unread: false,
      icon: UsersIcon,
      color: 'text-blue-500 bg-blue-50 dark:bg-blue-950/50'
    }
  ]);

  const profileRef = useRef(null);
  const notifRef = useRef(null);
  const langRef = useRef(null);
  const searchInputRef = useRef(null);

  // Only English and Arabic
  const LANGUAGES = [
    {
      code: 'ar',
      label: 'العربية',
      subtitle: 'الواجهة العربية (RTL)',
      badge: 'ع',
      nativeName: 'العربية'
    },
    {
      code: 'en',
      label: 'English',
      subtitle: 'English Interface (LTR)',
      badge: 'EN',
      nativeName: 'English'
    }
  ];

  const currentLang = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setProfileOpen(false);
        setNotificationsOpen(false);
        setLangMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Focus search input when modal opens
  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotificationsOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced Live Search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setSearching(true);
        const res = await api.get('/admin/users', {
          params: { q: searchQuery, limit: 5 }
        });
        const users = res.data?.data?.users || [];
        setSearchResults(users);
      } catch (_) {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const markAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  const getInitials = (name) => {
    if (!name) return 'A';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return name.slice(0, 1).toUpperCase();
  };

  return (
    <>
      <header
        className="sticky top-0 z-30 h-16 sm:h-18 bg-white/95 dark:bg-[#0B132B]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 transition-colors"
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        {/* Left Section: Mobile Menu Toggle & Breadcrumbs */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition-colors cursor-pointer shrink-0"
            aria-label={t('Toggle Menu', 'القائمة')}
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 min-w-0">
            <span className="hidden sm:inline text-[#0F8F83] font-bold">
              {t('Academic Research Assistant', 'مساعد البحث الأكاديمي')}
            </span>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
            <span className="text-slate-900 dark:text-white font-bold truncate max-w-[130px] xs:max-w-[180px] sm:max-w-none">
              {t('Admin Dashboard', 'لوحة التحكم')}
            </span>
          </div>
        </div>

        {/* Center: Command Palette / Search Pill */}
        <div className="hidden md:flex flex-1 max-w-md justify-center px-4">
          <button
            onClick={() => setSearchOpen(true)}
            className="w-full h-10 px-4 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-slate-400 dark:text-slate-400 cursor-pointer transition-all shadow-2xs group"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Search className="w-4 h-4 text-slate-400 group-hover:text-[#0F8F83] transition-colors shrink-0" />
              <span className="text-xs text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 truncate select-none">
                {t(
                  'Search scholars, research, settings...',
                  'ابحث عن باحثين، أبحاث، إعدادات...'
                )}
              </span>
            </div>
            <kbd className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded shadow-2xs select-none">
              <span>Ctrl</span>
              <span>K</span>
            </kbd>
          </button>
        </div>

        {/* Right Section: Actions, Notifications, Theme, Language, Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 pe-1 sm:pe-2">
          {/* 1. Website Shortcut ("View Website") */}
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={t('View Public Website', 'زيارة الموقع الرئيسي')}
          >
            <span>{t('View Website', 'الموقع')}</span>
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
          </Link>

          {/* 2. Light / Dark Mode Toggle */}
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-all cursor-pointer"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Theme"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400 animate-spin-once" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          {/* 3. PREMIUM DESIGN LANGUAGE SELECT (Arabic & English Only) */}
          <div className="relative select-none" ref={langRef}>
            <button
              onClick={() => setLangMenuOpen((prev) => !prev)}
              className="h-9 px-2 sm:px-3 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 hover:bg-slate-200/90 dark:hover:bg-slate-700/90 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-1.5 sm:gap-2 text-xs font-bold text-slate-800 dark:text-slate-100 transition-all cursor-pointer shadow-2xs group"
              aria-label="Select Language"
              aria-expanded={langMenuOpen}
            >
              <div className="w-5 h-5 rounded-md bg-[#0F8F83]/15 text-[#0F8F83] dark:text-teal-400 flex items-center justify-center font-black text-[10px] group-hover:scale-105 transition-transform">
                {currentLang.badge}
              </div>
              <span className="hidden sm:inline font-extrabold tracking-tight">
                {currentLang.label}
              </span>
              <span className="hidden md:inline text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 bg-white/80 dark:bg-slate-900/80 px-1.5 py-0.5 rounded-md border border-slate-200/50 dark:border-slate-700/50">
                {currentLang.code}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                  langMenuOpen ? 'rotate-180 text-[#0F8F83]' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {langMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className={`absolute top-full mt-2 w-64 max-w-[calc(100vw-24px)] bg-white dark:bg-[#0B132B] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-2 z-50 ${
                    isRtl ? 'left-0' : 'right-0'
                  }`}
                >
                  <div className="px-2.5 py-1.5 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/80 mb-1 flex items-center justify-between">
                    <span>{isRtl ? 'اختيار اللغة' : 'Language Select'}</span>
                    <Globe className="w-3.5 h-3.5 text-[#0F8F83]" />
                  </div>

                  <div className="space-y-1">
                    {LANGUAGES.map((l) => {
                      const isSelected = lang === l.code;
                      return (
                        <button
                          key={l.code}
                          onClick={() => {
                            setLang(l.code);
                            setLangMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-teal-50/90 dark:bg-teal-950/60 text-[#0F8F83] dark:text-teal-300 font-extrabold border border-teal-200/70 dark:border-teal-800/60 shadow-2xs'
                              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 font-semibold'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                                isSelected
                                  ? 'bg-[#0F8F83] text-white shadow-xs'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {l.badge}
                            </span>
                            <div className="text-left rtl:text-right">
                              <p className="font-extrabold text-xs text-slate-900 dark:text-white leading-tight">
                                {l.label}
                              </p>
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                                {l.subtitle}
                              </p>
                            </div>
                          </div>

                          {isSelected && (
                            <Check className="w-4 h-4 text-[#0F8F83] dark:text-teal-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 4. Notifications Bell with Popover */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setNotificationsOpen((prev) => !prev)}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors relative cursor-pointer"
              aria-label={t('Notifications', 'الإشعارات')}
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {notificationsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className={`absolute top-full mt-2 w-80 max-w-[calc(100vw-24px)] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-3 z-50 ${
                    isRtl ? 'left-0' : 'right-0'
                  }`}
                >
                  <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800 px-1">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {t('System Notifications', 'إشعارات النظام')}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-[11px] text-[#0F8F83] dark:text-teal-400 font-bold hover:underline cursor-pointer"
                      >
                        {t('Mark all read', 'تحديد الكل كمقروء')}
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto pt-1">
                    {notifications.map((n) => {
                      const IconComponent = n.icon || Bell;
                      return (
                        <div
                          key={n.id}
                          className="py-2.5 px-2 hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-xl transition-colors flex items-start gap-2.5"
                        >
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${n.color}`}
                          >
                            <IconComponent className="w-3.5 h-3.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-snug">
                              {isRtl ? n.titleAr : n.title}
                            </p>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {n.time}
                            </span>
                          </div>
                          {n.unread && (
                            <span className="w-2 h-2 rounded-full bg-[#0F8F83] shrink-0 mt-1" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Subtle Vertical Divider */}
          <div className="h-6 w-px bg-slate-200/80 dark:bg-slate-800 mx-0.5 sm:mx-1 hidden sm:block" />

          {/* 5. User Profile Dropdown */}
          <div className="relative me-1 sm:me-2" ref={profileRef}>
            <button
              onClick={() => setProfileOpen((prev) => !prev)}
              className="h-10 px-2 sm:px-3 rounded-xl bg-slate-100/90 dark:bg-slate-800/90 hover:bg-slate-200/90 dark:hover:bg-slate-700/90 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-2 sm:gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-100 transition-all cursor-pointer shadow-2xs group"
              aria-label="User Account Menu"
              aria-expanded={profileOpen}
            >
              {/* Avatar Squircle with Online Indicator */}
              <div className="relative shrink-0">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-gradient-to-tr from-[#0F8F83] via-[#14B8A6] to-teal-300 flex items-center justify-center text-white text-[11px] sm:text-xs font-black shadow-xs group-hover:scale-105 transition-transform">
                  {getInitials(user?.name)}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-500 border border-white dark:border-[#0B132B]" />
              </div>

              {/* Name & Role */}
              <div className="hidden sm:flex flex-col text-left rtl:text-right leading-tight">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white group-hover:text-[#0F8F83] dark:group-hover:text-teal-300 transition-colors truncate max-w-[110px]">
                  {user?.name || 'Ahmed'}
                </span>
                <span className="text-[10px] text-[#0F8F83] dark:text-teal-400 font-semibold truncate capitalize">
                  {user?.role === 'super_admin' ? t('Super Admin', 'مشرف عام') : user?.role || t('Admin', 'مسؤول')}
                </span>
              </div>

              {/* Dropdown Chevron */}
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 transition-transform duration-200 ${
                  profileOpen ? 'rotate-180 text-[#0F8F83]' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className={`absolute top-full mt-2 w-56 max-w-[calc(100vw-24px)] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-2 z-50 ${
                    isRtl ? 'left-0' : 'right-0'
                  }`}
                >
                  <div className="p-2.5 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {user?.name || 'Administrator'}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {user?.email || 'admin@academic.edu'}
                    </p>
                    <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-teal-600 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300 px-2 py-0.5 rounded-full">
                      <Shield className="w-3 h-3" />
                      <span>{user?.role || 'Admin'}</span>
                    </div>
                  </div>

                  <Link
                    to="/account"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <User className="w-4 h-4 text-slate-400" />
                    <span>{t('My Account', 'حسابي')}</span>
                  </Link>

                  <Link
                    to="/admin/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Settings className="w-4 h-4 text-slate-400" />
                    <span>{t('Settings', 'الإعدادات')}</span>
                  </Link>

                  <div className="border-t border-slate-100 dark:border-slate-800 my-1 pt-1">
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer text-left rtl:text-right"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{t('Log Out', 'تسجيل الخروج')}</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Global Command Palette / Quick Search Dialog */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-start justify-center pt-24 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              transition={{ duration: 0.15 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
              dir={isRtl ? 'rtl' : 'ltr'}
            >
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
                <Search className="w-5 h-5 text-[#0F8F83] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder={t(
                    'Search scholars by name, email, or research...',
                    'ابحث عن الباحثين بالاسم أو البريد...'
                  )}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-transparent border-none text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                />
                <button
                  onClick={() => setSearchOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search Results List */}
              <div className="max-h-72 overflow-y-auto p-2">
                {searching ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    {t('Searching database...', 'جارٍ البحث في قاعدة البيانات...')}
                  </div>
                ) : searchResults.length > 0 ? (
                  <div className="space-y-1">
                    {searchResults.map((userItem) => (
                      <div
                        key={userItem._id}
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/admin/users`);
                        }}
                        className="p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer flex items-center justify-between transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#0F8F83] dark:text-teal-400 flex items-center justify-center font-bold text-xs">
                            {getInitials(userItem.name)}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              {userItem.name}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {userItem.email}
                            </p>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-full uppercase">
                          {userItem.role}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : searchQuery.trim() ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    {t('No matching records found', 'لا توجد نتائج مطابقة')}
                  </div>
                ) : (
                  <div className="p-4 text-xs text-slate-400 space-y-1">
                    <p className="font-semibold text-slate-500 dark:text-slate-400">
                      {t('Quick Jump:', 'روابط سريعة:')}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        onClick={() => {
                          setSearchOpen(false);
                          navigate('/admin/users');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                      >
                        {t('Scholars List', 'قائمة الباحثين')}
                      </button>
                      <button
                        onClick={() => {
                          setSearchOpen(false);
                          navigate('/admin/reports');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                      >
                        {t('Analytics', 'الإحصائيات')}
                      </button>
                      <button
                        onClick={() => {
                          setSearchOpen(false);
                          navigate('/admin/settings?tab=payment');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                      >
                        {t('Finance', 'المالية')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AdminTopBar;
