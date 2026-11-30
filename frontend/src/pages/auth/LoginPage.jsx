import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { useSignIn } from '@clerk/react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Check,
  Mail,
  Lock,
  AlertCircle,
  Loader2,
  ArrowLeft,
  ArrowRight,
  GraduationCap
} from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import { useCMSContent } from '../../hooks/useCMSContent';
import '../../styles/auth.css';

const GoogleLogo = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
    />
  </svg>
);

const LoginPage = () => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();
  const { signIn, errors: clerkErrors, fetchStatus } = useSignIn();
  const { content: navContent, tField } = useCMSContent('navigation');

  const websiteName =
    tField(navContent?.websiteName) ||
    t('common.appName', 'مساعد البحث الأكاديمي');
  const subtitle =
    tField(navContent?.subtitle) ||
    t('common.appSubtitle', 'من الفكرة إلى البحث المتكامل');

  const rawRedirect = searchParams.get('redirect') || location.state?.from?.pathname || '/dashboard';
  const redirectTo = rawRedirect.startsWith('/') ? rawRedirect : '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [step, setStep] = useState('credentials'); // 'credentials' | 'otp'
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const toggleLanguage = () => {
    const nextLang = isRtl ? 'en' : 'ar';
    i18n.changeLanguage(nextLang);
    document.documentElement.dir = nextLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = nextLang;
  };

  const extractClerkError = (err) => {
    if (!err) return '';
    return (
      err.longMessage ||
      err.message ||
      err.errors?.[0]?.longMessage ||
      err.errors?.[0]?.message ||
      ''
    );
  };

  const finalizeSession = async () => {
    await signIn.finalize({
      navigate: ({ session, decorateUrl }) => {
        if (session?.currentTask) {
          navigate('/dashboard', { replace: true });
          return;
        }
        const url = decorateUrl(redirectTo);
        if (url.startsWith('http')) {
          window.location.href = url;
        } else {
          navigate(url, { replace: true });
        }
      }
    });
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    if (!signIn) {
      setErrorMsg('جاري تهيئة بوابة الدخول، يرجى المحاولة بعد لحظة.');
      return;
    }

    setGoogleLoading(true);
    try {
      const { error } = await signIn.sso({
        strategy: 'oauth_google',
        redirectUrl: redirectTo,
        redirectCallbackUrl: '/sso-callback'
      });

      if (error) {
        setErrorMsg(extractClerkError(error) || 'تعذر الاتصال بحساب Google.');
        setGoogleLoading(false);
      }
    } catch (err) {
      setErrorMsg(extractClerkError(err) || 'تعذر تسجيل الدخول عبر Google.');
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!email.trim() || !password) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
      return;
    }

    if (!signIn) {
      setErrorMsg('خدمة المصادقة قيد التحميل، يرجى الانتظار لحظة.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await signIn.password({
        emailAddress: email.trim(),
        password
      });

      if (error) {
        setErrorMsg(extractClerkError(error) || 'بيانات الدخول غير صحيحة.');
        return;
      }

      if (signIn.status === 'complete') {
        await finalizeSession();
        return;
      }

      if (signIn.status === 'needs_second_factor' || signIn.status === 'needs_client_trust') {
        await signIn.mfa.sendEmailCode();
        setStep('otp');
        return;
      }

      setErrorMsg('يرجى إكمال التحقق الأمني للمتابعة.');
    } catch (err) {
      setErrorMsg(extractClerkError(err) || 'حدث خطأ أثناء تسجيل الدخول.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!otpCode.trim()) {
      setErrorMsg('يرجى إدخال رمز التحقق المرسل إلى بريدك.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await signIn.mfa.verifyEmailCode({ code: otpCode.trim() });
      if (error) {
        setErrorMsg(extractClerkError(error) || 'رمز التحقق غير صحيح.');
        return;
      }
      if (signIn.status === 'complete') {
        await finalizeSession();
      }
    } catch (err) {
      setErrorMsg(extractClerkError(err) || 'تعذر التحقق من الرمز.');
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = submitting || fetchStatus === 'fetching';
  const activeError =
    errorMsg ||
    clerkErrors?.fields?.identifier?.message ||
    clerkErrors?.fields?.password?.message ||
    clerkErrors?.fields?.code?.message ||
    clerkErrors?.global?.[0]?.message ||
    '';

  return (
    <div className="bax-auth" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bax-auth-canvas">
        <img
          src="/images/campus-hero-panorama.jpg"
          alt={isRtl ? 'الحرم الجامعي — تسجيل الدخول' : 'University Campus — Sign In'}
          className="bax-auth-bg-img"
        />
        <div className="bax-auth-overlay" aria-hidden="true" />

        {/* Matching Transparent Top Header */}
        <header className="bax-auth-nav">
          <div className="bax-auth-nav-inner">
            <Link to="/" className="bax-auth-brand">
              <div className="bax-auth-logo-badge">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="bax-auth-brand-text">
                <span className="bax-auth-brand-title">{websiteName}</span>
                <span className="bax-auth-brand-sub">{subtitle}</span>
              </div>
            </Link>

            <div className="bax-auth-nav-actions">
              <button type="button" onClick={toggleLanguage} className="bax-auth-pill-link">
                {isRtl ? 'English' : 'العربية'}
              </button>
              <Link to="/" className="bax-auth-pill-link">
                <span>{isRtl ? 'العودة للرئيسية' : 'Back to Home'}</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Centered Floating Frosted Auth Card */}
        <main className="bax-auth-stage">
          <motion.div
            className="bax-auth-card"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="bax-auth-card-head">
              <div className="bax-auth-card-emblem">
                <GraduationCap className="w-6 h-6" />
              </div>
              <h1 className="bax-auth-title">
                {step === 'otp'
                  ? (isRtl ? 'التحقق من البريد' : 'Verify Your Email')
                  : (isRtl ? 'تسجيل الدخول' : 'Sign In')}
              </h1>
              <p className="bax-auth-subtitle">
                {step === 'otp'
                  ? (isRtl ? `أدخل رمز التحقق المرسل إلى ${email}` : `Enter the code sent to ${email}`)
                  : (isRtl ? 'مرحباً بك مجدداً في مساعد البحث الأكاديمي' : 'Welcome back to your academic research workspace')}
              </p>
            </div>

            {/* Segmented Mode Switcher */}
            <div className="bax-auth-switcher" role="tablist">
              <Link to="/login" className="bax-auth-switch-tab active" aria-current="page">
                {isRtl ? 'تسجيل الدخول' : 'Sign In'}
              </Link>
              <Link to="/register" className="bax-auth-switch-tab">
                {isRtl ? 'حساب جديد' : 'Create Account'}
              </Link>
            </div>

            {activeError && (
              <div className="bax-error-box" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{activeError}</span>
              </div>
            )}

            <AnimatePresence mode="wait">
              {step === 'credentials' ? (
                <motion.div
                  key="credentials"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  {/* Working Clerk v6 Google SSO Button */}
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={googleLoading || isBusy}
                    className="bax-google-btn"
                  >
                    {googleLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <GoogleLogo />
                    )}
                    <span>{isRtl ? 'المتابعة باستخدام Google' : 'Continue with Google'}</span>
                  </button>

                  <div className="bax-divider">
                    <span>{isRtl ? 'أو عبر البريد الإلكتروني' : 'or with email'}</span>
                  </div>

                  <form onSubmit={handleSubmit} className="bax-form" noValidate>
                    <div className="bax-field">
                      <label htmlFor="login-email" className="bax-label">
                        {isRtl ? 'البريد الإلكتروني' : 'Email Address'}
                      </label>
                      <div className="bax-input-wrap">
                        <span className="bax-input-icon">
                          <Mail className="w-4 h-4" />
                        </span>
                        <input
                          id="login-email"
                          type="email"
                          autoComplete="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="researcher@university.edu"
                          className="bax-input"
                        />
                      </div>
                    </div>

                    <div className="bax-field">
                      <label htmlFor="login-password" className="bax-label">
                        {isRtl ? 'كلمة المرور' : 'Password'}
                      </label>
                      <div className="bax-input-wrap">
                        <span className="bax-input-icon">
                          <Lock className="w-4 h-4" />
                        </span>
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="bax-input"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="bax-eye-btn"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="bax-meta-row">
                      <button
                        type="button"
                        onClick={() => setRememberMe(!rememberMe)}
                        className="bax-remember-btn"
                      >
                        <span className={`bax-checkbox-dot ${rememberMe ? 'checked' : ''}`}>
                          {rememberMe && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span>{isRtl ? 'حفظ تسجيل الدخول' : 'Remember me'}</span>
                      </button>

                      <Link to="/forgot-password" className="bax-forgot-link">
                        {isRtl ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
                      </Link>
                    </div>

                    <button type="submit" disabled={isBusy} className="bax-submit-btn">
                      {isBusy ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <>
                          <span>{isRtl ? 'تسجيل الدخول' : 'Sign In'}</span>
                          <ArrowIcon className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>
                </motion.div>
              ) : (
                <motion.form
                  key="otp"
                  onSubmit={handleVerifyOtp}
                  className="bax-form"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="bax-field">
                    <label htmlFor="login-otp" className="bax-label">
                      {isRtl ? 'رمز التحقق (٦ أرقام)' : 'Verification Code (6 digits)'}
                    </label>
                    <input
                      id="login-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      placeholder="123456"
                      className="bax-input bax-input-otp"
                    />
                  </div>

                  <button type="submit" disabled={isBusy} className="bax-submit-btn">
                    {isBusy ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <span>{isRtl ? 'تأكيد والدخول' : 'Verify & Sign In'}</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      signIn?.reset();
                      setStep('credentials');
                      setOtpCode('');
                      setErrorMsg('');
                    }}
                    className="bax-back-btn"
                  >
                    {isRtl ? 'العودة لتغيير البريد' : 'Back to email'}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            <div id="clerk-captcha" className="bax-captcha-slot" />

            <div className="bax-auth-card-foot">
              <span>{isRtl ? 'ليس لديك حساب؟' : "Don't have an account?"}</span>
              <Link to="/register" className="bax-auth-foot-link">
                {isRtl ? 'أنشئ حساباً جديداً' : 'Create one'}
              </Link>
            </div>
          </motion.div>
        </main>

        <div className="bax-auth-bottom-bar">
          {websiteName} • baxthifududeye.online
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
