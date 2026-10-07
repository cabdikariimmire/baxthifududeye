import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useSignIn, useClerk } from '@clerk/react';
import { GraduationCap, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';
import api from '../../services/api';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoaded: isClerkLoaded, signIn, setActive } = useSignIn();
  const { openSignIn } = useClerk();
  const { isAuthenticated, refreshCurrentUser } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const fromLocation = location.state?.from?.pathname || '/dashboard';

  // If already authenticated, redirect immediately
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  // Handle email/password login
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorMessage('يرجى إدخال البريد الإلكتروني وكلمة المرور');
      return;
    }

    setLoading(true);

    try {
      // Try Clerk Sign-In
      if (isClerkLoaded && signIn) {
        try {
          const result = await signIn.create({
            identifier: cleanEmail,
            password
          });

          if (result.status === 'complete') {
            await setActive({ session: result.createdSessionId });
            if (refreshCurrentUser) {
              await refreshCurrentUser();
            }
            navigate(fromLocation, { replace: true });
            return;
          }
        } catch (clerkErr) {
          const clerkMsg = clerkErr.errors?.[0]?.longMessage || clerkErr.errors?.[0]?.message;
          console.warn('Clerk sign in attempt:', clerkMsg || clerkErr.message);

          if (clerkMsg && (clerkMsg.includes('password') || clerkMsg.includes('identifier') || clerkMsg.includes('credentials'))) {
            setErrorMessage('البريد الإلكتروني أو كلمة المرور غير صحيحة');
            return;
          }
        }
      }

      throw new Error('تعذر تسجيل الدخول');
    } catch (err) {
      console.error('Login error:', err);
      const msg =
        err.friendlyMessage ||
        err.response?.data?.message ||
        err.message ||
        'البريد الإلكتروني أو كلمة المرور غير صحيحة';
      setErrorMessage(msg);
    } finally {
      setLoading(false);
    }
  };

  // Handle Google OAuth
  const handleGoogleSignIn = async () => {
    setOauthLoading(true);
    setErrorMessage('');
    try {
      if (isClerkLoaded && signIn) {
        await signIn.authenticateWithRedirect({
          strategy: 'oauth_google',
          redirectUrl: '/sso-callback',
          redirectUrlComplete: '/dashboard'
        });
      } else if (openSignIn) {
        openSignIn();
      } else {
        setErrorMessage('جاري تجهيز المصادقة، يرجى المحاولة بعد لحظات');
      }
    } catch (err) {
      console.error('Google sign-in error:', err);
      setErrorMessage('تعذر تسجيل الدخول بواسطة Google، يرجى المحاولة مجدداً');
    } finally {
      setOauthLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-[#F8FAFC] flex flex-col items-center justify-center px-4 py-8 sm:py-14 font-cairo relative overflow-hidden" dir="rtl">
      {/* Subtle Background Mint/Teal Decorative Circles */}
      <div className="absolute top-12 -right-20 w-80 h-80 bg-teal-300/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-12 -left-20 w-80 h-80 bg-emerald-300/10 rounded-full blur-3xl pointer-events-none" />

      {/* Delicate Curved Lines Accent */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" xmlns="http://www.w3.org/2000/svg">
        <circle cx="10%" cy="15%" r="180" fill="none" stroke="#0F8F83" strokeWidth="1" strokeDasharray="4 8" />
        <circle cx="90%" cy="85%" r="220" fill="none" stroke="#0F8F83" strokeWidth="1" strokeDasharray="4 8" />
      </svg>

      {/* Centered Authentication Form Container */}
      <div className="w-full max-w-[450px] relative z-10 flex flex-col items-center">
        {/* Academic Header */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-13 h-13 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83] shadow-2xs mb-3">
            <GraduationCap className="w-7 h-7 text-[#0F8F83]" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F2747] tracking-tight">
            تسجيل الدخول
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] font-tajawal mt-1">
            مرحباً بك مجدداً في مساعد البحث الأكاديمي
          </p>
        </div>

        {/* Immediate Static Card Form — Renders Instantly With Zero Blocking Delay */}
        <div className="w-full bg-white rounded-[20px] border border-[#E5E7EB] shadow-xs p-6 sm:p-8 box-border">
          {/* Google OAuth Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={oauthLoading || loading}
            className="w-full border border-[#E5E7EB] hover:border-[#0F8F83] hover:bg-teal-50/40 py-2.5 px-4 rounded-xl transition-all text-[#0F2747] font-cairo font-bold text-sm flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
          >
            {oauthLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#0F8F83]" />
            ) : (
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.98 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                />
              </svg>
            )}
            <span>المتابعة باستخدام Google</span>
          </button>

          {/* Divider */}
          <div className="my-4 flex items-center">
            <div className="flex-1 h-px bg-[#E5E7EB]" />
            <span className="font-cairo text-xs text-[#64748B] px-3 font-medium">أو</span>
            <div className="flex-1 h-px bg-[#E5E7EB]" />
          </div>

          {/* Localized Error Alert */}
          {errorMessage && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-bold text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Email / Password Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            <div>
              <label className="font-cairo text-xs font-bold text-[#0F2747] mb-1.5 text-right block">
                البريد الإلكتروني
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="أدخل بريدك الإلكتروني"
                className="w-full py-2.5 px-3.5 rounded-xl border border-[#E5E7EB] focus:border-[#0F8F83] focus:ring-2 focus:ring-[#0F8F83]/20 text-[#0F2747] text-sm font-tajawal text-right transition-all outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="font-cairo text-xs font-bold text-[#0F2747] text-right block">
                  كلمة المرور
                </label>
                <Link
                  to="/forgot-password"
                  className="font-cairo text-xs font-medium text-[#0F8F83] hover:underline"
                >
                  نسيت كلمة المرور؟
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="أدخل كلمة المرور"
                  className="w-full py-2.5 px-3.5 pl-10 rounded-xl border border-[#E5E7EB] focus:border-[#0F8F83] focus:ring-2 focus:ring-[#0F8F83]/20 text-[#0F2747] text-sm font-tajawal text-right transition-all outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  tabIndex={-1}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 btn btn-primary bg-[#0F8F83] hover:bg-[#0d7b70] text-white font-bold py-3 px-4 rounded-xl transition-all shadow-none w-full text-sm font-cairo cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin text-white" />}
              <span>{loading ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}</span>
            </button>
          </form>

          {/* Card Footer: Register Link */}
          <div className="mt-4 pt-4 border-t border-[#E5E7EB] text-center font-cairo text-xs text-[#64748B]">
            <span>ليس لديك حساب؟</span>
            <Link
              to="/register"
              className="text-[#0F8F83] hover:text-[#0d7b70] font-bold font-cairo underline mr-1.5"
            >
              إنشاء حساب
            </Link>
          </div>
        </div>

        {/* Small Bottom Whitespace Note */}
        <p className="text-[11px] text-[#94A3B8] font-tajawal mt-6 text-center">
          مساعد البحث الأكاديمي • المنصة الذكية للبحوث الجامعية
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
