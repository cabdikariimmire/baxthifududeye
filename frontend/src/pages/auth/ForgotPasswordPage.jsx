import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSignIn } from '@clerk/react';
import { useTranslation } from 'react-i18next';
import {
  KeyRound,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  GraduationCap
} from 'lucide-react';
import { formatClerkError } from '../../utils/clerkErrorTranslator';
import '../../styles/auth.css';

const ForgotPasswordPage = () => {
  const { i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const navigate = useNavigate();
  const { signIn, fetchStatus } = useSignIn();

  const [step, setStep] = useState('email'); // 'email' | 'reset' | 'done'
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSendResetCode = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage(isRtl ? 'يرجى إدخال البريد الإلكتروني المسجل.' : 'Please enter your registered email.');
      return;
    }

    if (!signIn) {
      setErrorMessage(isRtl ? 'جاري تحميل خدمة المصادقة، حاول بعد لحظة.' : 'Auth service loading, try again in a moment.');
      return;
    }

    setLoading(true);
    try {
      await signIn.reset();
      const { error: createErr } = await signIn.create({ identifier: cleanEmail });
      if (createErr) {
        setErrorMessage(formatClerkError(createErr, isRtl));
        return;
      }

      const { error: sendErr } = await signIn.resetPasswordEmailCode.sendCode();
      if (sendErr) {
        setErrorMessage(formatClerkError(sendErr, isRtl));
        return;
      }

      setCode('');
      setStep('reset');
    } catch (err) {
      setErrorMessage(formatClerkError(err, isRtl));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!code.trim() || !newPassword) {
      setErrorMessage(isRtl ? 'يرجى إدخال رمز التحقق وكلمة المرور الجديدة.' : 'Please enter the verification code and new password.');
      return;
    }

    setLoading(true);
    try {
      const { error: verifyErr } = await signIn.resetPasswordEmailCode.verifyCode({
        code: code.trim()
      });
      if (verifyErr) {
        setErrorMessage(formatClerkError(verifyErr, isRtl));
        return;
      }

      const { error: passErr } = await signIn.resetPasswordEmailCode.submitPassword({
        password: newPassword,
        signOutOfOtherSessions: true
      });
      if (passErr) {
        setErrorMessage(formatClerkError(passErr, isRtl));
        return;
      }

      if (signIn.status === 'complete') {
        await signIn.finalize({
          navigate: ({ decorateUrl }) => {
            const url = decorateUrl ? decorateUrl('/dashboard') : '/dashboard';
            if (url.startsWith('http')) {
              window.location.href = url;
            } else {
              navigate(url, { replace: true });
            }
          }
        });
        return;
      }

      setStep('done');
    } catch (err) {
      setErrorMessage(formatClerkError(err, isRtl));
    } finally {
      setLoading(false);
    }
  };

  const isBusy = loading || fetchStatus === 'fetching';
  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  return (
    <div className="bax-auth" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bax-auth-canvas">
        <img
          src="/images/campus-hero-panorama.jpg"
          alt="الحرم الجامعي"
          className="bax-auth-bg-img"
        />
        <div className="bax-auth-overlay" aria-hidden="true" />

        <header className="bax-auth-nav">
          <div className="bax-auth-nav-inner">
            <Link to="/" className="bax-auth-brand">
              <div className="bax-auth-logo-badge">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="bax-auth-brand-text">
                <span className="bax-auth-brand-title">مساعد البحث الأكاديمي</span>
              </div>
            </Link>
            <div className="bax-auth-nav-actions">
              <Link to="/login" className="bax-auth-pill-link">
                <span>{isRtl ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}</span>
              </Link>
            </div>
          </div>
        </header>

        <main className="bax-auth-stage">
          <div className="bax-auth-card">
            <div className="bax-auth-card-head">
              <div className="bax-auth-card-emblem">
                <KeyRound className="w-6 h-6" />
              </div>
              <h1 className="bax-auth-title">
                {isRtl ? 'استعادة كلمة المرور' : 'Reset Password'}
              </h1>
              <p className="bax-auth-subtitle">
                {step === 'reset'
                  ? (isRtl ? `أدخل الرمز المرسل إلى ${email} وكلمة المرور الجديدة` : `Enter the code sent to ${email} and your new password`)
                  : (isRtl ? 'أدخل بريدك الإلكتروني لإرسال رمز استعادة كلمة المرور' : 'Enter your email to receive a password reset code')}
              </p>
            </div>

            {errorMessage && (
              <div className="bax-error-box" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {step === 'done' ? (
              <div className="text-center space-y-4 py-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold">
                  {isRtl ? 'تم تغيير كلمة المرور بنجاح!' : 'Password updated successfully!'}
                </p>
                <Link to="/login" className="bax-submit-btn">
                  <span>{isRtl ? 'تسجيل الدخول الآن' : 'Sign In Now'}</span>
                </Link>
              </div>
            ) : step === 'email' ? (
              <form onSubmit={handleSendResetCode} className="bax-form" noValidate>
                <div className="bax-field">
                  <label htmlFor="reset-email" className="bax-label">
                    {isRtl ? 'البريد الإلكتروني المسجل' : 'Registered Email'}
                  </label>
                  <div className="bax-input-wrap">
                    <span className="bax-input-icon">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      id="reset-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="researcher@university.edu"
                      className="bax-input"
                    />
                  </div>
                </div>

                <button type="submit" disabled={isBusy} className="bax-submit-btn">
                  {isBusy ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>{isRtl ? 'إرسال رمز الاستعادة' : 'Send Reset Code'}</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="bax-form" noValidate>
                <div className="bax-field">
                  <label htmlFor="reset-code" className="bax-label">
                    {isRtl ? 'رمز التحقق (٦ أرقام)' : 'Verification Code (6 digits)'}
                  </label>
                  <input
                    id="reset-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="bax-input bax-input-otp"
                  />
                </div>

                <div className="bax-field">
                  <label htmlFor="reset-new-password" className="bax-label">
                    {isRtl ? 'كلمة المرور الجديدة' : 'New Password'}
                  </label>
                  <div className="bax-input-wrap">
                    <span className="bax-input-icon">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      id="reset-new-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={isRtl ? '١٥ حرفاً على الأقل' : 'At least 15 characters'}
                      className="bax-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="bax-eye-btn"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button type="submit" disabled={isBusy} className="bax-submit-btn">
                  {isBusy ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <span>{isRtl ? 'تعيين كلمة المرور والدخول' : 'Reset Password & Sign In'}</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSendResetCode}
                  disabled={isBusy}
                  className="bax-back-btn flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'إعادة إرسال الرمز' : 'Resend code'}</span>
                </button>
              </form>
            )}

            <div className="bax-auth-card-foot">
              <Link to="/login" className="bax-auth-foot-link inline-flex items-center gap-1.5">
                <BackArrow className="w-3.5 h-3.5" />
                <span>{isRtl ? 'العودة لتسجيل الدخول' : 'Back to Sign In'}</span>
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
