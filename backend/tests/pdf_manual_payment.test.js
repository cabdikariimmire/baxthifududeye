const { describe, test, beforeEach } = require('node:test');
const assert = require('node:assert');

// Replace the database models with in-memory fakes before loading the controller.
const rows = [];
let settings = {};
const match = (q) => (r) => Object.entries(q).every(([k, v]) => r[k] === v);
const fake = (path, exports) => {
  const id = require.resolve(path);
  require.cache[id] = { id, filename: id, loaded: true, exports };
};
fake('../src/models/Payment', {
  findOne: async (q) => rows.find(match(q)) || null,
  find: async (q) => rows.filter(match(q)),
  findById: async (id) => rows.find((r) => r.id === id) || null,
  create: async (data) => {
    const row = { id: `p${rows.length + 1}`, save: async () => {}, metadata: {}, createdAt: new Date(), ...data };
    rows.push(row);
    return row;
  }
});
fake('../src/models/Research', { findOne: async (q) => (q.userId === 'u1' || q.userId === 'u2' ? {} : null) });
fake('../src/models/SiteSettings', { getSettings: async () => settings });
fake('../src/models/ActivityLog', { record: async () => {} });

const SECRET = 'test-secret-0123456789';
process.env.SMS_WEBHOOK_SECRET = SECRET;
const pdf = require('../src/controllers/pdfPaymentController');

const call = async (handler, { user = { _id: 'u1', role: 'user' }, params = {}, body = {}, secret = '' } = {}) => {
  const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  let passed = false;
  const req = { user, params, body, query: {}, get: () => secret };
  await handler(req, res, (err) => { if (err) throw err; passed = true; });
  return { ...res, passed };
};

const configure = (extra = {}) => {
  settings = {
    pdfPayment: {
      enabled: true, smsSenders: '192', incomingWords: 'received',
      wallets: { EVC: { number: '610000000' } }, ...extra
    }
  };
};
const params = { id: 'r1', researchId: 'r1' };
const pay = (over = {}) => call(pdf.submitPdfPayment, { params, body: { amount: 1, method: 'EVC', phone: '0615000000', ...over } });
// Made-up message text; real provider wording has to be configured by the owner.
const sms = (over = {}) => call(pdf.receiveSms, {
  secret: SECRET,
  body: { from: '192', text: 'You received $1 from 252615000000 ref 1', ...over }
});
const status = async () => (await call(pdf.getPdfAccess, { params })).body.data;

describe('PDF payment', () => {
  beforeEach(() => { rows.length = 0; configure(); });

  test('free download stays available unless the admin switches it off', async () => {
    const free = await status();
    assert.deepStrictEqual([free.offer, free.allowed], [true, true]);
    assert.strictEqual((await call(pdf.requirePdfPayment, { params })).passed, true);
    assert.strictEqual(free.config.smsSenders, undefined);

    configure({ allowFree: false });
    assert.strictEqual((await call(pdf.requirePdfPayment, { params })).code, 402);
  });

  test('confirms automatically whether the SMS arrives before or after the request', async () => {
    assert.strictEqual((await pay()).body.data.status, 'PENDING');
    assert.strictEqual((await sms()).body.matched, true);
    assert.strictEqual((await status()).status, 'COMPLETED');

    rows.length = 0;
    assert.strictEqual((await sms()).body.matched, false);
    assert.strictEqual((await pay()).body.data.status, 'COMPLETED');
  });

  test('one SMS confirms only one request', async () => {
    await sms();
    await pay();
    assert.strictEqual((await sms()).body.ignored, 'duplicate');
    const second = await call(pdf.submitPdfPayment, {
      user: { _id: 'u2', role: 'user' }, params: { researchId: 'r2' }, body: { amount: 1, method: 'EVC', phone: '615000000' }
    });
    assert.strictEqual(second.body.data.status, 'PENDING');
  });

  test('ignores forged, wrong-sender, outgoing and mismatched messages', async () => {
    await pay();
    const forged = await call(pdf.receiveSms, { secret: 'wrong', body: { from: '192', text: 'received $1 615000000' } });
    assert.strictEqual(forged.code, 401);
    assert.strictEqual((await sms({ from: '+252611111111' })).body.ignored, 'sender');
    assert.strictEqual((await sms({ text: 'You sent $1 to 615000000' })).body.ignored, 'not an incoming payment');
    assert.strictEqual((await sms({ text: 'You received $0.5 from 615000000' })).body.matched, false);
    assert.strictEqual((await sms({ text: 'You received $1 from 619999999' })).body.matched, false);
    assert.strictEqual((await status()).status, 'PENDING');
  });

  test('a corrected phone number matches the waiting SMS', async () => {
    await sms();
    assert.strictEqual((await pay({ phone: '619999999' })).body.data.status, 'PENDING');
    assert.strictEqual((await pay()).body.data.status, 'COMPLETED');
    assert.strictEqual(rows.filter((r) => r.gateway === 'MANUAL_PDF').length, 1);
  });

  test('without SMS setup the admin approves, using a transaction ID', async () => {
    configure({ smsSenders: '' });
    assert.strictEqual((await pay()).code, 400);
    assert.strictEqual((await pay({ transactionId: 'abc123' })).body.data.status, 'PENDING');
    await call(pdf.reviewPdfPayment, { user: { _id: 'a', role: 'admin' }, params: { id: rows[0].id }, body: { decision: 'approve' } });
    assert.strictEqual((await status()).status, 'COMPLETED');
  });
});
