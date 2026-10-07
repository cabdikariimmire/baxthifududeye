const crypto = require('crypto');
const { pool } = require('../../config/database');
const QueryBuilder = require('./QueryBuilder');

class AILogModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.userId = data.user_id || data.userId || null;
    this.researchId = data.research_id || data.researchId || null;
    this.provider = data.provider || 'openrouter';
    this.model = data.model || '';
    this.task = data.task || '';
    this.promptSummary = data.prompt_summary !== undefined ? data.prompt_summary : (data.promptSummary || '');
    this.durationMs = parseInt(data.duration_ms !== undefined ? data.duration_ms : (data.durationMs || 0), 10);
    this.status = data.status || 'success';
    this.errorMessage = data.error_message !== undefined ? data.error_message : (data.errorMessage || null);
    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new AILogModel(row);
  }

  static async create(data) {
    const log = new AILogModel(data);
    await pool.query(
      `INSERT INTO ai_logs (id, user_id, research_id, provider, model, task, prompt_summary, duration_ms, status, error_message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        log.id,
        log.userId,
        log.researchId,
        log.provider,
        log.model,
        log.task,
        log.promptSummary,
        log.durationMs,
        log.status,
        log.errorMessage,
        log.createdAt
      ]
    );
    return log;
  }

  static findById(id) {
    if (!id) {
      return new QueryBuilder(AILogModel, { tableName: 'ai_logs', where: { id: '__none__' }, isSingle: true });
    }
    return new QueryBuilder(AILogModel, { tableName: 'ai_logs', where: { id }, isSingle: true });
  }

  static findOne(queryObj = {}) {
    return new QueryBuilder(AILogModel, { tableName: 'ai_logs', where: queryObj, isSingle: true });
  }

  static find(queryObj = {}) {
    return new QueryBuilder(AILogModel, { tableName: 'ai_logs', where: queryObj, isSingle: false });
  }

  static async countDocuments(queryObj = {}) {
    const qb = new QueryBuilder(AILogModel, { tableName: 'ai_logs', where: queryObj });
    return qb.count();
  }
}

module.exports = AILogModel;
