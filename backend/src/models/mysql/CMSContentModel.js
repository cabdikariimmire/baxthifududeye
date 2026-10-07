const crypto = require('crypto');
const { pool } = require('../../config/database');

class CMSContentModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.slug = (data.slug || '').trim();
    this.title = data.title || '';
    
    if (typeof data.content === 'string') {
      try {
        this.content = JSON.parse(data.content);
      } catch (e) {
        this.content = {};
      }
    } else {
      this.content = data.content || {};
    }

    if (typeof data.draft_content === 'string') {
      try {
        this.draftContent = JSON.parse(data.draft_content);
      } catch (e) {
        this.draftContent = null;
      }
    } else if (typeof data.draftContent === 'string') {
      try {
        this.draftContent = JSON.parse(data.draftContent);
      } catch (e) {
        this.draftContent = null;
      }
    } else {
      this.draftContent = data.draft_content !== undefined ? data.draft_content : (data.draftContent || null);
    }

    this.status = data.status || 'published';
    this.publishedAt = data.published_at ? new Date(data.published_at) : (data.publishedAt ? new Date(data.publishedAt) : new Date());
    this.publishedBy = data.published_by || data.publishedBy || null;
    this.lastEditedBy = data.last_edited_by || data.lastEditedBy || null;
    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
    this.updatedAt = data.updated_at ? new Date(data.updated_at) : (data.updatedAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new CMSContentModel(row);
  }

  static async getPublishedBySlug(slug) {
    const record = await CMSContentModel.findOne({ slug });
    if (!record || record.status !== 'published') {
      return null;
    }
    return record.content;
  }

  static async findOne(queryObj = {}) {
    let sql = 'SELECT * FROM cms_contents WHERE 1=1';
    const params = [];

    if (queryObj.slug) {
      sql += ' AND slug = ?';
      params.push(queryObj.slug);
    }
    if (queryObj.id || queryObj._id) {
      sql += ' AND id = ?';
      params.push(queryObj.id || queryObj._id);
    }

    sql += ' LIMIT 1';
    const [rows] = await pool.query(sql, params);
    return CMSContentModel._fromRow(rows[0]);
  }

  static async find(queryObj = {}) {
    let sql = 'SELECT * FROM cms_contents WHERE 1=1';
    const params = [];

    if (queryObj.status) {
      sql += ' AND status = ?';
      params.push(queryObj.status);
    }

    sql += ' ORDER BY created_at ASC';
    const [rows] = await pool.query(sql, params);
    return rows.map(r => CMSContentModel._fromRow(r));
  }

  static async create(data) {
    const item = new CMSContentModel(data);
    await item.save();
    return item;
  }

  async save() {
    this.updatedAt = new Date();
    await pool.query(
      `INSERT INTO cms_contents (
        id, slug, title, content, draft_content, status,
        published_at, published_by, last_edited_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        title = VALUES(title),
        content = VALUES(content),
        draft_content = VALUES(draft_content),
        status = VALUES(status),
        published_at = VALUES(published_at),
        published_by = VALUES(published_by),
        last_edited_by = VALUES(last_edited_by),
        updated_at = VALUES(updated_at)`,
      [
        this.id,
        this.slug,
        typeof this.title === 'object' ? JSON.stringify(this.title) : this.title,
        JSON.stringify(this.content || {}),
        this.draftContent ? JSON.stringify(this.draftContent) : null,
        this.status,
        this.publishedAt,
        this.publishedBy,
        this.lastEditedBy,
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
      slug: this.slug,
      title: this.title,
      content: this.content,
      draftContent: this.draftContent,
      status: this.status,
      publishedAt: this.publishedAt,
      publishedBy: this.publishedBy,
      lastEditedBy: this.lastEditedBy,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = CMSContentModel;
