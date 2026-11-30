import React from 'react';
import { motion } from 'framer-motion';
import {
  Settings,
  CreditCard,
  Palette,
  Image as ImageIcon,
  Sparkles,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { useAdminLang } from '../context/AdminLanguageContext';

export const SETTINGS_NAV_ITEMS = [
  {
    id: 'general',
    labelEn: 'General',
    labelAr: 'الإعدادات العامة',
    descEn: 'Platform identity & basic info',
    descAr: 'معلومات وهوية المنصة الأساسية',
    icon: Settings,
    defaultTab: 'general'
  },
  {
    id: 'payment',
    labelEn: 'Payment & Pricing',
    labelAr: 'المالية والدعم',
    descEn: 'Subscription, plans & SoomarPay',
    descAr: 'بوابات الدفع واشتراكات SoomarPay',
    icon: CreditCard,
    defaultTab: 'payment'
  },
  {
    id: 'branding',
    labelEn: 'Branding & Identity',
    labelAr: 'الهوية والمظهر',
    descEn: 'Logo, name, colors & appearance',
    descAr: 'الشعار، الألوان، والمظهر البصري',
    icon: Palette,
    defaultTab: 'branding'
  },
  {
    id: 'content',
    labelEn: 'Content & Media',
    labelAr: 'المحتوى والوسائط',
    descEn: 'Showcase cards, media & videos',
    descAr: 'البطاقات المتحركة، الوسائط والفيديوهات',
    icon: ImageIcon,
    defaultTab: 'hero-cards'
  },
  {
    id: 'ai-templates',
    labelEn: 'AI & Templates',
    labelAr: 'الذكاء والقوالب',
    descEn: 'Research templates & AI knowledge engine',
    descAr: 'قوالب الأبحاث ومساعد المعرفة الأكاديمية',
    icon: Sparkles,
    defaultTab: 'templates'
  },
  {
    id: 'system',
    labelEn: 'System & Maintenance',
    labelAr: 'النظام والصيانة',
    descEn: 'Maintenance mode & system tools',
    descAr: 'وضع الصيانة، النظام وبيانات التواصل',
    icon: SlidersHorizontal,
    defaultTab: 'maintenance'
  }
];

const SettingsTabs = ({ activeTab, onTabChange, isMaintenanceActive }) => {
  const { isRtl, t } = useAdminLang();

  // Normalize active tab to one of the 6 nav items
  const getActiveNavId = (tab) => {
    if (tab === 'general') return 'general';
    if (tab === 'payment') return 'payment';
    if (tab === 'branding') return 'branding';
    if (['content', 'hero-cards', 'images', 'videos', 'hero-texts'].includes(tab)) return 'content';
    if (['ai-templates', 'templates', 'knowledge'].includes(tab)) return 'ai-templates';
    if (['system', 'maintenance', 'contact', 'config'].includes(tab)) return 'system';
    return 'general';
  };

  const currentNavId = getActiveNavId(activeTab);

  return (
    <nav className="w-full" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* 1. Mobile Horizontal Scrollable Pill Navigation (< lg) */}
      <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-2 scrollbar-none -mx-1 px-1">
        {SETTINGS_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = currentNavId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.defaultTab || item.id)}
              className={`shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shadow-2xs select-none ${
                isActive
                  ? 'bg-[#0F8F83] text-white shadow-teal-500/20'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
              <span>{isRtl ? item.labelAr : item.labelEn}</span>
              {item.id === 'system' && isMaintenanceActive && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {/* 2. Desktop Vertical Stacked Navigation Cards (>= lg) */}
      <div className="hidden lg:block space-y-2.5">
        {SETTINGS_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = currentNavId === item.id;
          const ChevronIcon = isRtl ? ChevronLeft : ChevronRight;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.defaultTab || item.id)}
              className={`w-full relative text-left rtl:text-right p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 cursor-pointer select-none flex items-center justify-between group overflow-hidden ${
                isActive
                  ? 'bg-[#E6F4F1] dark:bg-teal-950/40 border-[#0F8F83] dark:border-teal-500/80 shadow-xs ring-1 ring-[#0F8F83]/20'
                  : 'bg-white dark:bg-slate-900 border-slate-200/70 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-850'
              }`}
            >
              {/* Active Leading Indicator Line */}
              {isActive && (
                <motion.div
                  layoutId="activeVerticalIndicator"
                  className="absolute inset-y-0 start-0 w-1.5 bg-[#0F8F83] rounded-e"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}

              <div className="flex items-center gap-3.5 min-w-0 pr-2 rtl:pr-0 rtl:pl-2">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
                    isActive
                      ? 'bg-white dark:bg-slate-800 text-[#0F8F83] dark:text-teal-300 shadow-2xs border border-teal-200/60 dark:border-teal-700/60'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-transparent'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm truncate leading-tight block ${
                        isActive
                          ? 'font-black text-[#0F2747] dark:text-white'
                          : 'font-extrabold text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {isRtl ? item.labelAr : item.labelEn}
                    </span>
                    {item.id === 'system' && isMaintenanceActive && (
                      <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                    )}
                  </div>
                  <p
                    className={`text-[11px] truncate mt-0.5 ${
                      isActive
                        ? 'text-[#0F8F83] dark:text-teal-300 font-semibold'
                        : 'text-slate-400 dark:text-slate-500 font-medium'
                    }`}
                  >
                    {isRtl ? item.descAr : item.descEn}
                  </p>
                </div>
              </div>

              {/* Trailing Chevron */}
              <ChevronIcon
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                  isActive
                    ? 'text-[#0F8F83] dark:text-teal-400 translate-x-0.5 rtl:-translate-x-0.5'
                    : 'text-slate-300 dark:text-slate-600 group-hover:text-slate-400 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5'
                }`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default SettingsTabs;
