import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { ClerkProvider } from '@clerk/react';
import { arSA } from '@clerk/localizations';
import { AuthProvider } from './features/auth/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/common/Navbar';
import ProtectedRoute from './components/common/ProtectedRoute';

// Public Marketing & Informational Pages
import LandingPage from './pages/LandingPage';
import NativeAppHome from './components/mobile/NativeAppHome';
import NativeBottomNav from './components/mobile/NativeBottomNav';
import AboutPage from './pages/public/AboutPage';
import FeaturesPage from './pages/public/FeaturesPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import PricingPage from './pages/public/PricingPage';
import FAQPage from './pages/public/FAQPage';
import ContactPage from './pages/public/ContactPage';
import PrivacyPolicyPage from './pages/public/PrivacyPolicyPage';
import TermsOfServicePage from './pages/public/TermsOfServicePage';

// Authentication Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import SSOCallbackPage from './pages/auth/SSOCallbackPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import VerifyEmailPage from './pages/auth/VerifyEmailPage';

// Scholar Application Pages
import DashboardPage from './pages/DashboardPage';
import ResearchWizardPage from './pages/ResearchWizardPage';
import AccountPage from './pages/account/AccountPage';

// Admin Components & Pages
import AdminRoute from './components/common/AdminRoute';
import AdminLayout from './features/admin/layouts/AdminLayout';
import AdminDashboardPage from './features/admin/pages/DashboardPage';
import AdminReportsPage from './features/admin/pages/ReportsPage';
import AdminUsersPage from './features/admin/pages/UsersPage';
import AdminUsersOnboardPage from './features/admin/pages/UsersOnboardPage';
import AdminSettingsPage from './features/admin/pages/SettingsPage';
import WhatsAppOnboardingModal from './components/auth/WhatsAppOnboardingModal';
import MaintenancePage from './pages/public/MaintenancePage';
import FloatingChatbot from './components/chat/FloatingChatbot';
import { PWAOfflineIndicator, PWAUpdateNotification } from './components/common/PWAStatusIndicators';
import PWAFloatingBanner from './components/common/PWAFloatingBanner';
import api from './services/api';
import { useAuth } from './features/auth/AuthContext';

const CLERK_PUBLISHABLE_KEY =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ||
  'pk_test_YWxlcnQtbW9sbHVzay0xODI2LmNsZXJrLmFjY291bnRzLmRldiQ';

const arabicLocalization = {
  ...arSA,
  socialButtonsBlockButton: 'المتابعة باستخدام Google',
  socialButtonsBlockButton__google: 'المتابعة باستخدام Google',
  socialButtonsIconButton: 'المتابعة باستخدام Google',
  socialButtonsIconButton__google: 'المتابعة باستخدام Google',
  dividerText: 'أو',
  formFieldLabel__emailAddress: 'البريد الإلكتروني',
  formFieldInputPlaceholder__emailAddress: 'أدخل بريدك الإلكتروني',
  formFieldLabel__password: 'كلمة المرور',
  formFieldInputPlaceholder__password: 'أدخل كلمة المرور',
  formFieldInputPlaceholder__password__new: 'أدخل كلمة المرور',
  formFieldInputPlaceholder__passwordCreation: 'أدخل كلمة المرور',
  formFieldInputPlaceholder__newPassword: 'أدخل كلمة المرور',
  formFieldInputPlaceholder__createPassword: 'أدخل كلمة المرور',
  signIn: {
    start: {
      title: 'تسجيل الدخول',
      subtitle: 'مرحباً بك مجدداً في مساعد البحث الأكاديمي',
      actionText: 'ليس لديك حساب؟',
      actionLink: 'إنشاء حساب',
      formFieldInputPlaceholder__password: 'أدخل كلمة المرور'
    },
    formButtonPrimary: 'تسجيل الدخول'
  },
  signUp: {
    start: {
      title: 'إنشاء حساب جديد',
      subtitle: 'انضم إلى مساعد البحث الأكاديمي وابدأ إعداد أبحاثك بسهولة',
      actionText: 'لديك حساب بالفعل؟',
      actionLink: 'تسجيل الدخول',
      formFieldInputPlaceholder__password: 'أدخل كلمة المرور',
      formFieldInputPlaceholder__newPassword: 'أدخل كلمة المرور'
    },
    formButtonPrimary: 'إنشاء حساب'
  }
};

