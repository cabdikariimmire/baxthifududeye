const crypto = require('crypto');
const { pool } = require('../../config/database');
const QueryBuilder = require('./QueryBuilder');

class MediaModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.filename = data.filename || '';
    this.originalName = data.original_name !== undefined ? data.original_name : (data.originalName || '');
    this.url = data.url || '';
    this.path = data.path || '';
    this.mimeType = data.mime_type !== undefined ? data.mime_type : (data.mimeType || '');
    this.size = parseInt(data.size || 0, 10);
    this.type = data.type || 'document';
    this.uploadedBy = data.uploaded_by || data.uploadedBy || null;
    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new MediaModel(row);
  }

  static findById(id) {
    if (!id) {
      return new QueryBuilder(MediaModel, { tableName: 'media', where: { id: '__none__' }, isSingle: true });
    }
    return new QueryBuilder(MediaModel, { tableName: 'media', where: { id }, isSingle: true });
  }

  static findOne(queryObj = {}) {
    return new QueryBuilder(MediaModel, { tableName: 'media', where: queryObj, isSingle: true });
  }

  static find(queryObj = {}) {
    return new QueryBuilder(MediaModel, { tableName: 'media', where: queryObj, isSingle: false });
  }

  static async countDocuments(queryObj = {}) {
    const qb = new QueryBuilder(MediaModel, { tableName: 'media', where: queryObj });
    return qb.count();
  }

  static async create(data) {
    const media = new MediaModel(data);
    await pool.query(
      `INSERT INTO media (id, filename, original_name, url, path, mime_type, size, type, uploaded_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        media.id,
        media.filename,
        media.originalName,
        media.url,
        media.path,
        media.mimeType,
        media.size,
        media.type,
        media.uploadedBy,
        media.createdAt
      ]
    );
    return media;
  }

  static async findByIdAndDelete(id) {
    const media = await MediaModel.findById(id);
    if (!media) return null;
    await pool.query('DELETE FROM media WHERE id = ?', [id]);
    return media;
  }
}

module.exports = MediaModel;
