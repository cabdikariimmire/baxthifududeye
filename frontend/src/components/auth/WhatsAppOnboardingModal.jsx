import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
  X
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../features/auth/AuthContext';

// Users created on or after this timestamp get mandatory (non-dismissible) onboarding;
// older existing users get a recurring reminder pop-up until they verify.
const MANDATORY_CUTOFF_MS = new Date('2026-11-30T19:00:00Z').getTime();
const SNOOZE_REPEAT_MS = 22000;

const COPY = {
  ar: {
    badge: 'توثيق الحساب عبر واتساب',
    mandatoryTitle: 'أكمل بياناتك لتفعيل حسابك',
    reminderTitle: 'حدّث رقم الواتساب الخاص بك',
    mandatorySub: 'أدخل اسمك الكامل ورقم الواتساب ليصلك رمز التحقق (OTP) وتنبيهات المنصة المهمة.',
    reminderSub: 'أضف رقم الواتساب الخاص بك لتصلك إشعارات حل المشاكل والتحديثات الفورية.',
    nameLabel: 'الاسم الكامل',
    namePlaceholder: 'مثال: أحمد محمد علي',
    phoneLabel: 'رقم الواتساب (مع رمز الدولة)',
    phonePlaceholder: '+25261xxxxxxx',
    sendOtp: 'إرسال رمز التحقق عبر واتساب',
    otpTitle: 'أدخل رمز التحقق (OTP)',
    otpSub: 'أرسلنا رمزاً مكوناً من 6 أرقام إلى واتساب:',
    otpLabel: 'رمز التحقق',
    verifyBtn: 'تأكيد وإكمال التسجيل',
    resendBtn: 'إعادة إرسال الرمز',
    changePhone: 'تعديل الرقم',
    laterBtn: 'تذكيري لاحقاً',
    successMsg: 'تم توثيق رقم الواتساب بنجاح!'
  },
  en: {
    badge: 'WhatsApp Verification',
    mandatoryTitle: 'Complete Your Profile to Continue',
    reminderTitle: 'Verify Your WhatsApp Number',
    mandatorySub: 'Enter your full name and WhatsApp number to receive your OTP code and important platform updates.',
    reminderSub: 'Add your WhatsApp number so we can notify you immediately when issues are resolved or updates roll out.',
    nameLabel: 'Full Name',
    namePlaceholder: 'e.g. Ahmed Mohamed Ali',
    phoneLabel: 'WhatsApp Number (with country code)',
    phonePlaceholder: '+25261xxxxxxx',
    sendOtp: 'Send WhatsApp OTP',
    otpTitle: 'Enter Verification Code',
    otpSub: 'We sent a 6-digit OTP to your WhatsApp:',
    otpLabel: '6-Digit OTP',
    verifyBtn: 'Verify & Complete Onboarding',
    resendBtn: 'Resend Code',
    changePhone: 'Change Number',
    laterBtn: 'Remind Me Later',
    successMsg: 'WhatsApp verified successfully!'
  },
  so: {
    badge: 'Xaqiijinta WhatsApp-ka',
    mandatoryTitle: 'Dhammaystir Xogtaada si Aad u Sii Wadato',
    reminderTitle: 'Ku Xir Lambarkaaga WhatsApp-ka',
    mandatorySub: 'Geli magacaaga oo buuxa iyo lambarkaaga WhatsApp si laguugu soo diro koodhka OTP.',
    reminderSub: 'Ku dar lambarkaaga WhatsApp si marka cilad dhacdo ama la xalliyo isla markiiba laguugu soo sheego.',
    nameLabel: 'Magacaaga Oo Buuxa',
    namePlaceholder: 'Tusaale: Axmed Maxamed Cali',
    phoneLabel: 'Lambarka WhatsApp-ka',
    phonePlaceholder: '+25261xxxxxxx',
    sendOtp: 'Submit',
    otpTitle: 'Geli Koodhka Xaqiijinta (OTP)',
    otpSub: 'Waxaan koodh 6-lambar ah u dirnay WhatsApp-kaaga:',
    otpLabel: 'Koodhka OTP',
    verifyBtn: 'Xaqiiji & Gudub',
    resendBtn: 'Dib u Dir Koodhka',
    changePhone: 'Beddel Lambarka',
    laterBtn: 'Dib i xasuusi',
    successMsg: 'Lambarka WhatsApp-ka si guul leh ayaa loo xaqiijiyay!'
  }
};