const clerkAppearance = {
  layout: {
    socialButtonsPlacement: 'top',
    socialButtonsVariant: 'blockButton',
    logoPlacement: 'none'
  },
  variables: {
    colorPrimary: '#0F8F83',
    colorText: '#0F2747',
    colorTextSecondary: '#64748B',
    colorBackground: '#ffffff',
    colorInputBackground: '#ffffff',
    colorInputText: '#0F2747',
    borderRadius: '1rem',
    fontFamily: 'Cairo, sans-serif'
  },
  elements: {
    rootBox: 'inline-flex justify-center',
    card: 'w-full max-w-[420px] bg-white rounded-[28px] border border-slate-200/80 shadow-[0_10px_35px_-5px_rgba(0,0,0,0.06),0_0_1px_rgba(0,0,0,0.08)] p-6 sm:p-7 box-border',
    header: 'hidden',
    headerTitle: 'hidden',
    headerSubtitle: 'hidden',
    main: 'gap-3.5',
    socialButtons: 'w-full flex flex-col gap-2',
    socialButtonsBlockButton: 'w-full border border-slate-200 hover:border-slate-300 hover:bg-slate-50/60 py-3 px-4 rounded-2xl transition-all text-[#0F2747] font-cairo font-bold text-sm flex items-center justify-center gap-2.5 shadow-2xs',
    socialButtonsBlockButtonText: 'font-cairo font-bold text-sm text-[#0F2747]',
    dividerRow: 'my-3.5 flex items-center',
    dividerLine: 'bg-slate-200',
    dividerText: 'font-cairo text-xs text-slate-400 px-3 bg-white font-medium',
    form: 'flex flex-col gap-3',
    formFieldLabel: 'font-cairo text-xs font-bold text-[#0F2747] mb-1.5 text-right block',
    formFieldInput: 'w-full py-2.5 px-4 rounded-2xl border border-slate-200 focus:border-[#0F8F83] focus:ring-2 focus:ring-[#0F8F83]/20 text-[#0F2747] text-sm font-tajawal text-right transition-all',
    formButtonPrimary: 'btn btn-primary bg-[#0F8F83] hover:bg-[#0d7b70] text-white font-bold py-3 px-4 rounded-2xl transition-all shadow-none w-full text-sm font-cairo cursor-pointer',
    footerAction: 'mt-4 pt-4 border-t border-slate-100 text-center font-cairo text-xs text-slate-500',
    footerActionText: 'text-slate-500 font-cairo text-xs',
    footerActionLink: 'text-[#0F8F83] hover:text-[#0d7b70] font-bold font-cairo underline mr-1',
    userButtonPopoverFooter: 'hidden',
    footer: 'hidden'
  }
};

