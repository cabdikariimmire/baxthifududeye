const crypto = require('crypto');
const { pool } = require('../../config/database');
const FootnoteModel = require('./FootnoteModel');

class TopicModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.researchId = data.research_id || data.researchId || '';
    this.topicId = data.topic_id || data.topicId || `top-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    this.h1Title = data.h1_title !== undefined ? data.h1_title : (data.h1Title || '');
    this.sortOrder = parseInt(data.sort_order !== undefined ? data.sort_order : (data.sortOrder !== undefined ? data.sortOrder : (data.order || 0)), 10);
    this.order = this.sortOrder;
    this.rawContent = data.raw_content !== undefined ? data.raw_content : (data.rawContent || '');
    
    // Parse blocks
    if (typeof data.blocks === 'string') {
      try {
        this.blocks = JSON.parse(data.blocks);
      } catch (e) {
        this.blocks = [];
      }
    } else {
      this.blocks = Array.isArray(data.blocks) ? data.blocks : [];
    }

    // Footnotes (attached or passed in)
    this.footnotes = Array.isArray(data.footnotes) ? data.footnotes : [];
    this.branches = Array.isArray(data.branches) ? data.branches : [];
    this.status = data.status || 'complete';
    // These fields are reconstructed from structure.tree on hydration unless
    // they are supplied by the current write operation.
    this.nodeType = data.nodeType || null;
    this.structureNodeId = data.structureNodeId || null;
    this.mabhathId = data.mabhathId || null;
    this.mabhathTitle = data.mabhathTitle || null;

    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
    this.updatedAt = data.updated_at ? new Date(data.updated_at) : (data.updatedAt || new Date());
  }

  static _fromRow(row, footnotes = []) {
    if (!row) return null;
    const topic = new TopicModel(row);
    topic.footnotes = footnotes.filter(fn => fn.topicId === topic.id || fn.topicId === topic.topicId);
    return topic;
  }

  static async findByResearch(researchId) {
    const [rows] = await pool.query(
      'SELECT * FROM topics WHERE research_id = ? ORDER BY sort_order ASC',
      [researchId]
    );
    const footnotes = await FootnoteModel.findByResearch(researchId);
    return rows.map(r => TopicModel._fromRow(r, footnotes));
  }

  async save() {
    this.updatedAt = new Date();
    await pool.query(
      `INSERT INTO topics (id, research_id, topic_id, h1_title, sort_order, raw_content, blocks, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         h1_title = VALUES(h1_title),
         sort_order = VALUES(sort_order),
         raw_content = VALUES(raw_content),
         blocks = VALUES(blocks),
         updated_at = VALUES(updated_at)`,
      [
        this.id,
        this.researchId,
        this.topicId,
        this.h1Title,
        this.sortOrder,
        this.rawContent,
        JSON.stringify(this.blocks || []),
        this.createdAt,
        this.updatedAt
      ]
    );

    // Always replace the topic's footnotes, including the empty case. This is
    // what makes deleting the final footnote durable after a refresh.
    await FootnoteModel.deleteByTopic(this.id);
    for (const fn of this.footnotes || []) {
      const fnModel = new FootnoteModel({
        ...fn,
        topicId: this.id,
        researchId: this.researchId
      });
      await fnModel.save();
    }

    return this;
  }

  static async deleteByResearch(researchId) {
    await pool.query('DELETE FROM topics WHERE research_id = ?', [researchId]);
  }
}

module.exports = TopicModel;
