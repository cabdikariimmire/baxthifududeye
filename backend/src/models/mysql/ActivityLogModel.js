const crypto = require('crypto');
const { pool } = require('../../config/database');
const QueryBuilder = require('./QueryBuilder');

class ActivityLogModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.userId = data.user_id || data.userId || null;
    this.userName = data.user_name || data.userName || '';
    this.userEmail = data.user_email || data.userEmail || '';
    this.action = data.action || '';
    this.targetId = data.target_id || data.targetId || null;
    this.details = data.details || '';
    this.ip = data.ip_address || data.ip || null;
    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new ActivityLogModel(row);
  }

  static async record({
    userId = null,
    userName = '',
    userEmail = '',
    action,
    targetId = null,
    details = '',
    status = 'success',
    ip = null
  }) {
    try {
      return await ActivityLogModel.create({
        userId,
        userName,
        userEmail,
        action,
        targetId,
        details,
        ip
      });
    } catch (err) {
      console.warn('[ActivityLog] Could not record activity:', err.message);
      return null;
    }
  }

  static async create(data) {
    const log = new ActivityLogModel(data);
    await pool.query(
      `INSERT INTO activity_logs (id, user_id, user_name, user_email, action, target_id, details, ip_address, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        log.id,
        log.userId,
        log.userName,
        log.userEmail,
        log.action,
        log.targetId,
        log.details,
        log.ip,
        log.createdAt
      ]
    );
    return log;
  }

  static findById(id) {
    if (!id) {
      return new QueryBuilder(ActivityLogModel, { tableName: 'activity_logs', where: { id: '__none__' }, isSingle: true });
    }
    return new QueryBuilder(ActivityLogModel, { tableName: 'activity_logs', where: { id }, isSingle: true });
  }

  static findOne(queryObj = {}) {
    return new QueryBuilder(ActivityLogModel, { tableName: 'activity_logs', where: queryObj, isSingle: true });
  }

  static find(queryObj = {}) {
    return new QueryBuilder(ActivityLogModel, { tableName: 'activity_logs', where: queryObj, isSingle: false });
  }

  static async countDocuments(queryObj = {}) {
    const qb = new QueryBuilder(ActivityLogModel, { tableName: 'activity_logs', where: queryObj });
    return qb.count();
  }

  static async deleteMany(queryObj = {}) {
    if (queryObj.userEmail && queryObj.userEmail.$in && Array.isArray(queryObj.userEmail.$in)) {
      const emails = queryObj.userEmail.$in;
      if (emails.length > 0) {
        const placeholders = emails.map(() => '?').join(', ');
        await pool.query(`DELETE FROM activity_logs WHERE user_email IN (${placeholders})`, emails);
      }
    } else {
      await pool.query('DELETE FROM activity_logs WHERE 1=1');
    }
  }
}

module.exports = ActivityLogModel;
