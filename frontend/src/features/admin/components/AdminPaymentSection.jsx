import React, { useEffect, useState } from 'react';
import { Check, RefreshCw, Save, X } from 'lucide-react';
import api from '../../../services/api';
import { useAdminLang } from '../context/AdminLanguageContext';
import SettingsCard from './SettingsCard';

const WALLETS = [
  { id: 'EVC', name: 'EVC Plus' },
  { id: 'ZAAD', name: 'ZAAD' },
  { id: 'SAHAL', name: 'SAHAL' },
  { id: 'EDAHAB', name: 'eDahab' }
];

const inputClass = 'w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#0F5C4F]';

const STATUS = {
  PENDING: { ar: 'ينتظر المراجعة', en: 'Waiting', cls: 'bg-amber-100 text-amber-800' },
  COMPLETED: { ar: 'مؤكد', en: 'Approved', cls: 'bg-emerald-100 text-emerald-800' },
  REJECTED: { ar: 'مرفوض', en: 'Rejected', cls: 'bg-rose-100 text-rose-800' }
};

const AdminPaymentSection = ({ settings, onSave, showNotification }) => {
  const { isRtl, t } = useAdminLang();
  const [enabled, setEnabled] = useState(false);
  const [receiverName, setReceiverName] = useState('');
  const [allowFree, setAllowFree] = useState(true);
  const [smsSenders, setSmsSenders] = useState('');
  const [incomingWords, setIncomingWords] = useState('');
  const [wallets, setWallets] = useState({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState([]);
  const [revenue, setRevenue] = useState(0);
  const [reviewing, setReviewing] = useState(null);

  useEffect(() => {
    const p = settings?.pdfPayment || {};
    setEnabled(p.enabled === true);
    setReceiverName(p.receiverName || '');
    setAllowFree(p.allowFree !== false);
    setSmsSenders(p.smsSenders || '');
    setIncomingWords(p.incomingWords || '');
    setWallets(p.wallets || {});
  }, [settings]);

  const loadPayments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/payments?limit=50');
      setPayments(res.data.data.payments || []);
      setRevenue(res.data.data.stats?.totalRevenue || 0);
    } catch (err) {
      showNotification('error', err.friendlyMessage || t('Could not load requests', 'تعذر تحميل الطلبات'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const setWallet = (id, field, value) => setWallets((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  const hasNumber = WALLETS.some((w) => wallets[w.id]?.number?.trim());

  const save = async (e) => {
    e.preventDefault();
    if (enabled && !hasNumber) {
      showNotification('error', t('Add at least one wallet number first', 'أضف رقم محفظة واحداً على الأقل'));
      return;
    }
    setSaving(true);
    try {
      await onSave({ pdfPayment: { enabled, allowFree, receiverName, smsSenders, incomingWords, wallets } });
      showNotification('success', t('Payment settings saved', 'تم حفظ إعدادات الدفع'));
    } catch (err) {
      showNotification('error', err.friendlyMessage || t('Could not save', 'تعذر الحفظ'));
    } finally {
      setSaving(false);
    }
  };

  const review = async (payment, decision) => {
    const question = decision === 'approve'
      ? t(`Did $${payment.amount} with transaction ${payment.providerRef} arrive in your wallet?`, `هل وصل مبلغ $${payment.amount} برقم العملية ${payment.providerRef} إلى محفظتك؟`)
      : t('Reject this request?', 'رفض هذا الطلب؟');
    if (!window.confirm(question)) return;
    setReviewing(payment.id);
    try {
      await api.patch(`/admin/payments/${payment.id}`, { decision });
      await loadPayments();
    } catch (err) {
      showNotification('error', err.friendlyMessage || t('Could not update the request', 'تعذر تحديث الطلب'));
    } finally {
      setReviewing(null);
    }
  };

  const requests = payments.filter((p) => p.gateway === 'MANUAL_PDF');
  const waiting = requests.filter((p) => p.status === 'PENDING');
  const ordered = [...waiting, ...requests.filter((p) => p.status !== 'PENDING')];

  return (
    <div className="space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="grid grid-cols-3 gap-3">
        {[
          [t('Waiting', 'تنتظر المراجعة'), waiting.length],
          [t('Received', 'المبلغ المستلم'), `$${Number(revenue).toFixed(2)}`],
          [t('PDF downloads', 'تنزيل PDF'), settings?.pdfPayment?.enabled ? t('Paid', 'مدفوع') : t('Free', 'مجاني')]
        ].map(([label, value]) => (
          <div key={label} className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="block text-xs font-bold text-slate-400">{label}</span>
            <strong className="block mt-1 text-xl text-slate-900 dark:text-white">{value}</strong>
          </div>
        ))}
      </div>

      <SettingsCard
        title={t('Payment requests', 'طلبات الدفع')}
        description={t('Check the money arrived in your wallet before approving.', 'تأكد من وصول المبلغ إلى محفظتك قبل الموافقة.')}
        actions={
          <button type="button" onClick={loadPayments} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {t('Refresh', 'تحديث')}
          </button>
        }
      >
        {ordered.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">{loading ? t('Loading…', 'جاري التحميل…') : t('No requests yet', 'لا توجد طلبات بعد')}</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {ordered.map((p) => {
              const status = STATUS[p.status] || STATUS.PENDING;
              return (
                <li key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 text-sm text-slate-700 dark:text-slate-200">
                    <strong>${p.amount}</strong> · {p.paymentMethod} · <span dir="ltr">{p.customerPhone}</span>
                    {p.mode === 'AUTO_SMS' && <span className="ms-2 text-xs font-bold text-emerald-600">{t('automatic', 'تلقائي')}</span>}
                    <div className="text-xs text-slate-400 break-all">
                      {p.providerRef && <>{t('Transaction', 'رقم العملية')}: <span dir="ltr">{p.providerRef}</span> · </>}{new Date(p.createdAt).toLocaleString(isRtl ? 'ar' : 'en-GB')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${status.cls}`}>{isRtl ? status.ar : status.en}</span>
                    {p.status === 'PENDING' && (
                      <>
                        <button type="button" disabled={reviewing === p.id} onClick={() => review(p, 'approve')} className="flex items-center gap-1 px-3 py-2 rounded-xl bg-[#0F5C4F] text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                          <Check className="w-4 h-4" />{t('Approve', 'موافقة')}
                        </button>
                        <button type="button" disabled={reviewing === p.id} onClick={() => review(p, 'reject')} className="flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer disabled:opacity-50">
                          <X className="w-4 h-4" />{t('Reject', 'رفض')}
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </SettingsCard>

      <form onSubmit={save}>
        <SettingsCard
          title={t('Payment settings', 'إعدادات الدفع')}
          description={t('Students choose $0.5, $1, $2 or $3.', 'يختار الطالب 0.5$ أو 1$ أو 2$ أو 3$.')}
        >
          <div className="space-y-5">
            <label className="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
              <span>
                <strong className="block text-sm text-slate-900 dark:text-white">{t('Offer payment when downloading PDF', 'عرض الدفع عند تنزيل PDF')}</strong>
                <span className="text-xs text-slate-400">{t('Off means no payment window at all.', 'عند الإيقاف لا تظهر نافذة الدفع.')}</span>
              </span>
              <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="w-5 h-5 accent-[#0F5C4F]" />
            </label>

            <label className="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer">
              <span>
                <strong className="block text-sm text-slate-900 dark:text-white">{t('Also allow free download', 'السماح بالتنزيل المجاني أيضاً')}</strong>
                <span className="text-xs text-slate-400">{t('The student chooses: pay, or download free.', 'يختار الطالب: الدفع أو التنزيل مجاناً.')}</span>
              </span>
              <input type="checkbox" checked={allowFree} onChange={(e) => setAllowFree(e.target.checked)} className="w-5 h-5 accent-[#0F5C4F]" />
            </label>

            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
              {t('Name on the wallet', 'اسم صاحب المحفظة')}
              <input type="text" value={receiverName} onChange={(e) => setReceiverName(e.target.value)} className={`${inputClass} mt-1`} />
            </label>

            {WALLETS.map((w) => (
              <fieldset key={w.id} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <legend className="text-sm font-extrabold text-slate-900 dark:text-white">{w.name}</legend>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                  {t('Receiving number', 'رقم الاستلام')}
                  <input type="tel" dir="ltr" value={wallets[w.id]?.number || ''} onChange={(e) => setWallet(w.id, 'number', e.target.value)} className={`${inputClass} mt-1`} />
                </label>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                  {t('Dial code (optional)', 'رمز الاتصال (اختياري)')}
                  <input type="text" dir="ltr" placeholder="*000*{number}*{amount}#" value={wallets[w.id]?.ussd || ''} onChange={(e) => setWallet(w.id, 'ussd', e.target.value)} className={`${inputClass} mt-1 font-mono`} />
                </label>
              </fieldset>
            ))}

            <p className="text-xs text-slate-500">
              {t(
                'For the dial code, use the code your provider gives for sending money, with {number} and {amount} where they belong. Test it on your own phone first, including $0.5.',
                'في رمز الاتصال استخدم رمز تحويل المال الخاص بشركتك، وضع {number} و {amount} في مكانيهما. جرّبه على هاتفك أولاً، بما في ذلك مبلغ 0.5$.'
              )}
            </p>

            <fieldset className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <legend className="text-sm font-extrabold text-slate-900 dark:text-white">{t('Automatic confirmation by SMS', 'التأكيد التلقائي عبر الرسائل')}</legend>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                {t('Sender names of the money SMS (comma separated)', 'أسماء مرسل رسالة المال (مفصولة بفاصلة)')}
                <input type="text" dir="ltr" value={smsSenders} onChange={(e) => setSmsSenders(e.target.value)} className={`${inputClass} mt-1`} />
              </label>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                {t('Words that appear only when you RECEIVE money', 'كلمات تظهر فقط عند استلام المال')}
                <input type="text" value={incomingWords} onChange={(e) => setIncomingWords(e.target.value)} className={`${inputClass} mt-1`} />
              </label>
              <p className="text-xs text-slate-500">
                {t('Copy both from a real SMS on your phone. The server also needs SMS_WEBHOOK_SECRET, and a forwarder app must post to /api/payments/sms-webhook. While these are empty you approve by hand.', 'انسخهما من رسالة حقيقية في هاتفك. يحتاج الخادم أيضاً إلى SMS_WEBHOOK_SECRET وتطبيق يحول الرسائل إلى /api/payments/sms-webhook. إذا تركتها فارغة فالموافقة يدوية.')}
              </p>
            </fieldset>

            <button type="submit" disabled={saving} className="flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0F5C4F] text-white text-sm font-bold cursor-pointer disabled:opacity-50">
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {t('Save payment settings', 'حفظ إعدادات الدفع')}
            </button>
          </div>
        </SettingsCard>
      </form>
    </div>
  );
};

export default AdminPaymentSection;
