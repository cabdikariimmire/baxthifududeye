import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CreditCard,
  Save,
  RefreshCw,
  Heart,
  DollarSign,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowUpRight,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import api from '../../../services/api';
import { useAdminLang } from '../context/AdminLanguageContext';
import { useAdminTheme } from '../context/AdminThemeContext';

const AdminPaymentSection = ({ settings, onSave, showNotification }) => {
  const { isRtl, t } = useAdminLang();
  const { isDark } = useAdminTheme();

  const [enabled, setEnabled] = useState(true);
  const [amount, setAmount] = useState(2.0);
  const [currency, setCurrency] = useState('USD');
  const [allowCustomAmount, setAllowCustomAmount] = useState(true);
  const [title, setTitle] = useState('ادعم استمرار وتطوير المنصة');
  const [description, setDescription] = useState(
    'مساهمتك الرمزية تساعدنا في تغطية تكاليف الخوادم وتطوير أدوات البحث الأكاديمي لخدمة طلاب العلم.'
  );

  const [saving, setSaving] = useState(false);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [paymentsData, setPaymentsData] = useState({
    payments: [],
    stats: { totalRevenue: 0, totalSupporters: 0 }
  });

  // Populate form from settings
  useEffect(() => {
    if (settings?.supportSettings) {
      const s = settings.supportSettings;
      setEnabled(s.enabled !== false);
      setAmount(s.amount !== undefined ? Number(s.amount) : 2.0);
      setCurrency(s.currency || 'USD');
      setAllowCustomAmount(s.allowCustomAmount !== false);
      if (s.title) setTitle(s.title);
      if (s.description) setDescription(s.description);
    }
  }, [settings]);

  // Fetch recent payments and stats
  const fetchPayments = async () => {
    setLoadingPayments(true);
    try {
      const res = await api.get('/admin/payments');
      if (res.data?.success) {
        setPaymentsData(res.data.data);
      }
    } catch (err) {
      console.warn('Could not load payment records:', err.message);
    } finally {
      setLoadingPayments(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  const handleSave = async (e) => {
    e?.preventDefault();
    setSaving(true);
    try {
      const payload = {
        supportSettings: {
          enabled,
          amount: parseFloat(amount) || 2.0,
          currency,
          allowCustomAmount,
          title: title.trim(),
          description: description.trim()
        }
      };

      await onSave(payload);
      if (showNotification) {
        showNotification(
          'success',
          t(
            'Payment and support settings saved successfully!',
            'تم حفظ إعدادات الدفع والدعم بنجاح'
          )
        );
      }
    } catch (err) {
      if (showNotification) {
        showNotification(
          'error',
          err.friendlyMessage ||
            t('Failed to save payment settings', 'فشل حفظ إعدادات الدفع')
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const PRESETS = [1, 2, 3, 5, 10];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6 sm:space-y-8 min-w-0"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* =========================================================
          1. STATS OVERVIEW CARDS (3 Premium Cards with Motion)
         ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        {/* Card 1: Total Revenue */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs hover:shadow-md transition-all flex items-center justify-between min-w-0 group"
        >
          <div className="space-y-1">
            <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider block">
              {t('Total Support Revenue', 'إجمالي مبالغ الدعم')}
            </span>
            <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400 font-mono tracking-tight">
              ${(paymentsData.stats?.totalRevenue || 0).toFixed(2)}
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium pt-1">
              {t('Via Somali SoomarPay gateways', 'عبر بوابات Soomar Pay الصومالية')}
            </p>
          </div>
          <div className="w-13 h-13 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/40 flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
            <DollarSign className="w-6 h-6" />
          </div>
        </motion.div>

        {/* Card 2: Total Supporters */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs hover:shadow-md transition-all flex items-center justify-between min-w-0 group"
        >
          <div className="space-y-1">
            <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider block">
              {t('Total Contributors', 'عدد الداعمين الكلي')}
            </span>
            <div className="text-3xl font-black text-[#0F8F83] dark:text-teal-300 font-mono tracking-tight">
              {paymentsData.stats?.totalSupporters || 0}
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium pt-1">
              {t('Scholars & students contributed', 'طالب وباحث ساهموا في الدعم')}
            </p>
          </div>
          <div className="w-13 h-13 rounded-2xl bg-teal-50 dark:bg-teal-950/50 text-[#0F8F83] dark:text-teal-400 border border-teal-100 dark:border-teal-800/40 flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
            <Heart className="w-6 h-6 fill-[#0F8F83] dark:fill-teal-400" />
          </div>
        </motion.div>

        {/* Card 3: Gateway Status */}
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs hover:shadow-md transition-all flex items-center justify-between min-w-0 group"
        >
          <div className="space-y-1.5">
            <span className="text-xs font-extrabold text-slate-400 uppercase tracking-wider block">
              {t('Payment Gateway', 'بوابة الدفع (SoomarPay)')}
            </span>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 text-[#0F8F83] dark:text-teal-300 text-xs font-black border border-teal-200/70 dark:border-teal-800/60">
              <ShieldCheck className="w-4 h-4 text-[#0F8F83]" />
              <span>{t('Sandbox Live Mode', 'وضع الاختبار التجريبي')}</span>
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono pt-0.5">
              API Key: sk_test_***0d3c
            </p>
          </div>
          <div className="w-13 h-13 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-800/40 flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
            <Smartphone className="w-6 h-6" />
          </div>
        </motion.div>
      </div>

      {/* =========================================================
          2. CONFIGURATION SETTINGS CARD (High-End SaaS Layout)
         ========================================================= */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6 sm:space-y-8"
      >
        {/* Header with Title & Save Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-100 dark:border-slate-800 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/50 text-[#0F8F83] dark:text-teal-400 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                {t(
                  'SoomarPay Finance & Voluntary Support',
                  'إعدادات الدعم والمبالغ المالية (SoomarPay)'
                )}
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 dark:text-slate-500 mt-0.5">
                {t(
                  'Control voluntary support popup on Step 10 PDF export and default fee structure',
                  'التحكم في ظهور نافذة الدعم في خطوة تصدير الـ PDF والمبلغ المحدد للمستخدم'
                )}
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-[#0F8F83] hover:bg-[#0c786e] text-white shadow-md shadow-teal-900/20 transition-all cursor-pointer disabled:opacity-50 shrink-0 transform hover:-translate-y-0.5"
          >
            {saving ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>
              {saving
                ? t('Saving...', 'جارٍ الحفظ...')
                : t('Save Configuration', 'حفظ الإعدادات')}
            </span>
          </button>
        </div>

        {/* Feature Toggle Pill Card */}
        <div className="p-4 sm:p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
              {t(
                'Enable Voluntary Support Dialog (Step 10 Export)',
                'تفعيل خيار الدعم في شاشة التحميل (Step 10)'
              )}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t(
                'When enabled, users see two buttons: 100% Free Export and Support Platform with Somali Wallets (EVC Plus, ZAAD, Sahal, eDahab).',
                'عند التفعيل يظهر خياران للمستخدم: زر التحميل المجاني 100% وزر دعم المنصة والمطور عبر المحافظ الصومالية.'
              )}
            </p>
          </div>

          {/* Smooth Direction-Aware Animated Toggle Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => setEnabled(!enabled)}
            className={`w-14 h-8 rounded-full p-1 transition-colors duration-200 cursor-pointer focus:outline-none shrink-0 self-start sm:self-auto ${
              enabled ? 'bg-[#0F8F83]' : 'bg-slate-200 dark:bg-slate-700'
            }`}
          >
            <motion.div
              layout
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className={`w-6 h-6 rounded-full bg-white shadow-md ${
                enabled
                  ? isRtl
                    ? '-translate-x-6'
                    : 'translate-x-6'
                  : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Amount Configuration Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          {/* Default Amount Field */}
          <div className="space-y-2">
            <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
              {t(
                'Default Suggested Support Amount ($ USD)',
                'مبلغ الدعم الافتراضي المقترح ($ USD بالدولار الأمريكي)'
              )}
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute top-1/2 -translate-y-1/2 left-3.5 rtl:right-3.5 rtl:left-auto font-black text-slate-400 text-sm">
                  $
                </span>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full h-11 pl-8 pr-4 rtl:pr-8 rtl:pl-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-black text-slate-900 dark:text-white focus:outline-none focus:border-[#0F8F83]"
                />
              </div>
              <span className="px-3.5 h-11 flex items-center bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-extrabold text-xs border border-slate-200 dark:border-slate-700">
                USD ($)
              </span>
            </div>

            {/* Quick Preset Buttons */}
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              <span className="text-xs text-slate-400 font-semibold">
                {t('Quick Presets:', 'خيارات سريعة:')}
              </span>
              {PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset)}
                  className={`px-3 py-1 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                    Number(amount) === preset
                      ? 'bg-teal-50 dark:bg-teal-950/60 text-[#0F8F83] dark:text-teal-300 border-teal-300 dark:border-teal-700 shadow-2xs'
                      : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                  }`}
                >
                  ${preset}
                </button>
              ))}
            </div>
          </div>

          {/* Allow Custom Amount Checkbox Card */}
          <div className="space-y-2">
            <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 block">
              {t('Allow Custom Amount Input', 'السماح للمستخدم بتغيير المبلغ')}
            </label>
            <div
              onClick={() => setAllowCustomAmount(!allowCustomAmount)}
              className="p-3.5 h-11 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between cursor-pointer hover:bg-slate-100/60 transition-colors"
            >
              <span className="text-xs text-slate-700 dark:text-slate-300 font-bold truncate pr-2">
                {allowCustomAmount
                  ? t(
                      'Enabled: Scholar can enter any custom dollar amount',
                      'مسموح (يمكن للمستخدم كتابة أي مبلغ يريده)'
                    )
                  : t(
                      'Locked: Fixed to default amount only',
                      'محدد بالمبلغ أعلاه فقط'
                    )}
              </span>
              <input
                type="checkbox"
                checked={allowCustomAmount}
                onChange={(e) => setAllowCustomAmount(e.target.checked)}
                className="w-5 h-5 text-[#0F8F83] rounded accent-[#0F8F83] cursor-pointer"
              />
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {t(
                'Scholars can optionally choose higher contributions to support hosting costs.',
                'يتيح للطلاب المساهمة بمبالغ إضافية لدعم تكاليف الخوادم والذكاء الاصطناعي.'
              )}
            </p>
          </div>
        </div>

        {/* Modal Titles & Descriptions */}
        <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div>
            <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 mb-1.5 block">
              {t('Support Dialog Headline', 'عنوان نافذة الدعم التي تظهر للطالب')}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-11 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#0F8F83]"
            />
          </div>

          <div>
            <label className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 mb-1.5 block">
              {t(
                'Support Description & Motivation Message',
                'رسالة وشرح الدعم'
              )}
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#0F8F83] leading-relaxed"
            />
          </div>
        </div>
      </form>

      {/* =========================================================
          3. RECENT SOOMARPAY TRANSACTIONS (Data Table)
         ========================================================= */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
              {t('Recent Transactions', 'سجل عمليات الدعم الأخيرة')}
            </h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              {t(
                'Successful contributions processed via SoomarPay',
                'العمليات الناجحة التي تمت معالجتها عبر Soomar Pay'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={fetchPayments}
            disabled={loadingPayments}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                loadingPayments ? 'animate-spin text-teal-500' : ''
              }`}
            />
            <span>{t('Refresh Log', 'تحديث السجل')}</span>
          </button>
        </div>

        {loadingPayments ? (
          <div className="py-12 text-center text-xs text-slate-400">
            {t('Loading transactions...', 'جارٍ تحميل سجل المعاملات...')}
          </div>
        ) : paymentsData.payments?.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-400">
            {t(
              'No recorded transactions found at this time.',
              'لا توجد عمليات دعم مسجلة حتى الآن.'
            )}
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left rtl:text-right border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">{t('Reference ID', 'رقم المرجع')}</th>
                  <th className="py-3 px-4">{t('Wallet', 'المحفظة')}</th>
                  <th className="py-3 px-4">{t('Phone Number', 'رقم الهاتف')}</th>
                  <th className="py-3 px-4">{t('Amount', 'المبلغ')}</th>
                  <th className="py-3 px-4">{t('Status', 'الحالة')}</th>
                  <th className="py-3 px-4">{t('Date & Time', 'التاريخ والوقت')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                {paymentsData.payments.map((p) => (
                  <tr
                    key={p.id || p._id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-white">
                      {p.reference || 'PAY-REF'}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#0F8F83] dark:text-teal-400">
                      {p.paymentMethod || 'EVC Plus'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-400" dir="ltr">
                      {p.customerPhone || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-black text-emerald-600 dark:text-emerald-400">
                      ${Number(p.amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 uppercase">
                        {p.status || 'completed'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-400 font-mono">
                      {p.createdAt
                        ? new Date(p.createdAt).toLocaleString(isRtl ? 'ar-EG' : 'en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default AdminPaymentSection;
