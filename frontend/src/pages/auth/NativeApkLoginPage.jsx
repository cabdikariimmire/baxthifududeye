import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  GraduationCap,
  KeyRound,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  User
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../features/auth/AuthContext';

const NativeApkLoginPage = () => {
  const navigate = useNavigate();
  const { loginWithNativeAuth } = useAuth();

  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/apk/send-otp', {
        fullName: fullName.trim(),
        phone: phone.trim()
      });
      if (res.data?.success) {
        setStep('otp');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Koodhka OTP lama diri karin, fadlan hubi lambarkaaga');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/apk/verify-otp', {
        fullName: fullName.trim(),
        phone: phone.trim(),
        otp: otp.trim()
      });
      if (res.data?.success && res.data.data?.token) {
        loginWithNativeAuth(res.data.data.token, res.data.data.user);
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Koodhka OTP waa khalad, fadlan isku day mar kale');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir="ltr"
      className="min-h-screen bg-gradient-to-b from-[#061513] via-[#0a231f] to-[#061513] text-[#f6f1e4] flex flex-col justify-center px-5 py-10 font-cairo"
    >
      <div className="w-full max-w-md mx-auto space-y-6">
        <div className="text-center space-y-3">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#0F5C4F] to-[#061513] border-2 border-[#d9b56c]/70 flex items-center justify-center shadow-xl">
            <GraduationCap className="w-8 h-8 text-[#ecd29a]" />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d9b56c]/15 border border-[#d9b56c]/40 text-[#ecd29a] text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Xaqiijinta WhatsApp-ka</span>
          </span>
          <h1 className="text-2xl font-extrabold text-white">
            {step === 'otp' ? 'Geli Koodhka Xaqiijinta (OTP)' : 'Ku Soo Dhawoow Baxthi Studio'}
          </h1>
          <p className="text-xs text-[#b9cbc4] leading-relaxed">
            {step === 'otp'
              ? `Waxaan koodh 6-lambar ah u dirnay WhatsApp-kaaga: ${phone}`
              : 'Geli magacaaga oo buuxa iyo lambarkaaga WhatsApp si aad toos ugu gasho App-ka.'}
          </p>
        </div>

        <div className="rounded-3xl border border-[#d9b56c]/40 bg-white/5 backdrop-blur-md p-5 shadow-2xl">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-bold">
              {error}
            </div>
          )}

          {step === 'form' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#ecd29a] mb-1.5">Magacaaga Oo Buuxa</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 left-3.5" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Tusaale: Axmed Maxamed Cali"
                    className="w-full py-3 pl-10 pr-3.5 rounded-xl bg-white/8 border border-white/15 focus:border-[#d9b56c] outline-none text-sm text-white placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#ecd29a] mb-1.5">Lambarka WhatsApp-ka</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 left-3.5" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+25261xxxxxxx"
                    className="w-full py-3 pl-10 pr-3.5 rounded-xl bg-white/8 border border-white/15 focus:border-[#d9b56c] outline-none text-sm text-white placeholder:text-slate-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#ecd29a] to-[#d9b56c] hover:brightness-105 text-[#061513] font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MessageCircle className="w-4 h-4" />}
                <span>Submit</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#ecd29a] mb-1.5">Koodhka OTP (6 Lambar)</label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 left-3.5" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full py-3 pl-10 pr-3.5 rounded-xl bg-white/8 border border-white/15 focus:border-[#d9b56c] outline-none text-center text-lg font-extrabold tracking-[0.35em] text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#ecd29a] to-[#d9b56c] hover:brightness-105 text-[#061513] font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>Xaqiiji &amp; Gudub</span>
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
                  Beddel Lambarka
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleSendOtp}
                  className="inline-flex items-center gap-1 text-[#ecd29a] hover:underline font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Dib u Dir Koodhka</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default NativeApkLoginPage;
