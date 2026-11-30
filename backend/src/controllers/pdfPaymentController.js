const crypto = require('crypto');
const Payment = require('../models/Payment');
const Research = require('../models/Research');
const SiteSettings = require('../models/SiteSettings');
const ActivityLog = require('../models/ActivityLog');
const {
  PDF_GATEWAY, SMS_GATEWAY, phoneKey, normalizeConfig, isAutomatic, publicConfig, parseSubmission, parseSms
} = require('../services/payment/pdfAccess');

// An SMS can only confirm a request made around the same time.
const MATCH_WINDOW_MS = 60 * 60 * 1000;

const userIdOf = (req) => req.user._id || req.user.id;
const isStaff = (req) => ['admin', 'super_admin'].includes(req.user.role);
const getConfig = async () => normalizeConfig((await SiteSettings.getSettings()).pdfPayment);

const findPayment = (req, researchId, status) =>
  Payment.findOne({ userId: userIdOf(req), researchId, gateway: PDF_GATEWAY, ...(status && { status }) });

/** Best status for this research: an approval wins over any other request. */
const statusFor = async (req, researchId) => {
  for (const status of ['COMPLETED', 'PENDING', 'REJECTED']) {
    if (await findPayment(req, researchId, status)) return status;
  }
  return 'NONE';
};

// Matching runs one at a time so a single SMS can never confirm two requests.
let queue = Promise.resolve();
const oneAtATime = (task) => {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
};

const recent = (row) => !row.createdAt || Date.now() - new Date(row.createdAt).getTime() < MATCH_WINDOW_MS;
const matches = (receipt, request) =>
  Number(receipt.amount) === Number(request.amount) &&
  String(receipt.customerPhone).split(',').includes(phoneKey(request.customerPhone));

const confirm = async (request, receipt) => {
  receipt.status = 'USED';
  receipt.metadata = { ...receipt.metadata, usedFor: request.id };
  await receipt.save();
  request.status = 'COMPLETED';
  request.mode = 'AUTO_SMS';
  await request.save();
};

/** Blocks PDF routes only when the admin has switched free downloads off. */
const requirePdfPayment = async (req, res, next) => {
  try {
    const config = await getConfig();
    if (!config.enabled || config.allowFree || isStaff(req) || (await findPayment(req, req.params.id, 'COMPLETED'))) return next();
    return res.status(402).json({
      success: false,
      code: 'PAYMENT_REQUIRED',
      message: 'يلزم إتمام الدفع وتأكيده قبل تنزيل ملف PDF'
    });
  } catch (err) {
    return next(err);
  }
};

/** GET /api/payments/pdf/:researchId */
const getPdfAccess = async (req, res, next) => {
  try {
    const config = await getConfig();
    const status = config.enabled ? await statusFor(req, req.params.researchId) : 'NONE';
    const offer = config.enabled && !isStaff(req) && status !== 'COMPLETED';
    const allowed = !offer || config.allowFree;
    return res.json({ success: true, data: { allowed, offer, status, config: publicConfig(config) } });
  } catch (err) {
    return next(err);
  }
};

