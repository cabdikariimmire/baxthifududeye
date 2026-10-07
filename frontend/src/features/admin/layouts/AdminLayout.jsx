import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  AlertTriangle,
  GraduationCap,
  ExternalLink
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import AdminSidebar from '../components/AdminSidebar';
import api from '../../../services/api';

const AdminLayout = ({ children, maintenanceActive = false }) => {
  const { user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState(null);
  const location = useLocation();

  // Close mobile drawer on route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Fetch site settings for branding/logo
  useEffect(() => {
    let isMounted = true;
    const loadSettings = async () => {
      try {
        const res = await api.get('/admin/settings');
        if (res.data?.success && isMounted) {
          setSiteSettings(res.data.data?.settings);
        }
      } catch (_) {
        // Fallback gracefully
      }
    };
    loadSettings();
    return () => {
      isMounted = false;
    };
  }, []);

  const isMaintenanceOn = maintenanceActive || siteSettings?.system?.maintenanceMode === true;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-cairo text-slate-800" dir="rtl">
      {/* 1. Maintenance Mode Warning Banner for Administrators */}
      {isMaintenanceOn && (
        <div className="bg-amber-500 text-slate-950 px-5 py-2.5 text-xs sm:text-sm font-bold flex items-center justify-between shadow-xs sticky top-0 z-50">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-slate-950 shrink-0 animate-pulse" />
            <span>
              تنبيه: وضع الصيانة مفعّل حالياً للموقع العام — يتلقى الزوار صفحة الصيانة بينما يمكنك أنت الإدارة بحرية.
            </span>
          </div>
          <Link
            to="/admin/settings?tab=maintenance"
            className="bg-slate-950 hover:bg-slate-900 text-amber-300 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 mr-3 shadow-xs"
          >
            إدارة الصيانة
          </Link>
        </div>
      )}

      {/* 2. Top Header for Mobile & Tablet (< 1024px) */}
      <header className="lg:hidden sticky top-0 z-30 bg-[#0B192C] text-white px-5 h-16 border-b border-slate-800 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors cursor-pointer"
            aria-label="فتح القائمة الرئيسية"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0F8F83] flex items-center justify-center text-white text-xs font-black">
              <GraduationCap className="w-4 h-4" />
            </div>
            <span className="font-extrabold text-sm text-white truncate max-w-[180px]">
              {siteSettings?.websiteName || 'لوحة الإدارة'}
            </span>
          </div>
        </div>

        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-teal-400 hover:text-teal-300 flex items-center gap-1.5 font-tajawal font-bold"
        >
          <span>الموقع</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </header>

      {/* 3. Main Workspace Container with Fixed/Sticky Sidebar */}
      <div className="flex flex-1 relative min-h-0">
        {/* Desktop & Mobile Sidebar */}
        <AdminSidebar
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          siteSettings={siteSettings}
        />

        {/* Content Viewport */}
        <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          <div className="flex-1 p-6 sm:p-8 lg:p-10 max-w-[1600px] w-full mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
