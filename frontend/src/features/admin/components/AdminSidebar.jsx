import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  BarChart3,
  Settings,
  GraduationCap,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  ChevronsLeft,
  X,
  ShieldCheck,
  Activity,
  Layers
} from 'lucide-react';
import { useAdminLang } from '../context/AdminLanguageContext';

const NAV_SECTIONS = [
  {
    titleEn: 'MAIN WORKSPACE',
    titleAr: 'مساحة العمل الرئيسية',
    items: [
      {
        id: 'dashboard',
        labelEn: 'Dashboard',
        labelAr: 'لوحة التحكم',
        href: '/admin',
        exact: true,
        icon: LayoutDashboard,
        color: 'text-teal-400'
      },
      {
        id: 'users',
        labelEn: 'Scholars',
        labelAr: 'الباحثون والطلاب',
        href: '/admin/users',
        exact: false,
        icon: Users,
        color: 'text-purple-400'
      },
      {
        id: 'reports',
        labelEn: 'Analytics & Reports',
        labelAr: 'التقارير والإحصائيات',
        href: '/admin/reports',
        exact: false,
        icon: BarChart3,
        color: 'text-emerald-400'
      }
    ]
  },
  {
    titleEn: 'SYSTEM & PREFERENCES',
    titleAr: 'النظام والإعدادات',
    items: [
      {
        id: 'settings',
        labelEn: 'System Settings',
        labelAr: 'إعدادات النظام',
        href: '/admin/settings',
        exact: false,
        icon: Settings,
        color: 'text-slate-400'
      }
    ]
  }
];

