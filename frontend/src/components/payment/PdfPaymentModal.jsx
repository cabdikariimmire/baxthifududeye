import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Copy, Download, Loader2, Smartphone, X } from 'lucide-react';
import api from '../../services/api';
import '../../styles/pdf-payment.css';

const WALLET_NAMES = { EVC: 'EVC Plus', ZAAD: 'ZAAD', SAHAL: 'SAHAL', EDAHAB: 'eDahab' };
const PHONE_KEY = 'pdf_payer_phone';
const POLL_MS = 3000;
const SLOW_AFTER_MS = 60000;

/** Builds a tel: link that opens the phone dialer with the USSD code filled in. */
const dialLink = (wallet, amount) =>
  wallet.ussd
    ? `tel:${wallet.ussd.replace('{number}', wallet.number).replace('{amount}', String(amount)).replace(/#/g, '%23')}`
    : '';

const savedPhone = () => {
  try { return localStorage.getItem(PHONE_KEY) || ''; } catch (_) { return ''; }
};

/** Tells a student who has switched to another app or tab that the payment arrived. */
const notifyPaid = () => {
  navigator.vibrate?.(200);
  if (window.Notification?.permission === 'granted' && document.hidden) {
    try { new Notification('تم استلام دفعتك', { body: 'ملف PDF جاهز للتنزيل', icon: '/pwa-192x192.png' }); } catch (_) { /* not supported */ }
  }
};

