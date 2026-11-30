const crypto = require('crypto');
const { pool } = require('../../config/database');
const QueryBuilder = require('./QueryBuilder');

class PaymentModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.userId = data.user_id !== undefined ? data.user_id : (data.userId || null);
    this.researchId = data.research_id !== undefined ? data.research_id : (data.researchId || null);
    this.amount = parseFloat(data.amount || 0);
    this.currency = data.currency || 'USD';
    this.paymentMethod = data.payment_method !== undefined ? data.payment_method : (data.paymentMethod || 'EVC');
    this.customerPhone = data.customer_phone !== undefined ? data.customer_phone : (data.customerPhone || '');
    this.reference = data.reference || null;
    this.providerRef = data.provider_ref !== undefined ? data.provider_ref : (data.providerRef || '');
    this.gateway = data.gateway || 'SOOMARPAY';
    this.status = data.status || 'COMPLETED';
    this.mode = data.mode || 'SANDBOX';
    
    if (typeof data.metadata === 'string') {
      try {
        this.metadata = JSON.parse(data.metadata);
      } catch (_) {
        this.metadata = {};
      }
    } else {
      this.metadata = data.metadata || {};
    }

    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
    this.updatedAt = data.updated_at ? new Date(data.updated_at) : (data.updatedAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new PaymentModel(row);
  }

  static async findById(id) {
    if (!id) return null;
    const [rows] = await pool.query('SELECT * FROM payments WHERE id = ? LIMIT 1', [id]);
    return rows.length > 0 ? this._fromRow(rows[0]) : null;
  }

  static async findOne(criteria = {}) {
    return new QueryBuilder(this, 'payments', this._fromRow.bind(this)).where(criteria).findOne();
  }

  static find(criteria = {}) {
    return new QueryBuilder(this, 'payments', this._fromRow.bind(this)).where(criteria);
  }

  static async countDocuments(criteria = {}) {
    return new QueryBuilder(this, 'payments', this._fromRow.bind(this)).where(criteria).countDocuments();
  }

  static async create(data) {
    const inst = new PaymentModel(data);
    await inst.save();
    return inst;
  }

  static async getTotalRevenue() {
    try {
      const [rows] = await pool.query("SELECT SUM(amount) as total FROM payments WHERE status = 'COMPLETED'");
      return rows[0]?.total ? parseFloat(rows[0].total) : 0;
    } catch (_) {
      return 0;
    }
  }

  async save() {
    const sql = `
      INSERT INTO payments (
        id, user_id, research_id, amount, currency, payment_method,
        customer_phone, reference, provider_ref, gateway, status, mode, metadata,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())
      ON DUPLICATE KEY UPDATE
        amount = VALUES(amount),
        currency = VALUES(currency),
        payment_method = VALUES(payment_method),
        customer_phone = VALUES(customer_phone),
        reference = VALUES(reference),
        provider_ref = VALUES(provider_ref),
        gateway = VALUES(gateway),
        status = VALUES(status),
        mode = VALUES(mode),
        metadata = VALUES(metadata),
        updated_at = NOW()
    `;

    const params = [
      this.id,
      this.userId,
      this.researchId,
      this.amount,
      this.currency,
      this.paymentMethod,
      this.customerPhone,
      this.reference,
      this.providerRef,
      this.gateway,
      this.status,
      this.mode,
      JSON.stringify(this.metadata || {})
    ];

    await pool.query(sql, params);
    return this;
  }

  toJSON() {
    return {
      id: this.id,
      _id: this.id,
      userId: this.userId,
      researchId: this.researchId,
      amount: this.amount,
      currency: this.currency,
      paymentMethod: this.paymentMethod,
      customerPhone: this.customerPhone,
      reference: this.reference,
      providerRef: this.providerRef,
      gateway: this.gateway,
      status: this.status,
      mode: this.mode,
      metadata: this.metadata,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = PaymentModel;

