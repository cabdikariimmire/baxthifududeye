import React from 'react';
import { AuthenticateWithRedirectCallback } from '@clerk/react';
import { GraduationCap, Loader2, ShieldCheck } from 'lucide-react';
import '../../styles/auth.css';

const SSOCallbackPage = () => {
  return (
    <div className="bax-auth" dir="rtl">
      <div className="bax-auth-canvas">
        <img
          src="/images/campus-hero-panorama.jpg"
          alt="الحرم الجامعي"
          className="bax-auth-bg-img"
        />
        <div className="bax-auth-overlay" aria-hidden="true" />

        <main className="bax-auth-stage">
          <div className="bax-sso-card">
            <div className="bax-sso-emblem">
              <GraduationCap className="w-7 h-7" />
            </div>

            <h1 className="bax-sso-title">جاري إتمام تسجيل الدخول عبر Google...</h1>
            <p className="bax-sso-subtitle">
              يتم الآن التحقق من جلستك وربط حسابك بمنصة مساعد البحث الأكاديمي.
            </p>

            <div className="bax-sso-spinner-row">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>يرجى الانتظار لحظات</span>
            </div>

            <div className="bax-sso-badge">
              <ShieldCheck className="w-4 h-4" />
              <span>اتصال موثق وآمن</span>
            </div>
          </div>

          <AuthenticateWithRedirectCallback
            signInUrl="/login"
            signUpUrl="/register"
            signInFallbackRedirectUrl="/dashboard"
            signUpFallbackRedirectUrl="/dashboard"
          />
        </main>
      </div>
    </div>
  );
};

export default SSOCallbackPage;
