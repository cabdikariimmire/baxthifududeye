import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Loader2,
  MessageCircle,
  Phone,
  Power,
  QrCode,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Users,
  Wifi,
  WifiOff
} from 'lucide-react';
import api from '../../../services/api';
import { useAdminLang } from '../context/AdminLanguageContext';

const UsersOnboardPage = () => {
  const { isRtl, t } = useAdminLang();

  const [waState, setWaState] = useState({
    status: 'disconnected',
    qrDataUrl: null,
    connectedPhone: '',
    connectedName: '',
    lastError: ''
  });
  const [waLoading, setWaLoading] = useState(false);

  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ totalUsers: 0, onboardedCount: 0, pendingCount: 0 });
  const [listLoading, setListLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [broadcastMsg, setBroadcastMsg] = useState('');
  const [broadcastLoading, setBroadcastLoading] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState(null);
  const [broadcastError, setBroadcastError] = useState('');

  const fetchWaStatus = useCallback(async () => {
    try {
      const res = await api.get('/admin/whatsapp/status');
      if (res.data?.success && res.data.data) {
        setWaState(res.data.data);
      }
    } catch (_) {}
  }, []);

  const fetchOnboardedUsers = useCallback(async () => {
    setListLoading(true);
    try {
      const res = await api.get('/admin/onboarded-users');
      if (res.data?.success && res.data.data) {
        setUsers(res.data.data.users || []);
        setStats(res.data.data.stats || { totalUsers: 0, onboardedCount: 0, pendingCount: 0 });
      }
    } catch (_) {
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWaStatus();
    fetchOnboardedUsers();
  }, [fetchWaStatus, fetchOnboardedUsers]);

  // Poll QR / connection status every 3s while connecting or waiting for QR scan
  useEffect(() => {
    if (waState.status !== 'connecting' && waState.status !== 'qr') {
      return undefined;
    }
    const timer = setInterval(fetchWaStatus, 3000);
    return () => clearInterval(timer);
  }, [waState.status, fetchWaStatus]);

  const handleConnectWhatsApp = async () => {
    setWaLoading(true);
    try {
      const res = await api.post('/admin/whatsapp/connect');
      if (res.data?.success && res.data.data) {
        setWaState(res.data.data);
      }
    } catch (_) {
    } finally {
      setWaLoading(false);
    }
  };

  const handleDisconnectWhatsApp = async () => {
    setWaLoading(true);
    try {
      const res = await api.post('/admin/whatsapp/disconnect');
      if (res.data?.success && res.data.data) {
        setWaState(res.data.data);
      }
    } catch (_) {
    } finally {
      setWaLoading(false);
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    setBroadcastError('');
    setBroadcastResult(null);
    if (!broadcastMsg.trim() || broadcastMsg.trim().length < 3) {
      setBroadcastError(t('Please write a message first', 'يرجى كتابة نص الرسالة أولاً'));
      return;
    }
    setBroadcastLoading(true);
    try {
      const res = await api.post('/admin/whatsapp/broadcast', { message: broadcastMsg.trim() });
      if (res.data?.success) {
        setBroadcastResult(res.data.message);
        setBroadcastMsg('');
      }
    } catch (err) {
      setBroadcastError(err.response?.data?.message || t('Failed to send broadcast', 'تعذر إرسال الإشعار الجماعي'));
    } finally {
      setBroadcastLoading(false);
    }
  };

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.phone || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q)
    );
  });

  const formatDate = (d) => (d ? new Date(d).toLocaleDateString(isRtl ? 'ar-EG-u-nu-latn' : 'en-GB') : '—');

  return (
    <div className="space-y-6 pb-12 font-cairo" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header Banner */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#061513] via-[#0b2722] to-[#061513] border border-[#d9b56c]/35 p-5 sm:p-6 text-white shadow-xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#25D366]/15 border border-[#25D366]/40 text-emerald-300 text-xs font-bold">
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{t('WhatsApp OTP & Broadcast Center', 'مركز توثيق واتساب والإشعارات')}</span>
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-[#ECD29A]">
              {t('Users Onboard', 'المستخدمون الموثقون (Users Onboard)')}
            </h1>
            <p className="text-xs sm:text-sm text-[#b9cbc4] mt-1">
              {t(
                'Connect your WhatsApp via QR, view verified scholars, and broadcast updates instantly.',
                'اربط رقم الواتساب عبر QR، وتابع أرقام الباحثين الموثقين، وأرسل تنبيهات جماعية بضغطة زر.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              fetchWaStatus();
              fetchOnboardedUsers();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#ECD29A] to-[#D9B56C] text-[#061513] text-xs font-extrabold cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t('Refresh', 'تحديث')}</span>
          </button>
        </div>
      </motion.header>

      {/* Top Row: WhatsApp QR Connection + Broadcast */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: WhatsApp QR Connect */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#25D366]/15 text-[#16a34a] flex items-center justify-center">
                <QrCode className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {t('WhatsApp Connection (QR)', 'ربط واتساب المنصة عبر QR')}
                </h2>
                <p className="text-[11px] text-slate-400">
                  {t('Used for OTP codes & user broadcasts', 'يُستخدم لإرسال رموز OTP والإشعارات')}
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                waState.status === 'connected'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : waState.status === 'qr' || waState.status === 'connecting'
                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                  : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}
            >
              {waState.status === 'connected' ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>
                {waState.status === 'connected'
                  ? t('Connected', 'متصل')
                  : waState.status === 'qr'
                  ? t('Scan QR Code', 'امسح الرمز')
                  : waState.status === 'connecting'
                  ? t('Connecting…', 'جاري الاتصال…')
                  : t('Disconnected', 'غير متصل')}
              </span>
            </span>
          </div>

          <div className="py-5 flex flex-col items-center justify-center text-center">
            {waState.status === 'connected' ? (
              <div className="space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {waState.connectedName || 'WhatsApp Connected'}
                  </p>
                  <p className="text-xs font-bold text-emerald-600 mt-0.5" dir="ltr">
                    +{waState.connectedPhone}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={waLoading}
                  onClick={handleDisconnectWhatsApp}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold cursor-pointer"
                >
                  <Power className="w-4 h-4" />
                  <span>{t('Disconnect WhatsApp', 'فصل الحساب')}</span>
                </button>
              </div>
            ) : waState.status === 'qr' && waState.qrDataUrl ? (
              <div className="space-y-3">
                <div className="p-3 bg-white rounded-2xl border-2 border-[#0F5C4F] shadow-md inline-block">
                  <img src={waState.qrDataUrl} alt="WhatsApp QR Code" className="w-52 h-52 object-contain" />
                </div>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  {t(
                    'Open WhatsApp on your phone → Linked Devices → Link a Device → Scan this QR code.',
                    'افتح واتساب في جوالك ← الأجهزة المرتبطة ← ربط جهاز ← امسح رمز QR هذا.'
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center mx-auto">
                  <Smartphone className="w-7 h-7" />
                </div>
                {waState.lastError && <p className="text-xs text-rose-600 font-bold">{waState.lastError}</p>}
                <button
                  type="button"
                  disabled={waLoading}
                  onClick={handleConnectWhatsApp}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F5C4F] hover:bg-[#0c4a40] text-white text-xs sm:text-sm font-extrabold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {waLoading || waState.status === 'connecting' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <QrCode className="w-4 h-4" />
                  )}
                  <span>{t('Generate WhatsApp QR Code', 'توليد رمز QR للربط')}</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Card 2: Broadcast Message to All Onboarded Users */}
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 pb-3.5 border-b border-slate-100 dark:border-slate-800">
              <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center">
                <Send className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {t('Broadcast Announcement', 'إشعار جماعي للجميع عبر واتساب')}
                </h2>
                <p className="text-[11px] text-slate-400">
                  {t('Notify all verified users when issues are fixed', 'أبلغ جميع المستخدمين فوراً عند حل أي عطل أو تحديث')}
                </p>
              </div>
            </div>

            <form onSubmit={handleBroadcast} className="mt-4 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setBroadcastMsg(
                      'مرحباً بكم في منصة مساعد البحث الأكاديمي 🎓\nتم حل المشكلة التقنية بنجاح، والمنصة تعمل الآن بكامل كفاءتها. شكراً لصبركم!\n\nCiladdii jirtay waa la xalliyay, hadda si caadi ah ayaad u isticmaali kartaa baxthifududeye.online ✅'
                    )
                  }
                  className="px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold cursor-pointer"
                >
                  + {t('Issue Fixed Template', 'قالب: تم حل المشكلة')}
                </button>
              </div>

              <textarea
                rows={4}
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                placeholder={t(
                  'Write your WhatsApp announcement to all onboarded users…',
                  'اكتب نص الرسالة التي ستصل لجميع المستخدمين الموثقين عبر واتساب…'
                )}
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-[#0F5C4F] outline-none text-xs sm:text-sm text-slate-800 dark:text-white"
              />

              {broadcastError && (
                <p className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold">{broadcastError}</p>
              )}
              {broadcastResult && (
                <p className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">{broadcastResult}</p>
              )}

              <button
                type="submit"
                disabled={broadcastLoading || waState.status !== 'connected' || stats.onboardedCount === 0}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0F5C4F] to-[#147a69] hover:brightness-105 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {broadcastLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>
                  {t('Send to All Verified Users', 'إرسال للجميع')} ({stats.onboardedCount})
                </span>
              </button>
            </form>
          </div>
        </section>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            {t('Onboarded (Verified)', 'موثقون بالواتساب')}
          </span>
          <strong className="block mt-2 text-2xl font-black text-emerald-700 dark:text-emerald-400">
            {stats.onboardedCount}
          </strong>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-amber-600" />
            {t('Pending Verification', 'بانتظار التوثيق')}
          </span>
          <strong className="block mt-2 text-2xl font-black text-amber-600">{stats.pendingCount}</strong>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
          <span className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-slate-600" />
            {t('Total Users', 'إجمالي المستخدمين')}
          </span>
          <strong className="block mt-2 text-2xl font-black text-slate-900 dark:text-white">{stats.totalUsers}</strong>
        </div>
      </div>

      {/* Onboarded Users Table */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            {t('Verified Users & WhatsApp Numbers', 'قائمة المستخدمين وأرقام الواتساب')}
          </h2>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('Search name, phone, email…', 'ابحث بالاسم أو الرقم…')}
              className="w-full py-2 ps-9 pe-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs outline-none"
            />
          </div>
        </div>

        {listLoading ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#0F5C4F]" />
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-400">
            {t('No verified WhatsApp users yet.', 'لا يوجد مستخدمون موثقون بالواتساب حتى الآن.')}
          </p>
        ) : (
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="text-slate-500 border-b border-slate-100 dark:border-slate-800 text-start">
                  <th className="py-2.5 px-2 font-bold text-start">{t('Name', 'الاسم')}</th>
                  <th className="py-2.5 px-2 font-bold text-start">{t('WhatsApp Number', 'رقم الواتساب')}</th>
                  <th className="py-2.5 px-2 font-bold text-start">{t('Email', 'البريد الإلكتروني')}</th>
                  <th className="py-2.5 px-2 font-bold text-start">{t('Verified Date', 'تاريخ التوثيق')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-2 font-bold text-slate-900 dark:text-white">{u.name}</td>
                    <td className="py-3 px-2" dir="ltr">
                      <a
                        href={`https://wa.me/${u.phone}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs hover:bg-emerald-100"
                      >
                        <Phone className="w-3 h-3" />
                        <span>+{u.phone}</span>
                      </a>
                    </td>
                    <td className="py-3 px-2 text-slate-500" dir="ltr">
                      {u.email}
                    </td>
                    <td className="py-3 px-2 text-slate-400">{formatDate(u.onboardedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default UsersOnboardPage;