const AdminSidebar = ({
  mobileOpen = false,
  onCloseMobile,
  collapsed = false,
  onToggleCollapse
}) => {
  const location = useLocation();
  const { isRtl, t } = useAdminLang();

  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const isCollapsed = onToggleCollapse !== undefined ? collapsed : internalCollapsed;

  const toggleCollapse = () => {
    if (onToggleCollapse) {
      onToggleCollapse();
    } else {
      setInternalCollapsed((prev) => !prev);
    }
  };

  const isItemActive = (item) => {
    const currentPath = location.pathname;
    const currentSearch = location.search;
    if (item.exact) {
      return currentPath === item.href && !currentSearch;
    }
    if (item.href.includes('?')) {
      const [path, query] = item.href.split('?');
      return currentPath === path && currentSearch.includes(query);
    }
    return (
      currentPath === item.href ||
      (item.href !== '/admin' && currentPath.startsWith(item.href))
    );
  };

  const brandTitle = t('Academic Research', 'مساعد البحث الأكاديمي');
  const brandSubtitle = t('Admin SaaS Platform', 'منصة الإدارة الذكية');

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCloseMobile}
            className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Deep Navy Sidebar with Modern Glass Borders */}
      <aside
        className={`fixed top-0 bottom-0 ${
          isRtl ? 'right-0 border-l border-slate-800/80' : 'left-0 border-r border-slate-800/80'
        } z-40 bg-[#0A1224] text-slate-200 flex flex-col justify-between transition-[width] duration-300 ease-in-out shadow-2xl lg:static lg:translate-x-0 shrink-0 select-none ${
          isCollapsed ? 'w-20' : 'w-[264px]'
        } ${
          mobileOpen
            ? 'translate-x-0'
            : isRtl
            ? 'translate-x-full lg:translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        <div className="flex flex-col flex-1 min-h-0">
          {/* 1. Header with Academic Brand Identity */}
          <div
            className={`h-20 px-4 flex items-center ${
              isCollapsed ? 'justify-center' : 'justify-between'
            } border-b border-slate-800/80 shrink-0`}
          >
            <Link
              to="/admin"
              className="flex items-center gap-3 group focus:outline-none min-w-0"
              onClick={onCloseMobile}
            >
              {/* Branded Squircle with Graduation Cap */}
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0F8F83] via-[#14B8A6] to-teal-300 flex items-center justify-center text-white shadow-lg shadow-teal-500/20 shrink-0 group-hover:scale-105 transition-transform">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>

              {!isCollapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-extrabold text-white tracking-tight truncate leading-tight group-hover:text-teal-300 transition-colors">
                    {brandTitle}
                  </span>
                  <span className="text-[11px] text-teal-400/90 font-semibold tracking-wide">
                    {brandSubtitle}
                  </span>
                </div>
              )}
            </Link>

            {/* Mobile Close Button */}
            {!isCollapsed && (
              <button
                onClick={onCloseMobile}
                className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
                aria-label="Close Menu"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* 2. Menu Navigation with Framer Motion Animated Indicator */}
          <nav className="p-3 flex-1 overflow-y-auto space-y-5 scrollbar-thin scrollbar-thumb-slate-800">
            {NAV_SECTIONS.map((section, sIdx) => (
              <div key={sIdx} className="space-y-1">
                {!isCollapsed && (
                  <div className="px-3 pt-2 pb-1.5 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                    {isRtl ? section.titleAr : section.titleEn}
                  </div>
                )}

                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item);

                  return (
                    <Link
                      key={item.id}
                      to={item.href}
                      onClick={onCloseMobile}
                      title={isCollapsed ? (isRtl ? item.labelAr : item.labelEn) : undefined}
                      className={`relative flex items-center ${
                        isCollapsed
                          ? 'justify-center p-2.5 h-[44px]'
                          : 'justify-between px-3.5 h-[44px]'
                      } rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer group ${
                        active
                          ? 'text-white font-extrabold'
                          : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                      }`}
                    >
                      {/* Active Background Pill using Framer Motion layoutId */}
                      {active && (
                        <motion.div
                          layoutId="activeNavIndicator"
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#0F8F83] to-[#14B8A6] shadow-md shadow-teal-500/25 -z-10"
                          transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                        />
                      )}

                      <div
                        className={`flex items-center gap-3 min-w-0 z-10 ${
                          isCollapsed ? 'justify-center' : ''
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            active
                              ? 'text-white'
                              : `${item.color || 'text-slate-400'} group-hover:text-white`
                          }`}
                        />
                        {!isCollapsed && (
                          <span className="truncate">
                            {isRtl ? item.labelAr : item.labelEn}
                          </span>
                        )}
                      </div>

                      {!isCollapsed && (
                        <div className="flex items-center gap-1.5 z-10">
                          {active && (
                            <span className="text-white/80">
                              {isRtl ? (
                                <ChevronLeft className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </span>
                          )}
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* AI Engine Status Widget Anchored at Bottom */}
          {!isCollapsed && (
            <div className="p-3 shrink-0">
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-900 to-[#0F1E36] border border-teal-500/20 text-xs shadow-inner">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500" />
                    </span>
                    <span className="font-extrabold text-white text-[11px]">
                      {t('AI Engine Active', 'محرك الذكاء متصل')}
                    </span>
                  </div>
                  <span className="text-[10px] text-teal-300 font-bold bg-teal-500/20 px-2 py-0.5 rounded-full">
                    99.8%
                  </span>
                </div>
                <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden mb-1.5">
                  <div className="bg-gradient-to-r from-teal-500 to-amber-400 h-1.5 rounded-full w-[72%]" />
                </div>
                <p className="text-[10px] text-slate-400 leading-tight">
                  {t('NVIDIA Llama 3.1 70B • Fast response', 'نموذج نيفيديا لاما 3.1 • استجابة فورية')}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 3. Footer: Desktop Collapse Toggle */}
        <div className="border-t border-slate-800/80 bg-[#070D1A] shrink-0">
          <button
            onClick={toggleCollapse}
            className="hidden lg:flex w-full items-center justify-between px-4 py-2.5 text-slate-400 hover:text-white hover:bg-slate-800/40 transition-colors cursor-pointer text-xs font-semibold"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {!isCollapsed && (
              <span>{isRtl ? 'طي القائمة' : 'Collapse Sidebar'}</span>
            )}
            <div className="w-5 h-5 flex items-center justify-center">
              {isRtl ? (
                isCollapsed ? <ChevronsLeft className="w-4 h-4" /> : <ChevronsRight className="w-4 h-4" />
              ) : (
                isCollapsed ? <ChevronsRight className="w-4 h-4" /> : <ChevronsLeft className="w-4 h-4" />
              )}
            </div>
          </button>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
