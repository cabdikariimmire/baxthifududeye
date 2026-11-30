/**
 * Mobile-money payment for PDF export.
 * The student pays the owner's wallet. The owner's phone forwards the "money received" SMS
 * to the server, which matches it to the student's request by phone number and amount.
 * An admin can still approve by hand when no SMS matches. Nothing here moves money.
 */
const crypto = require('crypto');

const PDF_GATEWAY = 'MANUAL_PDF';
const SMS_GATEWAY = 'SMS_RECEIPT';
const TIERS = [0.5, 1, 2, 3];
const WALLETS = ['EVC', 'ZAAD', 'SAHAL', 'EDAHAB'];

const clean = (v, max) => String(v || '').trim().slice(0, max);
const list = (v) => clean(v, 300).split(/[,،\n]/).map((x) => x.trim().toLowerCase()).filter(Boolean);
/** Somali numbers are compared by their last nine digits, with or without 252 or 0. */
const phoneKey = (v) => String(v || '').replace(/\D/g, '').slice(-9);

/** Normalises stored or submitted settings. Payment is off unless explicitly enabled. */
const normalizeConfig = (raw = {}) => {
  const wallets = {};
  for (const key of WALLETS) {
    const w = raw?.wallets?.[key] || {};
    const number = clean(w.number, 20).replace(/[^0-9+]/g, '');
    // A dial template may contain only USSD characters and the two placeholders.
    const ussd = clean(w.ussd, 60);
    const validUssd = /^[0-9*#]+$/.test(ussd.replace(/\{number\}|\{amount\}/g, ''));
    wallets[key] = { number, ussd: validUssd ? ussd : '' };
  }
  const hasWallet = WALLETS.some((k) => wallets[k].number);
  return {
    // Never offer payment when there is nowhere to send the money.
    enabled: raw?.enabled === true && hasWallet,
    allowFree: raw?.allowFree !== false,
    receiverName: clean(raw?.receiverName, 60),
    smsSenders: clean(raw?.smsSenders, 300),
    incomingWords: clean(raw?.incomingWords, 300),
    wallets,
    tiers: TIERS
  };
};

/** Automatic confirmation needs the server secret and both SMS filters. */
const isAutomatic = (config) =>
  Boolean(process.env.SMS_WEBHOOK_SECRET && list(config.smsSenders).length && list(config.incomingWords).length);

/** What students may see: the SMS filters stay on the server. */
const publicConfig = (config) => {
  const { smsSenders, incomingWords, ...rest } = config;
  return { ...rest, automatic: isAutomatic(config) };
};

/** Returns { value } for a valid submission, or { error }. */
const parseSubmission = (body = {}, config) => {
  const amount = Number(body.amount);
  const method = String(body.method || '').toUpperCase();
  const phone = String(body.phone || '').replace(/[\s-]/g, '');
  const transactionId = String(body.transactionId || '').trim().toUpperCase();

  if (!TIERS.includes(amount)) return { error: 'يرجى اختيار مبلغ من المبالغ المعروضة' };
  if (!config.wallets[method]?.number) return { error: 'وسيلة الدفع المختارة غير متاحة' };
  if (!/^\+?[0-9]{7,15}$/.test(phone)) return { error: 'يرجى إدخال رقم الهاتف الذي دفعت منه' };
  // Without automatic confirmation the admin needs the transaction ID.
  if (!transactionId && !isAutomatic(config)) return { error: 'يرجى إدخال رقم العملية كما ورد في رسالة التأكيد' };
  if (transactionId && !/^[A-Z0-9.-]{4,40}$/.test(transactionId)) return { error: 'رقم العملية غير صحيح' };

  const reference = transactionId ? `${method}-${transactionId}` : `PDF-${crypto.randomUUID()}`;
  return { value: { amount, method, phone, transactionId, reference } };
};

/** Reads a forwarded SMS. Returns the receipt, or { ignored: reason }. */
const parseSms = ({ from, text } = {}, config) => {
  const sender = String(from || '').trim().toLowerCase();
  const body = String(text || '').slice(0, 1000);
  // Exact sender match: a message from an ordinary phone number must never count.
  if (!list(config.smsSenders).includes(sender)) return { ignored: 'sender' };
  if (!list(config.incomingWords).some((w) => body.toLowerCase().includes(w))) return { ignored: 'not an incoming payment' };

  const money = body.match(/(?:\$|USD)\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:\$|USD)/i);
  const amount = money ? Number(money[1] || money[2]) : 0;
  if (!TIERS.includes(amount)) return { ignored: 'amount' };

  const own = new Set(WALLETS.map((k) => phoneKey(config.wallets[k].number)));
  const phones = [...new Set((body.match(/\+?\d{9,15}/g) || []).map(phoneKey))].filter((p) => !own.has(p));
  if (!phones.length) return { ignored: 'no payer phone' };

  const hash = crypto.createHash('sha256').update(`${sender}|${body}`).digest('hex').slice(0, 40);
  return { amount, phones, sender, reference: `SMS-${hash}` };
};

module.exports = {
  PDF_GATEWAY, SMS_GATEWAY, TIERS, WALLETS,
  phoneKey, normalizeConfig, isAutomatic, publicConfig, parseSubmission, parseSms
};