/** POST /api/payments/pdf/:researchId */
const submitPdfPayment = async (req, res, next) => {
  const fail = (code, message) => res.status(code).json({ success: false, message });
  try {
    const config = await getConfig();
    if (!config.enabled) return fail(400, 'الدفع غير مفعل حالياً');

    const { researchId } = req.params;
    const research = await Research.findOne({ _id: researchId, userId: userIdOf(req) });
    if (!research) return fail(404, 'مشروع البحث غير موجود');

    const { value, error } = parseSubmission(req.body, config);
    if (error) return fail(400, error);

    return await oneAtATime(async () => {
      if (await findPayment(req, researchId, 'COMPLETED')) return fail(409, 'تم تأكيد الدفع لهذا البحث مسبقاً');

      // One transaction ID can only ever be used once.
      const pending = await findPayment(req, researchId, 'PENDING');
      const clash = await Payment.findOne({ reference: value.reference });
      if (clash && clash.id !== pending?.id) return fail(409, 'رقم العملية مستخدم من قبل');

      const fields = {
        amount: value.amount,
        paymentMethod: value.method,
        customerPhone: value.phone,
        reference: value.reference,
        providerRef: value.transactionId
      };
      // A waiting request is corrected in place, e.g. after a mistyped phone number.
      let request = pending;
      if (request) {
        Object.assign(request, fields);
        await request.save();
      } else {
        request = await Payment.create({
          ...fields, userId: userIdOf(req), researchId, currency: 'USD',
          gateway: PDF_GATEWAY, status: 'PENDING', mode: 'MANUAL'
        });
      }

      // The money may already have arrived before the student pressed the button.
      if (isAutomatic(config)) {
        const receipts = await Payment.find({ gateway: SMS_GATEWAY, status: 'UNUSED' });
        const receipt = receipts.find((r) => recent(r) && matches(r, request));
        if (receipt) await confirm(request, receipt);
      }
      return res.status(201).json({ success: true, data: { status: request.status } });
    });
  } catch (err) {
    return next(err);
  }
};

const secretMatches = (given) => {
  const expected = process.env.SMS_WEBHOOK_SECRET || '';
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(expected);
  return expected.length >= 16 && a.length === b.length && crypto.timingSafeEqual(a, b);
};

/** POST /api/payments/sms-webhook  (called by the SMS forwarder on the owner's phone) */
const receiveSms = async (req, res, next) => {
  try {
    if (!secretMatches(req.get('x-sms-secret') || req.query.secret)) {
      return res.status(401).json({ success: false });
    }
    const config = await getConfig();
    if (!isAutomatic(config)) return res.json({ success: false, ignored: 'automatic confirmation is not set up' });

    const body = req.body || {};
    const parsed = parseSms({
      from: body.from || body.sender || body.address,
      text: body.text || body.message || body.body || body.content
    }, config);
    if (parsed.ignored) return res.json({ success: true, ignored: parsed.ignored });

    return await oneAtATime(async () => {
      // Forwarders retry; the same message must only count once.
      if (await Payment.findOne({ reference: parsed.reference })) return res.json({ success: true, ignored: 'duplicate' });

      const receipt = await Payment.create({
        amount: parsed.amount, currency: 'USD', paymentMethod: 'SMS',
        customerPhone: parsed.phones.join(','), reference: parsed.reference,
        gateway: SMS_GATEWAY, status: 'UNUSED', mode: 'AUTO_SMS', metadata: { sender: parsed.sender }
      });

      const waiting = await Payment.find({ gateway: PDF_GATEWAY, status: 'PENDING' });
      const request = waiting.find((p) => recent(p) && matches(receipt, p));
      if (request) await confirm(request, receipt);
      return res.json({ success: true, matched: Boolean(request) });
    });
  } catch (err) {
    return next(err);
  }
};

/** PATCH /api/admin/payments/:id  { decision: 'approve' | 'reject' } */
const reviewPdfPayment = async (req, res, next) => {
  try {
    const status = { approve: 'COMPLETED', reject: 'REJECTED' }[req.body.decision];
    if (!status) return res.status(400).json({ success: false, message: 'قرار غير صالح' });

    const payment = await Payment.findById(req.params.id);
    if (!payment || payment.gateway !== PDF_GATEWAY) {
      return res.status(404).json({ success: false, message: 'طلب الدفع غير موجود' });
    }
    payment.status = status;
    await payment.save();

    await ActivityLog.record({
      userId: userIdOf(req),
      userName: req.user.name,
      userEmail: req.user.email,
      action: `pdf_payment_${req.body.decision}`,
      targetId: payment.id,
      details: `${status}: $${payment.amount} ${payment.reference}`
    });

    return res.json({ success: true, data: { payment } });
  } catch (err) {
    return next(err);
  }
};

module.exports = { requirePdfPayment, getPdfAccess, submitPdfPayment, receiveSms, reviewPdfPayment };
