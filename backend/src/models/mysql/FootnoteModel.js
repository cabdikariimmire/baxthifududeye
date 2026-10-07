const crypto = require('crypto');
const { pool } = require('../../config/database');

class FootnoteModel {
  constructor(data = {}) {
    // The schema has one stable primary key for a footnote. Preserve an
    // explicitly supplied footnoteId in that key so a reload returns the
    // same logical footnote instead of exposing a newly generated UUID.
    const stableId = data.footnoteId || data.id || data._id || crypto.randomUUID();
    this._id = stableId;
    this.id = this._id;
    this.footnoteId = data.footnoteId || data.id || data._id || stableId;
    this.topicId = data.topic_id || data.topicId || '';
    this.researchId = data.research_id || data.researchId || '';
    this.number = parseInt(data.number || 1, 10);
    this.marker = data.marker || `(${this.number})`;
    this.text = data.text || '';
    this.sortOrder = parseInt(data.sort_order !== undefined ? data.sort_order : (data.sortOrder || 0), 10);
    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new FootnoteModel(row);
  }

  static async findByResearch(researchId) {
    const [rows] = await pool.query(
      'SELECT * FROM footnotes WHERE research_id = ? ORDER BY sort_order ASC, number ASC',
      [researchId]
    );
    return rows.map(r => FootnoteModel._fromRow(r));
  }

  static async findByTopic(topicId) {
    const [rows] = await pool.query(
      'SELECT * FROM footnotes WHERE topic_id = ? ORDER BY sort_order ASC, number ASC',
      [topicId]
    );
    return rows.map(r => FootnoteModel._fromRow(r));
  }

  static async deleteByResearch(researchId) {
    await pool.query('DELETE FROM footnotes WHERE research_id = ?', [researchId]);
  }

  static async deleteByTopic(topicId) {
    await pool.query('DELETE FROM footnotes WHERE topic_id = ?', [topicId]);
  }

  async save() {
    await pool.query(
      `INSERT INTO footnotes (id, topic_id, research_id, number, marker, text, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         number = VALUES(number),
         marker = VALUES(marker),
         text = VALUES(text),
         sort_order = VALUES(sort_order)`,
      [
        this.id,
        this.topicId,
        this.researchId,
        this.number,
        this.marker,
        this.text,
        this.sortOrder,
        this.createdAt
      ]
    );
    return this;
  }
}

module.exports = FootnoteModel;