const AppContent = () => {
  const location = useLocation();
  const { user, isAdmin, isSuperAdmin } = useAuth();
  const [siteSettings, setSiteSettings] = useState(null);

  useEffect(() => {
    let isMounted = true;
    api.get('/public/settings')
      .then((res) => {
        if (isMounted && res.data?.success) {
          setSiteSettings(res.data.data);
        }
      })
      .catch((err) => console.warn('Could not fetch public settings:', err.message));
    return () => { isMounted = false; };
  }, []);

  const isMaintenanceOn = siteSettings?.system?.maintenanceMode === true;
  const isElevated = isAdmin || isSuperAdmin || user?.role === 'editor';
  const [isNativeApp] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('native') === '1') {
        sessionStorage.setItem('baxthi_native_apk', '1');
        return true;
      }
      return Capacitor.isNativePlatform() || sessionStorage.getItem('baxthi_native_apk') === '1';
    } catch (_) {
      return Capacitor.isNativePlatform();
    }
  });
  const isAdminPath = location.pathname.startsWith('/admin');
  const isOverlayHeaderPath =
    (!isNativeApp && location.pathname === '/') ||
    location.pathname.startsWith('/login') ||
    location.pathname.startsWith('/register') ||
    location.pathname.startsWith('/sso-callback');
  const isExplicitMaintenancePath = location.pathname === '/maintenance';
  const isAuthPath = location.pathname.startsWith('/login') ||
                     location.pathname.startsWith('/register') ||
                     location.pathname.startsWith('/sso-callback') ||
                     location.pathname.startsWith('/forgot-password') ||
                     location.pathname.startsWith('/reset-password') ||
                     location.pathname.startsWith('/verify-email');

  // Enforce Maintenance Page for public visitors when maintenance mode is active
  if (isMaintenanceOn && !isElevated && !isAuthPath && !isExplicitMaintenancePath) {
    return (
      <MaintenancePage
        title={siteSettings?.system?.maintenanceTitle}
        message={siteSettings?.system?.maintenanceMessage}
        websiteName={siteSettings?.websiteName}
        logo={siteSettings?.logo}
      />
    );
  }

  return (
    <div className="app-container">
      {/* PWA Network Offline Status Banner */}
      <PWAOfflineIndicator />

      {!isAdminPath && !isExplicitMaintenancePath && !isOverlayHeaderPath && <Navbar />}
      <main className={isAdminPath ? 'admin-main-content' : `main-content ${isNativeApp && !isAuthPath ? 'pb-16' : ''}`}>
        <Routes>
          {/* Public Marketing Routes (or Native App Home inside APK) */}
          <Route path="/" element={isNativeApp ? <NativeAppHome /> : <LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsOfServicePage />} />
          <Route path="/terms-of-service" element={<TermsOfServicePage />} />

          {/* Authentication Routes */}
          <Route path="/login/*" element={<LoginPage />} />
          <Route path="/register/*" element={<RegisterPage />} />
          <Route path="/sso-callback" element={<SSOCallbackPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />

          {/* Protected Scholar Research Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <AccountPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/research/new"
            element={
              <ProtectedRoute>
                <ResearchWizardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/research/:id"
            element={
              <ProtectedRoute>
                <ResearchWizardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/research/:id/step/:stepId"
            element={
              <ProtectedRoute>
                <ResearchWizardPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Dashboard Routes — Exactly 3 Main Top-Level Menus */}
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminLayout maintenanceActive={isMaintenanceOn}>
                  <AdminDashboardPage />
                </AdminLayout>
              </AdminRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <AdminRoute>
                <AdminLayout maintenanceActive={isMaintenanceOn}>
                  <AdminReportsPage />
                </AdminLayout>
              </AdminRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <AdminRoute>
                <AdminLayout maintenanceActive={isMaintenanceOn}>
                  <AdminUsersPage />
                </AdminLayout>
              </AdminRoute>
            }
          />
          <Route
            path="/admin/onboard"
            element={
              <AdminRoute>
                <AdminLayout maintenanceActive={isMaintenanceOn}>
                  <AdminUsersOnboardPage />
                </AdminLayout>
              </AdminRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <AdminRoute>
                <AdminLayout maintenanceActive={isMaintenanceOn}>
                  <AdminSettingsPage />
                </AdminLayout>
              </AdminRoute>
            }
          />

          {/* Dedicated Maintenance Page Route */}
          <Route
            path="/maintenance"
            element={
              <MaintenancePage
                title={siteSettings?.system?.maintenanceTitle}
                message={siteSettings?.system?.maintenanceMessage}
                websiteName={siteSettings?.websiteName}
                logo={siteSettings?.logo}
              />
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Floating WhatsApp Contact Assistant - only on Web Home page */}
      {!isNativeApp && !isExplicitMaintenancePath && location.pathname === '/' && <FloatingChatbot />}

      {/* PWA Version Update Notification */}
      {!isNativeApp && <PWAUpdateNotification />}

      {/* Floating PWA Install Banner (Web only, hidden inside APK) */}
      {!isNativeApp && <PWAFloatingBanner />}

      {/* Native Android App Bottom Tab Bar */}
      {isNativeApp && !isAdminPath && !isAuthPath && !isExplicitMaintenancePath && <NativeBottomNav />}

      {/* WhatsApp OTP Onboarding Modal */}
      <WhatsAppOnboardingModal />
    </div>
  );
};

const App = () => {
  return (
    <ClerkProvider
      publishableKey={CLERK_PUBLISHABLE_KEY}
      appearance={clerkAppearance}
      localization={arabicLocalization}
    >
      <Router>
        <AuthProvider>
          <ThemeProvider>
            <AppContent />
          </ThemeProvider>
        </AuthProvider>
      </Router>
    </ClerkProvider>
  );
};

export default App;
