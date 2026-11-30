import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import AdminSidebar from '../components/AdminSidebar';
import AdminTopBar from '../components/AdminTopBar';
import { AdminLanguageProvider, useAdminLang } from '../context/AdminLanguageContext';
import { AdminThemeProvider, useAdminTheme } from '../context/AdminThemeContext';
import ErrorBoundary from '../../../components/common/ErrorBoundary';
import api from '../../../services/api';

const AdminLayoutContent = ({ children, maintenanceActive = false }) => {
  const { user } = useAuth();
  const { lang, isRtl, t } = useAdminLang();
  const { isDark } = useAdminTheme();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('admin_sidebar_collapsed') === 'true';
    } catch (_) {
      return false;
    }
  });

  const location = useLocation();

  // Sync document root direction and lang on language toggle
  useEffect(() => {
    const dir = isRtl ? 'rtl' : 'ltr';
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
    if (document.body) {
      document.body.dir = dir;
    }
  }, [lang, isRtl]);

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('admin_sidebar_collapsed', String(next));
      } catch (_) {}
      return next;
    });
  };

  // Close mobile drawer on route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  // Fetch site settings
  useEffect(() => {
    let isMounted = true;
    const loadLayoutData = async () => {
      try {
        const settingsRes = await api.get('/admin/settings').catch(() => ({ data: {} }));
        if (isMounted && settingsRes.data?.success) {
          setSiteSettings(settingsRes.data.data?.settings);
        }
      } catch (_) {
        // Fallback gracefully
      }
    };
    loadLayoutData();
    return () => {
      isMounted = false;
    };
  }, []);

  const isMaintenanceOn = maintenanceActive || siteSettings?.system?.maintenanceMode === true;

  return (
    <div
      className={`min-h-screen bg-[#F8FAFC] dark:bg-[#070D1A] flex flex-col text-slate-900 dark:text-slate-100 transition-colors duration-200 ${
        isRtl ? 'font-cairo' : 'font-sans'
      }`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* 1. Maintenance Warning Banner */}
      {isMaintenanceOn && (
        <div className="bg-amber-500 text-slate-950 px-5 py-2.5 text-xs sm:text-sm font-semibold flex items-center justify-between shadow-xs sticky top-0 z-50">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-slate-950 shrink-0" />
            <span>
              {t(
                'Notice: System maintenance mode is active for public visitors.',
                'تنبيه: وضع الصيانة مفعّل حالياً للموقع العام.'
              )}
            </span>
          </div>
          <Link
            to="/admin/settings?tab=maintenance"
            className="bg-slate-950 hover:bg-slate-900 text-amber-300 px-3 py-1 rounded-md text-xs font-semibold transition-all shrink-0 shadow-xs"
          >
            {t('Settings', 'الإعدادات')}
          </Link>
        </div>
      )}

      {/* 2. Workspace: Collapsible Sidebar + Top Bar + Body */}
      <div className="flex flex-1 relative min-h-0 min-w-0 overflow-x-hidden">
        {/* Left / Right Fixed Sidebar */}
        <AdminSidebar
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapse}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden bg-[#F8FAFC] dark:bg-[#070D1A] transition-colors">
          {/* Top Navigation Bar */}
          <AdminTopBar
            onToggleMobileMenu={() => setMobileMenuOpen(true)}
            siteSettings={siteSettings}
          />

          {/* Main Dashboard Body with Strict 8-Point Spacing */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto min-w-0">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};

const AdminLayout = ({ children, maintenanceActive = false }) => {
  return (
    <ErrorBoundary>
      <AdminThemeProvider>
        <AdminLanguageProvider>
          <AdminLayoutContent maintenanceActive={maintenanceActive}>
            {children}
          </AdminLayoutContent>
        </AdminLanguageProvider>
      </AdminThemeProvider>
    </ErrorBoundary>
  );
};

export default AdminLayout;
