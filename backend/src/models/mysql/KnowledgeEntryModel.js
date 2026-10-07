const crypto = require('crypto');
const { pool } = require('../../config/database');
const QueryBuilder = require('./QueryBuilder');

class KnowledgeEntryModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.title = (data.title || '').trim();
    this.category = data.category || 'خطوات البحث';
    this.question = (data.question || '').trim();
    this.answer = (data.answer || '').trim();
    
    if (typeof data.keywords === 'string') {
      try {
        this.keywords = JSON.parse(data.keywords);
      } catch (e) {
        this.keywords = [];
      }
    } else {
      this.keywords = Array.isArray(data.keywords) ? data.keywords : [];
    }

    this.relatedVideo = data.related_video !== undefined ? data.related_video : (data.relatedVideo || 'none');
    this.priority = parseInt(data.priority || 0, 10);
    this.isActive = data.is_active !== undefined ? Boolean(data.is_active) : (data.isActive !== undefined ? Boolean(data.isActive) : true);
    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
    this.updatedAt = data.updated_at ? new Date(data.updated_at) : (data.updatedAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new KnowledgeEntryModel(row);
  }

  static findById(id) {
    if (!id) {
      return new QueryBuilder(KnowledgeEntryModel, { tableName: 'knowledge_entries', where: { id: '__none__' }, isSingle: true });
    }
    return new QueryBuilder(KnowledgeEntryModel, { tableName: 'knowledge_entries', where: { id }, isSingle: true });
  }

  static findOne(queryObj = {}) {
    return new QueryBuilder(KnowledgeEntryModel, { tableName: 'knowledge_entries', where: queryObj, isSingle: true });
  }

  static find(queryObj = {}) {
    return new QueryBuilder(KnowledgeEntryModel, { tableName: 'knowledge_entries', where: queryObj, isSingle: false });
  }

  static async countDocuments(queryObj = {}) {
    const qb = new QueryBuilder(KnowledgeEntryModel, { tableName: 'knowledge_entries', where: queryObj, isSingle: false });
    const results = await qb.exec();
    return results.length;
  }

  static async create(data) {
    const entry = new KnowledgeEntryModel(data);
    await entry.save();
    return entry;
  }

  static async insertMany(items = []) {
    const created = [];
    for (const item of items) {
      created.push(await KnowledgeEntryModel.create(item));
    }
    return created;
  }

  async save() {
    this.updatedAt = new Date();
    await pool.query(
      `INSERT INTO knowledge_entries (id, title, category, question, answer, keywords, related_video, priority, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title),
         category = VALUES(category),
         question = VALUES(question),
         answer = VALUES(answer),
         keywords = VALUES(keywords),
         related_video = VALUES(related_video),
         priority = VALUES(priority),
         is_active = VALUES(is_active),
         updated_at = VALUES(updated_at)`,
      [
        this.id,
        this.title,
        this.category,
        this.question,
        this.answer,
        JSON.stringify(this.keywords || []),
        this.relatedVideo,
        this.priority,
        this.isActive ? 1 : 0,
        this.createdAt,
        this.updatedAt
      ]
    );
    return this;
  }

  static async findByIdAndUpdate(id, updateData, options = {}) {
    const entry = await KnowledgeEntryModel.findById(id);
    if (!entry) return null;
    if (updateData.title !== undefined) entry.title = updateData.title;
    if (updateData.category !== undefined) entry.category = updateData.category;
    if (updateData.question !== undefined) entry.question = updateData.question;
    if (updateData.answer !== undefined) entry.answer = updateData.answer;
    if (updateData.keywords !== undefined) entry.keywords = updateData.keywords;
    if (updateData.relatedVideo !== undefined) entry.relatedVideo = updateData.relatedVideo;
    if (updateData.priority !== undefined) entry.priority = updateData.priority;
    if (updateData.isActive !== undefined) entry.isActive = Boolean(updateData.isActive);
    await entry.save();
    return entry;
  }

  static async findByIdAndDelete(id) {
    const entry = await KnowledgeEntryModel.findById(id);
    if (!entry) return null;
    await pool.query('DELETE FROM knowledge_entries WHERE id = ?', [id]);
    return entry;
  }

  toJSON() {
    return {
      _id: this.id,
      id: this.id,
      title: this.title,
      category: this.category,
      question: this.question,
      answer: this.answer,
      keywords: this.keywords,
      relatedVideo: this.relatedVideo,
      priority: this.priority,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = KnowledgeEntryModel;