const PdfPaymentModal = ({ researchId, access, onClose, onDownload }) => {
  const { config } = access;
  const methods = Object.keys(WALLET_NAMES).filter((k) => config.wallets[k]?.number);
  const [status, setStatus] = useState(access.status);
  const [amount, setAmount] = useState(config.tiers[1] ?? config.tiers[0]);
  const [method, setMethod] = useState(methods[0]);
  const [phone, setPhone] = useState(savedPhone);
  const [transactionId, setTransactionId] = useState('');
  const [sending, setSending] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const downloadRef = useRef(onDownload);
  downloadRef.current = onDownload;
  const wallet = config.wallets[method];
  const link = dialLink(wallet, amount);

  useEffect(() => {
    const onKeyDown = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Waiting: ask the server every few seconds, and at once when the student returns to the page.
  useEffect(() => {
    if (status !== 'PENDING') return undefined;
    let stopped = false;
    const check = async () => {
      try {
        const next = (await api.get(`/payments/pdf/${researchId}`)).data.data;
        if (stopped) return;
        if (next.status === 'COMPLETED') {
          notifyPaid();
          setStatus('COMPLETED');
        } else if (next.status === 'REJECTED') {
          setStatus('REJECTED');
        }
      } catch (_) { /* try again on the next tick */ }
    };
    const timer = setInterval(check, POLL_MS);
    const slowTimer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      stopped = true;
      clearInterval(timer);
      clearTimeout(slowTimer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [status, researchId]);

  // Paid: show the confirmation briefly, then download without another click.
  useEffect(() => {
    if (status !== 'COMPLETED') return undefined;
    const timer = setTimeout(() => downloadRef.current(), 1800);
    return () => clearTimeout(timer);
  }, [status]);

  const copyNumber = async () => {
    try {
      await navigator.clipboard.writeText(wallet.number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) { /* the number stays visible for manual copying */ }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSending(true);
    window.Notification?.requestPermission?.().catch?.(() => {});
    try {
      localStorage.setItem(PHONE_KEY, phone);
    } catch (_) { /* private mode */ }
    try {
      const res = await api.post(`/payments/pdf/${researchId}`, { amount, method, phone, transactionId });
      const next = res.data.data?.status || 'PENDING';
      if (next === 'COMPLETED') notifyPaid();
      setSlow(false);
      setStatus(next);
    } catch (err) {
      setError(err.response?.data?.message || 'تعذر إرسال الطلب، حاول مرة أخرى');
    } finally {
      setSending(false);
    }
  };

  const freeButton = config.allowFree && (
    <button type="button" className="pdf-pay-free" onClick={() => downloadRef.current()}>
      <Download size={18} />تنزيل مجاني بدون دفع
    </button>
  );

  return (
    <div className="pdf-pay" dir="rtl" role="dialog" aria-modal="true" aria-labelledby="pdf-pay-title">
      <div className="pdf-pay-box">
        <header>
          <div>
            <h2 id="pdf-pay-title">تنزيل بحثك بصيغة PDF</h2>
            <p>{config.allowFree ? 'ادعم المنصة بمبلغ رمزي، أو نزّل مجاناً' : 'ادفع عبر محفظتك ليبدأ التنزيل'}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق"><X size={20} /></button>
        </header>

        {status === 'COMPLETED' ? (
          <div className="pdf-pay-state is-paid" role="status">
            <CheckCircle2 size={56} />
            <h3>تم استلام دفعتك، شكراً لك!</h3>
            <p>يبدأ تنزيل الملف الآن…</p>
          </div>
        ) : status === 'PENDING' ? (
          <div className="pdf-pay-state" role="status">
            <Loader2 size={44} className="animate-spin" />
            <h3>{config.automatic ? 'ننتظر وصول دفعتك…' : 'طلبك قيد المراجعة'}</h3>
            <p>
              {!config.automatic
                ? 'سيبدأ التنزيل بعد تأكيد الدفع.'
                : slow
                  ? 'لم تصل الدفعة بعد. تأكد من إتمام التحويل ومن صحة رقمك.'
                  : 'أتمم التحويل من هاتفك، وسيبدأ التنزيل تلقائياً.'}
            </p>
            <button type="button" className="pdf-pay-link" onClick={() => setStatus('NONE')}>تعديل الرقم أو المبلغ</button>
            {freeButton}
          </div>
        ) : (
          <form onSubmit={submit}>
            {status === 'REJECTED' && <p className="pdf-pay-error">لم يتم تأكيد طلبك السابق. تحقق من البيانات وأرسله من جديد.</p>}

            <fieldset>
              <legend><span>1</span> اختر المبلغ</legend>
              <div className="pdf-pay-options">
                {config.tiers.map((t) => (
                  <button type="button" key={t} aria-pressed={amount === t} onClick={() => setAmount(t)}>${t}</button>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend><span>2</span> ادفع من محفظتك</legend>
              <div className="pdf-pay-options">
                {methods.map((m) => (
                  <button type="button" key={m} aria-pressed={method === m} onClick={() => setMethod(m)}>{WALLET_NAMES[m]}</button>
                ))}
              </div>
              <div className="pdf-pay-number">
                <div>
                  <small>{config.receiverName || 'رقم المستلم'}</small>
                  <strong dir="ltr">{wallet.number}</strong>
                </div>
                <button type="button" onClick={copyNumber}>{copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}{copied ? 'تم النسخ' : 'نسخ'}</button>
              </div>
              {link && <a className="pdf-pay-dial" href={link}><Smartphone size={18} />ادفع ${amount} من هاتفك</a>}
            </fieldset>

            <fieldset>
              <legend><span>3</span> رقمك الذي تدفع منه</legend>
              <label>
                رقم الهاتف
                <input type="tel" dir="ltr" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </label>
              {!config.automatic && (
                <label>
                  رقم العملية (من رسالة التأكيد)
                  <input type="text" dir="ltr" value={transactionId} onChange={(e) => setTransactionId(e.target.value)} required />
                </label>
              )}
            </fieldset>

            {error && <p className="pdf-pay-error" role="alert">{error}</p>}
            <button type="submit" className="pdf-pay-submit" disabled={sending}>
              {sending && <Loader2 size={18} className="animate-spin" />}دفعت، تأكد الآن
            </button>
            {freeButton}
          </form>
        )}
      </div>
    </div>
  );
};

export default PdfPaymentModal;
