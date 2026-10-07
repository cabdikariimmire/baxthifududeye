const crypto = require('crypto');
const { pool } = require('../../config/database');

class TemplateModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.templateId = data.template_id !== undefined ? data.template_id : (data.templateId || this.id);
    this.name = data.name || '';
    this.nameAr = data.name_ar !== undefined ? data.name_ar : (data.nameAr || this.name);
    this.description = data.description || '';
    this.active = data.active !== undefined ? Boolean(data.active) : (data.is_active !== undefined ? Boolean(data.is_active) : true);
    this.isDefault = data.is_default !== undefined ? Boolean(data.is_default) : Boolean(data.isDefault);
    this.version = parseInt(data.version || 1, 10);

    if (typeof data.rules === 'string') {
      try {
        this.rules = JSON.parse(data.rules);
      } catch (e) {
        this.rules = {};
      }
    } else {
      this.rules = data.rules || {};
    }

    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
    this.updatedAt = data.updated_at ? new Date(data.updated_at) : (data.updatedAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new TemplateModel(row);
  }

  static async findById(id) {
    const [rows] = await pool.query('SELECT * FROM templates WHERE id = ? OR template_id = ? LIMIT 1', [id, id]);
    return TemplateModel._fromRow(rows[0]);
  }

  static async findOne(queryObj = {}) {
    let sql = 'SELECT * FROM templates WHERE 1=1';
    const params = [];
    if (queryObj.templateId || queryObj.template_id) {
      sql += ' AND (template_id = ? OR id = ?)';
      params.push(queryObj.templateId || queryObj.template_id, queryObj.templateId || queryObj.template_id);
    }
    sql += ' LIMIT 1';
    const [rows] = await pool.query(sql, params);
    return TemplateModel._fromRow(rows[0]);
  }

  static async find(queryObj = {}) {
    let sql = 'SELECT * FROM templates WHERE 1=1';
    const params = [];
    if (queryObj.active !== undefined) {
      sql += ' AND active = ?';
      params.push(queryObj.active ? 1 : 0);
    }
    sql += ' ORDER BY created_at ASC';
    const [rows] = await pool.query(sql, params);
    return rows.map(r => TemplateModel._fromRow(r));
  }

  static async countDocuments(queryObj = {}) {
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM templates');
    return rows[0].count;
  }

  static async updateMany(where = {}, updateData = {}) {
    let sql = 'UPDATE templates SET ';
    const sets = [];
    const params = [];
    if (updateData.active !== undefined) {
      sets.push('active = ?');
      params.push(updateData.active ? 1 : 0);
    }
    if (updateData.isDefault !== undefined) {
      sets.push('is_default = ?');
      params.push(updateData.isDefault ? 1 : 0);
    }
    if (sets.length === 0) return;
    sql += sets.join(', ') + ' WHERE 1=1';
    await pool.query(sql, params);
  }

  static async create(data) {
    const template = new TemplateModel(data);
    await template.save();
    return template;
  }

  async save() {
    this.updatedAt = new Date();
    await pool.query(
      `INSERT INTO templates (
        id, template_id, name, name_ar, description,
        active, is_default, version, rules, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        name_ar = VALUES(name_ar),
        description = VALUES(description),
        active = VALUES(active),
        is_default = VALUES(is_default),
        version = VALUES(version),
        rules = VALUES(rules),
        updated_at = VALUES(updated_at)`,
      [
        this.id,
        this.templateId,
        this.name,
        this.nameAr,
        this.description,
        this.active ? 1 : 0,
        this.isDefault ? 1 : 0,
        this.version,
        JSON.stringify(this.rules || {}),
        this.createdAt,
        this.updatedAt
      ]
    );
    return this;
  }

  static async findByIdAndUpdate(id, updateData, options = {}) {
    const template = await TemplateModel.findById(id);
    if (!template) return null;
    Object.assign(template, updateData);
    await template.save();
    return template;
  }

  static async findByIdAndDelete(id) {
    const template = await TemplateModel.findById(id);
    if (!template) return null;
    await pool.query('DELETE FROM templates WHERE id = ? OR template_id = ?', [id, id]);
    return template;
  }

  toJSON() {
    return {
      _id: this.id,
      id: this.id,
      templateId: this.templateId,
      name: this.name,
      nameAr: this.nameAr,
      description: this.description,
      active: this.active,
      isDefault: this.isDefault,
      version: this.version,
      rules: this.rules,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = TemplateModel;
