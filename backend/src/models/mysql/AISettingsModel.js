const crypto = require('crypto');
const { pool } = require('../../config/database');

class AISettingsModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.provider = data.provider || 'openrouter';
    this.model = data.model || 'nvidia/llama-3.1-nemotron-70b-instruct:free';
    this.customApiKey = data.custom_api_key !== undefined ? data.custom_api_key : (data.customApiKey || '');
    this.temperature = parseFloat(data.temperature !== undefined ? data.temperature : 0.10);
    this.active = data.active !== undefined ? Boolean(data.active) : true;
    this.updatedBy = data.updated_by || data.updatedBy || null;
    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
    this.updatedAt = data.updated_at ? new Date(data.updated_at) : (data.updatedAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new AISettingsModel(row);
  }

  select() {
    return this;
  }

  static async countDocuments() {
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM ai_settings');
    return rows[0].count;
  }

  static async create(data = {}) {
    const s = new AISettingsModel(data);
    await s.save();
    return s;
  }

  static async findOne() {
    const [rows] = await pool.query('SELECT * FROM ai_settings ORDER BY created_at ASC LIMIT 1');
    if (rows.length === 0) {
      const defaults = new AISettingsModel({});
      await defaults.save();
      return defaults;
    }
    return AISettingsModel._fromRow(rows[0]);
  }

  static async findById(id) {
    const [rows] = await pool.query('SELECT * FROM ai_settings WHERE id = ? LIMIT 1', [id]);
    return AISettingsModel._fromRow(rows[0]);
  }

  async save() {
    this.updatedAt = new Date();
    await pool.query(
      `INSERT INTO ai_settings (id, provider, model, custom_api_key, temperature, active, updated_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         provider = VALUES(provider),
         model = VALUES(model),
         custom_api_key = VALUES(custom_api_key),
         temperature = VALUES(temperature),
         active = VALUES(active),
         updated_by = VALUES(updated_by),
         updated_at = VALUES(updated_at)`,
      [
        this.id,
        this.provider,
        this.model,
        this.customApiKey,
        this.temperature,
        this.active ? 1 : 0,
        this.updatedBy,
        this.createdAt,
        this.updatedAt
      ]
    );
    return this;
  }

  toJSON() {
    return {
      _id: this.id,
      id: this.id,
      provider: this.provider,
      model: this.model,
      temperature: this.temperature,
      active: this.active,
      updatedBy: this.updatedBy,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = AISettingsModel;
