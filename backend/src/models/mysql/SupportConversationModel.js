const crypto = require('crypto');
const { pool } = require('../../config/database');
const QueryBuilder = require('./QueryBuilder');

class SupportConversationModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.userId = data.user_id || data.userId || null;
    this.guestId = data.guest_id !== undefined ? data.guest_id : (data.guestId || '');
    this.userName = data.user_name || data.userName || 'زائر / باحث';
    this.userEmail = data.user_email || data.userEmail || '';
    this.researchId = data.research_id || data.researchId || null;
    this.currentStep = data.current_step !== undefined ? data.current_step : (data.currentStep || '');
    this.currentPage = data.current_page !== undefined ? data.current_page : (data.currentPage || '');

    if (typeof data.current_context === 'string') {
      try {
        this.currentContext = JSON.parse(data.current_context);
      } catch (e) {
        this.currentContext = {};
      }
    } else {
      this.currentContext = data.currentContext || data.current_context || {};
    }

    this.status = data.status || 'open';

    if (typeof data.messages === 'string') {
      try {
        this.messages = JSON.parse(data.messages);
      } catch (e) {
        this.messages = [];
      }
    } else {
      this.messages = Array.isArray(data.messages) ? data.messages : [];
    }

    this.lastMessageAt = data.last_message_at ? new Date(data.last_message_at) : (data.lastMessageAt ? new Date(data.lastMessageAt) : new Date());
    this.lastMessagePreview = data.last_message_preview !== undefined ? data.last_message_preview : (data.lastMessagePreview || '');
    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
    this.updatedAt = data.updated_at ? new Date(data.updated_at) : (data.updatedAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new SupportConversationModel(row);
  }

  static findById(id) {
    if (!id) {
      return new QueryBuilder(SupportConversationModel, { tableName: 'support_conversations', where: { id: '__none__' }, isSingle: true });
    }
    return new QueryBuilder(SupportConversationModel, { tableName: 'support_conversations', where: { id }, isSingle: true });
  }

  static findOne(queryObj = {}) {
    return new QueryBuilder(SupportConversationModel, { tableName: 'support_conversations', where: queryObj, isSingle: true });
  }

  static find(queryObj = {}) {
    return new QueryBuilder(SupportConversationModel, { tableName: 'support_conversations', where: queryObj, isSingle: false });
  }

  static async countDocuments(queryObj = {}) {
    let sql = 'SELECT COUNT(*) as count FROM support_conversations WHERE 1=1';
    const params = [];
    if (queryObj.status) {
      sql += ' AND status = ?';
      params.push(queryObj.status);
    }
    const [rows] = await pool.query(sql, params);
    return rows[0].count;
  }

  static async create(data) {
    const convo = new SupportConversationModel(data);
    await convo.save();
    return convo;
  }

  async save() {
    this.updatedAt = new Date();
    await pool.query(
      `INSERT INTO support_conversations (
        id, user_id, guest_id, user_name, user_email, research_id,
        current_step, current_page, current_context, status, messages,
        last_message_at, last_message_preview, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        user_name = VALUES(user_name),
        user_email = VALUES(user_email),
        research_id = VALUES(research_id),
        current_step = VALUES(current_step),
        current_page = VALUES(current_page),
        current_context = VALUES(current_context),
        status = VALUES(status),
        messages = VALUES(messages),
        last_message_at = VALUES(last_message_at),
        last_message_preview = VALUES(last_message_preview),
        updated_at = VALUES(updated_at)`,
      [
        this.id,
        this.userId,
        this.guestId,
        this.userName,
        this.userEmail,
        this.researchId,
        this.currentStep,
        this.currentPage,
        JSON.stringify(this.currentContext || {}),
        this.status,
        JSON.stringify(this.messages || []),
        this.lastMessageAt,
        this.lastMessagePreview,
        this.createdAt,
        this.updatedAt
      ]
    );
    return this;
  }

  static async findByIdAndUpdate(id, updateData, options = {}) {
    const convo = await SupportConversationModel.findById(id);
    if (!convo) return null;
    Object.assign(convo, updateData);
    await convo.save();
    return convo;
  }

  static async findByIdAndDelete(id) {
    const convo = await SupportConversationModel.findById(id);
    if (!convo) return null;
    await pool.query('DELETE FROM support_conversations WHERE id = ?', [id]);
    return convo;
  }

  toJSON() {
    return {
      _id: this.id,
      id: this.id,
      userId: this.userId,
      guestId: this.guestId,
      userName: this.userName,
      userEmail: this.userEmail,
      researchId: this.researchId,
      currentStep: this.currentStep,
      currentPage: this.currentPage,
      currentContext: this.currentContext,
      status: this.status,
      messages: this.messages,
      lastMessageAt: this.lastMessageAt,
      lastMessagePreview: this.lastMessagePreview,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = SupportConversationModel;
