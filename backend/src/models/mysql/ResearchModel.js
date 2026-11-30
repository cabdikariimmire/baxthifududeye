const crypto = require('crypto');
const { pool } = require('../../config/database');
const TopicModel = require('./TopicModel');
const FootnoteModel = require('./FootnoteModel');
const QueryBuilder = require('./QueryBuilder');

class ResearchModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.userId = data.user_id || data.userId || null;
    this.title = data.title || '';
    this.currentStep = parseInt(data.current_step !== undefined ? data.current_step : (data.currentStep || 1), 10);
    this.status = data.status || 'draft';
    this.templateId = data.template_id || data.templateId || 'template-default-a4';
    this.borderId = data.border_id || data.borderId || 'none';
    this.fontFamily = data.font_family || data.fontFamily || 'Amiri';
    this.fontSize = parseInt(data.font_size || data.fontSize || 16, 10);
    this.lineHeight = parseFloat(data.line_height || data.lineHeight || 1.8);

    // Cover
    if (typeof data.cover === 'string') {
      try {
        this.cover = JSON.parse(data.cover);
      } catch (e) {
        this.cover = {};
      }
    } else if (data.cover && typeof data.cover === 'object') {
      this.cover = { ...data.cover };
    } else {
      this.cover = {
        country: data.cover_country || 'جمهورية الصومال',
        university: data.cover_university || 'جامعة هرمود',
        college: data.cover_college || 'كلية الشريعة والقيادة',
        department: data.cover_department || '',
        subject: data.cover_subject || '',
        title: data.cover_title || this.title || '',
        studentName: data.cover_student_name || '',
        level: data.cover_level || '',
        supervisor: data.cover_supervisor || '',
        academicYear: data.cover_academic_year || '',
        gregorianYear: data.cover_gregorian_year || '',
        badgeColor: data.cover_badge_color || '#38761d',
        logoUrl: data.cover_logo || '',
        coverBorderId: data.cover_border_id || 'none'
      };
    }

    // Introduction
    if (typeof data.introduction === 'string') {
      try {
        this.introduction = JSON.parse(data.introduction);
      } catch (e) {
        this.introduction = { opening: '', text: '', planSummary: '' };
      }
    } else {
      this.introduction = data.introduction || { opening: '', text: '', planSummary: '' };
    }

    // Conclusion
    if (typeof data.conclusion === 'string') {
      try {
        this.conclusion = JSON.parse(data.conclusion);
      } catch (e) {
        this.conclusion = { title: 'الخاتمة', text: '', points: [] };
      }
    } else {
      this.conclusion = data.conclusion || { title: 'الخاتمة', text: '', points: [] };
    }

    // Structure
    if (typeof data.structure === 'string') {
      try {
        this.structure = JSON.parse(data.structure);
      } catch (e) {
        this.structure = { confirmed: false, tree: [], detectedMataleeb: [] };
      }
    } else {
      this.structure = data.structure || { confirmed: false, tree: [], detectedMataleeb: [] };
    }

    // References
    if (typeof data.references === 'string') {
      try {
        this.references = JSON.parse(data.references);
      } catch (e) {
        this.references = [];
      }
    } else {
      this.references = Array.isArray(data.references) ? data.references : [];
    }

    // TOC
    if (typeof data.toc === 'string') {
      try {
        this.toc = JSON.parse(data.toc);
      } catch (e) {
        this.toc = [];
      }
    } else {
      this.toc = Array.isArray(data.toc) ? data.toc : [];
    }

    // Document Metadata
    if (typeof data.document_metadata === 'string') {
      try {
        this.documentMetadata = JSON.parse(data.document_metadata);
      } catch (e) {
        this.documentMetadata = { totalPages: 1, version: 1, lastExportedAt: null };
      }
    } else {
      this.documentMetadata = data.documentMetadata || data.document_metadata || { totalPages: 1, version: 1, lastExportedAt: null };
    }

    // Topics list
    this.topics = Array.isArray(data.topics) ? data.topics : [];

    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
    this.updatedAt = data.updated_at ? new Date(data.updated_at) : (data.updatedAt || new Date());
  }

  static async _hydrate(row, options = {}) {
    if (!row) return null;
    const research = new ResearchModel(row);
    if (options.skipTopics) {
      research.topics = [];
      return research;
    }
    research.topics = await TopicModel.findByResearch(research.id);
    // Topic rows intentionally keep the editable body in their own table while
    // the canonical hierarchy lives in structure.tree. Reattach the structural
    // metadata here so every consumer receives the same document model after a
    // refresh/reopen.
    const tree = Array.isArray(research.structure?.tree) ? research.structure.tree : [];
    const flatten = (nodes, parent = null) => (nodes || []).flatMap((node) => {
      const current = { node, parent };
      return [current, ...flatten(node.children, node)];
    });
    const treeEntries = flatten(tree);
    research.topics = research.topics.map((topic) => {
      const entry = treeEntries.find(({ node, parent }) => {
        const nodeId = String(node.id || '');
        const nodeStructId = String(node.structureNodeId || '');
        const topId = String(topic.topicId || '');
        const topStructId = String(topic.structureNodeId || '');
        const compositeId = parent?.id ? `${parent.id}-${nodeId}` : nodeId;
        return (
          nodeId === topId ||
          nodeStructId === topId ||
          nodeId === topStructId ||
          compositeId === topId ||
          compositeId === topStructId
        );
      });
      if (!entry) return topic;
      const node = entry.node;
      const parent = entry.parent;
      const mabhath = node.type === 'mabhath' ? node : (parent?.type === 'mabhath' ? parent : null);
      const compositeId = parent?.id && !String(node.id || '').includes(String(parent.id))
        ? `${parent.id}-${node.id}`
        : (node.id || topic.topicId);

      topic.structureNodeId = compositeId;
      topic.topicId = compositeId;
      topic.nodeType = topic.nodeType || node.type || 'matlab';
      topic.mabhathId = topic.mabhathId || mabhath?.id || null;
      topic.mabhathTitle = topic.mabhathTitle || mabhath?.title || null;
      topic.branches = topic.branches?.length ? topic.branches : (node.children || []).filter((child) => child.type === 'branch');
      topic.introPhrase = topic.introPhrase || node.introPhrase || (mabhath?.introPhrase || '');
      return topic;
    });
    return research;
  }

  async save(options = {}) {
    this.updatedAt = new Date();
    const query = `
      INSERT INTO researches (
        id, user_id, title, current_step, status,
        template_id, border_id, font_family, font_size, line_height,
        cover, cover_country, cover_university, cover_college, cover_department,
        cover_subject, cover_student_name, cover_level, cover_supervisor,
        cover_academic_year, cover_gregorian_year, cover_badge_color, cover_logo, cover_border_id,
        introduction, conclusion, structure, \`references\`, toc, document_metadata,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        user_id = VALUES(user_id),
        title = VALUES(title),
        current_step = VALUES(current_step),
        status = VALUES(status),
        template_id = VALUES(template_id),
        border_id = VALUES(border_id),
        font_family = VALUES(font_family),
        font_size = VALUES(font_size),
        line_height = VALUES(line_height),
        cover = VALUES(cover),
        cover_country = VALUES(cover_country),
        cover_university = VALUES(cover_university),
        cover_college = VALUES(cover_college),
        cover_department = VALUES(cover_department),
        cover_subject = VALUES(cover_subject),
        cover_student_name = VALUES(cover_student_name),
        cover_level = VALUES(cover_level),
        cover_supervisor = VALUES(cover_supervisor),
        cover_academic_year = VALUES(cover_academic_year),
        cover_gregorian_year = VALUES(cover_gregorian_year),
        cover_badge_color = VALUES(cover_badge_color),
        cover_logo = VALUES(cover_logo),
        cover_border_id = VALUES(cover_border_id),
        introduction = VALUES(introduction),
        conclusion = VALUES(conclusion),
        structure = VALUES(structure),
        \`references\` = VALUES(\`references\`),
        toc = VALUES(toc),
        document_metadata = VALUES(document_metadata),
        updated_at = VALUES(updated_at)
    `;

    const c = this.cover || {};
    await pool.query(query, [
      this.id,
      this.userId,
      this.title,
      this.currentStep,
      this.status,
      this.templateId,
      this.borderId,
      this.fontFamily,
      this.fontSize,
      this.lineHeight,
      JSON.stringify(c),
      c.country || null,
      c.university || null,
      c.college || null,
      c.department || null,
      c.subject || null,
      c.studentName || null,
      c.level || null,
      c.supervisor || null,
      c.academicYear || null,
      c.gregorianYear || null,
      c.badgeColor || '#38761d',
      c.logoUrl || null,
      c.coverBorderId || this.borderId || 'none',
      JSON.stringify(this.introduction || {}),
      JSON.stringify(this.conclusion || {}),
      JSON.stringify(this.structure || {}),
      JSON.stringify(this.references || []),
      JSON.stringify(this.toc || []),
      JSON.stringify(this.documentMetadata || {}),
      this.createdAt,
      this.updatedAt
    ]);

    // Topic rows are persisted separately. Callers that only update a JSON
    // research field must never rewrite/delete all topics as a side effect.
    if (options.saveTopics !== false && this.topics && this.topics.length > 0) {
      await TopicModel.deleteByResearch(this.id);
      await FootnoteModel.deleteByResearch(this.id);

      for (let i = 0; i < this.topics.length; i++) {
        const top = this.topics[i];
        const topicModel = new TopicModel({
          ...top,
          researchId: this.id,
          sortOrder: top.sortOrder !== undefined ? top.sortOrder : i,
          blocks: top.blocks || [],
          footnotes: top.footnotes || []
        });
        await topicModel.save();
      }
    }

    return this;
  }

  toJSON() {
    return {
      _id: this.id,
      id: this.id,
      userId: this.userId,
      title: this.title,
      currentStep: this.currentStep,
      status: this.status,
      templateId: this.templateId,
      borderId: this.borderId,
      fontFamily: this.fontFamily,
      cover: this.cover,
      introduction: this.introduction,
      structure: this.structure,
      topics: this.topics,
      conclusion: this.conclusion,
      references: this.references,
      toc: this.toc,
      documentMetadata: this.documentMetadata,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }

  static findById(id) {
    if (!id) {
      return new QueryBuilder(ResearchModel, { tableName: 'researches', where: { id: '__none__' }, isSingle: true });
    }
    return new QueryBuilder(ResearchModel, { tableName: 'researches', where: { id }, isSingle: true });
  }

  static findOne(queryObj = {}) {
    return new QueryBuilder(ResearchModel, { tableName: 'researches', where: queryObj, isSingle: true });
  }

  static find(queryObj = {}) {
    return new QueryBuilder(ResearchModel, { tableName: 'researches', where: queryObj, isSingle: false });
  }

  static async countDocuments(queryObj = {}) {
    const qb = new QueryBuilder(ResearchModel, { tableName: 'researches', where: queryObj });
    return qb.count();
  }

  static async aggregate(pipeline = []) {
    try {
      const matchStage = pipeline.find(s => s.$match);
      const groupStage = pipeline.find(s => s.$group);
      if (groupStage && groupStage._id === '$userId') {
        let sql = 'SELECT user_id as _id, COUNT(*) as count FROM researches';
        const params = [];
        if (matchStage && matchStage.$match && matchStage.$match.userId) {
          const userCondition = matchStage.$match.userId;
          if (userCondition.$in && Array.isArray(userCondition.$in)) {
            const placeholders = userCondition.$in.map(() => '?').join(',');
            sql += ` WHERE user_id IN (${placeholders})`;
            params.push(...userCondition.$in);
          } else {
            sql += ' WHERE user_id = ?';
            params.push(userCondition);
          }
        }
        sql += ' GROUP BY user_id';
        const [rows] = await pool.query(sql, params);
        return rows;
      }
      return [];
    } catch (_) {
      return [];
    }
  }

  static async distinct(field, query = {}) {
    let col = 'cover_university';
    if (field === 'cover.university' || field === 'cover_university') {
      col = 'cover_university';
    } else if (field === 'status') {
      col = 'status';
    } else {
      col = field.replace(/\./g, '_');
    }

    try {
      const sql = `SELECT DISTINCT ${col} FROM researches WHERE ${col} IS NOT NULL AND ${col} != ''`;
      const [rows] = await pool.query(sql);
      return rows.map(r => r[col]).filter(Boolean);
    } catch (err) {
      return [];
    }
  }

  static async create(data) {
    const research = new ResearchModel(data);
    await research.save();
    return research;
  }

  static async findByIdAndUpdate(id, updateData, options = {}) {
    const research = await ResearchModel.findById(id);
    if (!research) return null;

    Object.assign(research, updateData);
    if (updateData.userId !== undefined) research.userId = updateData.userId;
    if (updateData.currentStep !== undefined) research.currentStep = updateData.currentStep;
    if (updateData.templateId !== undefined) research.templateId = updateData.templateId;
    if (updateData.borderId !== undefined) research.borderId = updateData.borderId;

    await research.save({ saveTopics: Array.isArray(updateData.topics) });
    return research;
  }

  static _applyUpdate(research, update = {}) {
    const set = update.$set || update;
    const setPath = (target, path, value) => {
      const parts = path.split('.');
      let cursor = target;
      for (let i = 0; i < parts.length - 1; i += 1) {
        if (!cursor[parts[i]] || typeof cursor[parts[i]] !== 'object') cursor[parts[i]] = {};
        cursor = cursor[parts[i]];
      }
      cursor[parts[parts.length - 1]] = value;
    };

    Object.entries(set || {}).forEach(([key, value]) => {
      if (key.includes('.')) setPath(research, key, value);
      else research[key] = value;
    });
    return research;
  }

  static async findOneAndUpdate(queryObj = {}, update = {}, options = {}) {
    const research = await ResearchModel.findOne(queryObj);
    if (!research) return null;
    ResearchModel._applyUpdate(research, update);
    await research.save({ saveTopics: Array.isArray((update.$set || update).topics) });
    return options.new === false ? research : research;
  }

  static async findOneAndDelete(queryObj = {}) {
    const research = await ResearchModel.findOne(queryObj);
    if (!research) return null;
    return ResearchModel.findByIdAndDelete(research.id);
  }

  // Kept for compatibility with the former document model API. JSON fields
  // are plain objects in the MySQL adapter and do not need dirty tracking.
  markModified() {}

  static async findByIdAndDelete(id) {
    const research = await ResearchModel.findById(id);
    if (!research) return null;
    await TopicModel.deleteByResearch(id);
    await FootnoteModel.deleteByResearch(id);
    await pool.query('DELETE FROM researches WHERE id = ?', [id]);
    return research;
  }

  static async deleteOne(queryObj = {}) {
    const research = await ResearchModel.findOne(queryObj);
    if (!research) return { deletedCount: 0 };
    await ResearchModel.findByIdAndDelete(research.id);
    return { deletedCount: 1 };
  }

  static async deleteMany(queryObj = {}) {
    const items = await ResearchModel.find(queryObj);
    for (const item of items) {
      await ResearchModel.findByIdAndDelete(item.id);
    }
    return { deletedCount: items.length };
  }
}

module.exports = ResearchModel;
