const crypto = require('crypto');
const { pool } = require('../../config/database');

class BorderModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.borderId = data.border_id !== undefined ? data.border_id : (data.borderId || this.id);
    this.name = data.name || '';
    this.nameAr = data.name_ar !== undefined ? data.name_ar : (data.nameAr || this.name);
    this.category = data.category || 'academic';
    this.accentColor = data.accent_color !== undefined ? data.accent_color : (data.accentColor || '#8B0000');
    this.svgPattern = data.svg_pattern !== undefined ? data.svg_pattern : (data.svgPattern || data.svg_data || data.svgData || '');
    this.previewSvg = data.preview_svg !== undefined ? data.preview_svg : (data.previewSvg || '');
    this.active = data.active !== undefined ? Boolean(data.active) : (data.is_active !== undefined ? Boolean(data.is_active) : true);
    this.isDefault = data.is_default !== undefined ? Boolean(data.is_default) : Boolean(data.isDefault);
    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
    this.updatedAt = data.updated_at ? new Date(data.updated_at) : (data.updatedAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new BorderModel(row);
  }

  static async findById(id) {
    const [rows] = await pool.query('SELECT * FROM borders WHERE id = ? OR border_id = ? LIMIT 1', [id, id]);
    return BorderModel._fromRow(rows[0]);
  }

  static async findOne(queryObj = {}) {
    let sql = 'SELECT * FROM borders WHERE 1=1';
    const params = [];
    if (queryObj.borderId || queryObj.border_id) {
      sql += ' AND (border_id = ? OR id = ?)';
      params.push(queryObj.borderId || queryObj.border_id, queryObj.borderId || queryObj.border_id);
    }
    sql += ' LIMIT 1';
    const [rows] = await pool.query(sql, params);
    return BorderModel._fromRow(rows[0]);
  }

  static async find(queryObj = {}) {
    let sql = 'SELECT * FROM borders WHERE 1=1';
    const params = [];
    if (queryObj.active !== undefined) {
      sql += ' AND active = ?';
      params.push(queryObj.active ? 1 : 0);
    }
    if (queryObj.category) {
      sql += ' AND category = ?';
      params.push(queryObj.category);
    }
    sql += ' ORDER BY created_at ASC';
    const [rows] = await pool.query(sql, params);
    return rows.map(r => BorderModel._fromRow(r));
  }

  static async countDocuments(queryObj = {}) {
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM borders');
    return rows[0].count;
  }

  static async create(data) {
    const border = new BorderModel(data);
    await border.save();
    return border;
  }

  static async insertMany(items = []) {
    const created = [];
    for (const item of items) {
      created.push(await BorderModel.create(item));
    }
    return created;
  }

  async save() {
    this.updatedAt = new Date();
    await pool.query(
      `INSERT INTO borders (
        id, border_id, name, name_ar, category, accent_color,
        svg_pattern, preview_svg, active, is_default, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        name_ar = VALUES(name_ar),
        category = VALUES(category),
        accent_color = VALUES(accent_color),
        svg_pattern = VALUES(svg_pattern),
        preview_svg = VALUES(preview_svg),
        active = VALUES(active),
        is_default = VALUES(is_default),
        updated_at = VALUES(updated_at)`,
      [
        this.id,
        this.borderId,
        this.name,
        this.nameAr,
        this.category,
        this.accentColor,
        this.svgPattern,
        this.previewSvg,
        this.active ? 1 : 0,
        this.isDefault ? 1 : 0,
        this.createdAt,
        this.updatedAt
      ]
    );
    return this;
  }

  static async findByIdAndUpdate(id, updateData, options = {}) {
    const border = await BorderModel.findById(id);
    if (!border) return null;
    Object.assign(border, updateData);
    await border.save();
    return border;
  }

  static async findByIdAndDelete(id) {
    const border = await BorderModel.findById(id);
    if (!border) return null;
    await pool.query('DELETE FROM borders WHERE id = ? OR border_id = ?', [id, id]);
    return border;
  }

  toJSON() {
    return {
      _id: this.id,
      id: this.id,
      borderId: this.borderId,
      name: this.name,
      nameAr: this.nameAr,
      category: this.category,
      accentColor: this.accentColor,
      svgPattern: this.svgPattern,
      previewSvg: this.previewSvg,
      active: this.active,
      isDefault: this.isDefault,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = BorderModel;
