import React from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Home,
  Users,
  Settings,
  LogOut,
  X,
  GraduationCap,
  Headphones,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';

const ADMIN_NAVIGATION = [
  {
    name: 'لوحة التحكم',
    href: '/admin',
    icon: Home,
    exact: true
  },
  {
    name: 'المستخدمين والباحثين',
    href: '/admin/users',
    icon: Users,
    exact: false
  },
  {
    name: 'محادثات الدعم والتصعيد',
    href: '/admin/users?tab=support',
    icon: Headphones,
    exact: false
  },
  {
    name: 'قاعدة معرفة المساعد',
    href: '/admin/settings?tab=knowledge',
    icon: Sparkles,
    exact: false
  },
  {
    name: 'الإعدادات العامة',
    href: '/admin/settings',
    icon: Settings,
    exact: false
  }
];

const AdminSidebar = ({
  mobileOpen = false,
  onCloseMobile,
  siteSettings
}) => {
  const location = useLocation();
  const { user, logout } = useAuth();

  const brandName = siteSettings?.websiteName || 'مساعد البحث الأكاديمي';

  const isItemActive = (item) => {
    if (item.href.includes('?tab=')) {
      const [path, query] = item.href.split('?');
      return location.pathname === path && location.search.includes(query);
    }
    if (item.href === '/admin/users') {
      return location.pathname === '/admin/users' && !location.search.includes('tab=support');
    }
    if (item.href === '/admin/settings') {
      return location.pathname === '/admin/settings' && !location.search.includes('tab=knowledge');
    }
    if (item.exact) {
      return location.pathname === item.href;
    }
    return location.pathname.startsWith(item.href);
  };

  // Get user initials (e.g. "AH")
  const getInitials = (name) => {
    if (!name) return 'AH';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container: Fixed Dark Navy on Desktop, Drawer on Mobile */}
      <aside
        className={`fixed top-0 bottom-0 right-0 z-40 w-64 xl:w-[270px] bg-[#071A2E] text-slate-200 flex flex-col justify-between transition-transform duration-300 ease-in-out border-l border-slate-800/60 shadow-2xl lg:shadow-none lg:static lg:translate-x-0 font-cairo shrink-0 ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
        dir="rtl"
      >
        <div>
          {/* Top Brand Area */}
          <div className="h-20 px-6 flex items-center justify-between border-b border-slate-800/40">
            <Link
              to="/admin"
              className="flex items-center gap-3.5 group focus:outline-none"
              onClick={onCloseMobile}
            >
              <div className="w-10 h-10 rounded-2xl bg-[#0F8F83] flex items-center justify-center text-white shadow-md shadow-[#0F8F83]/30 shrink-0">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-black text-white tracking-wide truncate max-w-[155px]">
                  {brandName}
                </span>
                <span className="text-xs text-slate-400 font-medium font-tajawal">
                  لوحة الإدارة
                </span>
              </div>
            </Link>

            {/* Close Button on Mobile */}
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
              aria-label="إغلاق القائمة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links: Exactly 3 Items */}
          <nav className="p-4 space-y-2">
            {ADMIN_NAVIGATION.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item);

              return (
                <NavLink
                  key={item.href}
                  to={item.href}
                  onClick={onCloseMobile}
                  className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-bold transition-all duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#0F8F83] text-white shadow-md shadow-[#0F8F83]/25 font-black'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                  }`}
                >
                  <Icon
                    className={`w-5 h-5 shrink-0 ${
                      active ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile Section */}
        <div className="p-5 border-t border-slate-800/50 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#0F8F83] flex items-center justify-center text-white text-xs font-black shrink-0 shadow-sm">
              {getInitials(user?.name)}
            </div>
            <div className="min-w-0 flex flex-col">
              <span className="text-sm font-bold text-white truncate max-w-[150px]">
                {user?.name || 'Ahmed'}
              </span>
              <span className="text-xs text-slate-400 truncate max-w-[150px] font-tajawal">
                {user?.email || 'ahmed@example.com'}
              </span>
            </div>
          </div>

          <button
            onClick={() => logout()}
            className="w-full flex items-center gap-2.5 pt-2 text-rose-500 hover:text-rose-400 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0 text-rose-500" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