const WhatsAppOnboardingModal = () => {
  const { i18n } = useTranslation();
  const location = useLocation();
  const { user, mongoUser, isAuthenticated, isAdmin, isSuperAdmin, refreshCurrentUser } = useAuth();

  const lang = i18n.language === 'en' ? 'en' : 'so';
  const copy = COPY[lang];
  const isRtl = false;

  const [step, setStep] = useState('form'); // 'form' | 'otp' | 'done'
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [snoozed, setSnoozed] = useState(false);
  const snoozeTimerRef = useRef(null);

  useEffect(() => {
    if (mongoUser?.name && !fullName) {
      setFullName(mongoUser.name);
    }
    if (mongoUser?.phone && !phone) {
      setPhone(mongoUser.phone.startsWith('+') ? mongoUser.phone : `+${mongoUser.phone}`);
    }
  }, [mongoUser]);

  useEffect(() => {
    return () => {
      if (snoozeTimerRef.current) clearTimeout(snoozeTimerRef.current);
    };
  }, []);

  const isAuthOrAdminRoute =
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/login') ||
    location.pathname.startsWith('/register') ||
    location.pathname.startsWith('/sso-callback');

  if (!isAuthenticated || !mongoUser || mongoUser.whatsappVerified || isAdmin || isSuperAdmin || isAuthOrAdminRoute) {
    return null;
  }

  const createdMs = mongoUser.createdAt ? new Date(mongoUser.createdAt).getTime() : Date.now();
  const isMandatory = createdMs >= MANDATORY_CUTOFF_MS;

  if (!isMandatory && snoozed) {
    return null;
  }

  const handleSnooze = () => {
    if (isMandatory) return;
    setSnoozed(true);
    if (snoozeTimerRef.current) clearTimeout(snoozeTimerRef.current);
    snoozeTimerRef.current = setTimeout(() => {
      setSnoozed(false);
    }, SNOOZE_REPEAT_MS);
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/onboarding/send-otp', {
        fullName: fullName.trim(),
        phone: phone.trim()
      });
      if (res.data?.success) {
        setStep('otp');
      }
    } catch (err) {
      const code = err.response?.data?.code;
      if (code === 'WHATSAPP_NOT_READY') {
        setError(
          lang === 'en'
            ? 'WhatsApp OTP service is currently reconnecting. Please try again in a moment or contact support.'
            : 'Adeegga WhatsApp OTP hadda wuu soo xirmayaa ama ma diyaarsana. Fadlan wax yar kadib isku day ama la xiriir maamulka.'
        );
      } else {
        setError(err.response?.data?.message || 'Koodhka OTP lama diri karin, fadlan hubi lambarkaaga');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/onboarding/verify-otp', {
        fullName: fullName.trim(),
        phone: phone.trim(),
        otp: otp.trim()
      });
      if (res.data?.success) {
        setStep('done');
        await refreshCurrentUser();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Koodhka OTP waa khalad, fadlan isku day mar kale');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 font-cairo animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#d9b56c]/50 bg-[#061513] text-[#f6f1e4] shadow-[0_30px_80px_rgba(0,0,0,0.65)] p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-44 rounded-full bg-emerald-500/20 blur-3xl"
        />

        {!isMandatory && step !== 'done' && (
          <button
            type="button"
            onClick={handleSnooze}
            aria-label={copy.laterBtn}
            className="absolute top-4 end-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="relative flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-[#25D366]/15 border border-[#25D366]/45 text-[#4ade80] flex items-center justify-center shrink-0">
            <MessageCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#d9b56c]/15 border border-[#d9b56c]/35 text-[#ecd29a] text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{copy.badge}</span>
            </span>
            <h2 className="mt-1 text-lg font-extrabold text-white leading-snug">
              {step === 'otp' ? copy.otpTitle : isMandatory ? copy.mandatoryTitle : copy.reminderTitle}
            </h2>
          </div>
        </div>

        <p className="relative text-xs sm:text-sm text-[#b9cbc4] leading-relaxed mb-5">
          {step === 'otp' ? `${copy.otpSub} ${phone}` : isMandatory ? copy.mandatorySub : copy.reminderSub}
        </p>

        {error && (
          <div className="relative mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-bold">
            {error}
          </div>
        )}

        {step === 'done' ? (
          <div className="relative py-6 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <p className="text-base font-extrabold text-white">{copy.successMsg}</p>
          </div>
        ) : step === 'form' ? (
          <form onSubmit={handleSendOtp} className="relative space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#ecd29a] mb-1.5">{copy.nameLabel}</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={copy.namePlaceholder}
                  className="w-full py-2.5 ps-10 pe-3.5 rounded-xl bg-white/8 border border-white/15 focus:border-[#d9b56c] outline-none text-sm text-white placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#ecd29a] mb-1.5">{copy.phoneLabel}</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={copy.phonePlaceholder}
                  className="w-full py-2.5 ps-10 pe-3.5 rounded-xl bg-white/8 border border-white/15 focus:border-[#d9b56c] outline-none text-sm text-white placeholder:text-slate-400 text-left"
                />
              </div>
            </div>

            <div className={`pt-1 ${!isMandatory ? 'grid grid-cols-2 gap-2.5' : ''}`}>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#ecd29a] to-[#d9b56c] hover:brightness-105 text-[#061513] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageCircle className="w-4 h-4" />}
                <span>{copy.sendOtp}</span>
              </button>

              {!isMandatory && (
                <button
                  type="button"
                  onClick={handleSnooze}
                  className="w-full py-3 px-4 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-[#dbe7e2] font-bold text-xs sm:text-sm cursor-pointer"
                >
                  {copy.laterBtn}
                </button>
              )}
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="relative space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#ecd29a] mb-1.5">{copy.otpLabel}</label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  dir="ltr"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full py-3 ps-10 pe-3.5 rounded-xl bg-white/8 border border-white/15 focus:border-[#d9b56c] outline-none text-center text-lg font-extrabold tracking-[0.35em] text-white placeholder:text-slate-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#ecd29a] to-[#d9b56c] hover:brightness-105 text-[#061513] font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              <span>{copy.verifyBtn}</span>
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('form');
                  setOtp('');
                  setError('');
                }}
                className="text-slate-300 hover:text-white underline cursor-pointer"
              >
                {copy.changePhone}
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={handleSendOtp}
                className="inline-flex items-center gap-1 text-[#ecd29a] hover:underline font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{copy.resendBtn}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default WhatsAppOnboardingModal;
