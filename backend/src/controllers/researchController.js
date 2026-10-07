const Research = require('../models/Research');
const TopicModel = require('../models/mysql/TopicModel');
const ActivityLog = require('../models/ActivityLog');
const AIService = require('../services/ai/aiService');
const DocumentBuilder = require('../services/document/documentBuilder');
const { extractReferencesFromResearch } = require('../services/references/extractor');
const TOCBuilder = require('../services/toc/tocBuilder');
const PDFGenerator = require('../services/pdf/pdfGenerator');
const config = require('../config/env');
const {
  normalizeToSemanticTree,
  flattenSemanticTreeToTopics,
  parsePlanTextToSemanticTree
} = require('../services/document/academicHierarchy');
const {
  RESEARCH_FONTS,
  DEFAULT_FONT_ID,
  isValidFontId,
  normalizeFontId
} = require('../config/researchFonts');
const { calculateAcademicYears } = require('../utils/academicYear');

// 1. Create Research Project
const createResearch = async (req, res, next) => {
  try {
    const { title, borderId, templateId, fontFamily, cover } = req.body;
    const academicYears = calculateAcademicYears();
    const coverData = {
      country: 'جمهورية الصومال',
      university: 'جامعة هرمود',
      college: 'كلية الشريعة والقيادة',
      academicYear: academicYears.academicYear,
      gregorianYear: academicYears.gregorianYear,
      ...(cover || {})
    };

    const research = await Research.create({
      userId: req.user._id,
      title: title || coverData.title || '',
      borderId: borderId || 'none',
      templateId: templateId || 'template-default-a4',
      fontFamily: fontFamily ? normalizeFontId(fontFamily) : DEFAULT_FONT_ID,
      currentStep: 1,
      status: 'draft',
      cover: coverData
    });

    ActivityLog.record({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'research_created',
      targetId: String(research._id),
      details: `إنشاء بحث جديد: "${research.title || 'بدون عنوان'}"`
    });

    return res.status(201).json({
      success: true,
      message: 'تم إنشاء مشروع البحث بنجاح',
      data: { research }
    });
  } catch (err) {
    next(err);
  }
};

// 2. List User's Researches
const listResearches = async (req, res, next) => {
  try {
    const researches = await Research.find({ userId: req.user._id })
      .sort({ updatedAt: -1 })
      .select('title status currentStep borderId fontFamily cover updatedAt createdAt');

    return res.json({
      success: true,
      data: { researches }
    });
  } catch (err) {
    next(err);
  }
};

// 3. Get Single Research by ID
const getResearchById = async (req, res, next) => {
  try {
    const research = await Research.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!research) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'مشروع البحث غير موجود'
      });
    }

    return res.json({
      success: true,
      data: { research }
    });
  } catch (err) {
    next(err);
  }
};

// 4. Update Research (Progressive Saving)
const updateResearch = async (req, res, next) => {
  try {
    const allowedUpdates = [
      'title',
      'currentStep',
      'status',
      'borderId',
      'templateId',
      'fontFamily',
      'cover',
      'introduction',
      'structure',
      'topics',
      'conclusion',
      'references',
      'toc',
      'documentMetadata'
    ];

    const updates = {};
    Object.keys(req.body).forEach((key) => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    // A document model is derived data. Any edit to canonical research data
    // invalidates the stored TOC/page count so later Preview/PDF requests do
    // not reuse a model produced from older content.
    const canonicalContentChanged = [
      'cover', 'introduction', 'structure', 'topics', 'conclusion', 'references', 'borderId', 'fontFamily'
    ].some((key) => Object.prototype.hasOwnProperty.call(updates, key));
    if (canonicalContentChanged && !Object.prototype.hasOwnProperty.call(updates, 'toc')) {
      updates.toc = [];
      updates.documentMetadata = { totalPages: null, version: 1, lastExportedAt: null };
    }

    if (updates.fontFamily !== undefined) {
      if (!isValidFontId(updates.fontFamily)) {
        return res.status(400).json({
          success: false,
          code: 'INVALID_FONT',
          message: 'نوع الخط المحدد غير معتمد'
        });
      }
      updates.fontFamily = normalizeFontId(updates.fontFamily);
    }

    const research = await Research.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!research) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'مشروع البحث غير موجود'
      });
    }

    return res.json({
      success: true,
      message: 'تم حفظ التعديلات بنجاح',
      data: { research }
    });
  } catch (err) {
    next(err);
  }
};

// 5. Delete Research
const deleteResearch = async (req, res, next) => {
  try {
    const research = await Research.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!research) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'مشروع البحث غير موجود'
      });
    }

    return res.json({
      success: true,
      message: 'تم حذف مشروع البحث بنجاح'
    });
  } catch (err) {
    next(err);
  }
};

// 5.5. AI Generate Introduction & Plan tailored to research title & structure
const generateIntroduction = async (req, res, next) => {
  try {
    const research = await Research.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!research) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'مشروع البحث غير موجود'
      });
    }

    const { title, structure, mataleeb, topics } = req.body || {};

    const researchTitle = title || research.cover?.title || research.title || 'بحث علمي';
    const currentStructure = structure || research.structure || {};
    const currentMataleeb = mataleeb || research.structure?.detectedMataleeb || [];
    const currentTopics = topics || research.topics || [];

    const aiResult = await AIService.generateIntroduction({
      userId: req.user._id,
      researchId: research._id,
      title: researchTitle,
      structure: currentStructure,
      mataleeb: currentMataleeb,
      topics: currentTopics
    });

    // Update research introduction
    research.introduction.text = aiResult.fullText;
    if (aiResult.opening) {
      research.introduction.opening = aiResult.opening;
    }
    await research.save();

    return res.json({
      success: true,
      message: 'تمت صياغة المقدمة وخطة البحث بنجاح',
      data: {
        introduction: aiResult,
        research
      }
    });
  } catch (err) {
    next(err);
  }
};

// 6. AI Analyze Introduction
const analyzeIntroduction = async (req, res, next) => {
  try {
    const { text } = req.body;
    const research = await Research.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!research) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'مشروع البحث غير موجود'
      });
    }

    // Deterministic extraction is authoritative whenever the researcher has
    // written recognizable academic headings. AI is only a fallback for prose
    // that contains no usable explicit structure.
    const parsedTree = parsePlanTextToSemanticTree(text);
    let aiResult = { tree: [], mataleeb: [] };
    if (parsedTree.length === 0) {
      aiResult = await AIService.analyzeIntroduction({
        userId: req.user._id,
        researchId: research._id,
        text
      });
    }
    const aiTree = normalizeToSemanticTree(aiResult.tree || aiResult.mataleeb, { preserveTitles: true });
    const canonicalTree = parsedTree.length > 0 ? parsedTree : aiTree;
    research.introduction.text = text;
    research.structure.tree = canonicalTree;
    research.structure.detectedMataleeb = canonicalTree;
    research.structure.confirmed = false;
    research.currentStep = 3;
    research.status = 'structure_review';
    research.toc = [];
    research.documentMetadata = { ...(research.documentMetadata || {}), totalPages: null, lastExportedAt: null };
    await research.save();

    return res.json({
      success: true,
        message: `تم استخراج ${canonicalTree.length} عناصر رئيسية في خطة البحث بنجاح`,
      data: {
        analysis: {
          ...aiResult,
            tree: canonicalTree,
            mataleeb: canonicalTree
        },
        research
      }
    });
  } catch (err) {
    next(err);
  }
};

// 7. Confirm or Edit Structure
const updateStructure = async (req, res, next) => {
  try {
    const { tree, mataleeb, confirmed } = req.body;
    const research = await Research.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!research) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'مشروع البحث غير موجود'
      });
    }

    const normalizedTree = normalizeToSemanticTree(tree || mataleeb, { preserveTitles: true });
    research.structure.tree = normalizedTree;
    research.structure.detectedMataleeb = normalizedTree;
    research.structure.confirmed = confirmed !== undefined ? confirmed : true;

    // Initialize or sync topics array using flattenSemanticTreeToTopics
    const flattenedTopics = flattenSemanticTreeToTopics(normalizedTree);
    const existingTopicsMap = new Map();
    (research.topics || []).forEach((t) => {
      if (!t) return;
      if (t.structureNodeId) existingTopicsMap.set(String(t.structureNodeId), t);
      if (t.topicId) existingTopicsMap.set(String(t.topicId), t);
      if (t.id) existingTopicsMap.set(String(t.id), t);
      if (t._id) existingTopicsMap.set(String(t._id), t);
    });

    research.topics = flattenedTopics.map((t, idx) => {
      const topicId = t.topicId || `topic-${idx + 1}`;
      const existing =
        existingTopicsMap.get(String(topicId)) ||
        existingTopicsMap.get(String(t.structureNodeId)) ||
        (research.topics || []).find((et) => et.nodeType === t.nodeType && et.mabhathId === t.mabhathId && et.matlabOrder === t.matlabOrder);

      return {
        id: existing?.id || existing?._id || undefined,
        _id: existing?._id || existing?.id || undefined,
        topicId,
        structureNodeId: t.structureNodeId || topicId,
        nodeType: t.nodeType || 'matlab',
        order: idx + 1,
        h1Title: t.h1Title,
        mabhathId: t.mabhathId || null,
        mabhathTitle: t.mabhathTitle || null,
        mabhathOrder: t.mabhathOrder || null,
        matlabOrder: t.matlabOrder || idx + 1,
        status: existing?.status || 'incomplete',
        introPhrase: existing?.introPhrase !== undefined ? existing.introPhrase : (t.introPhrase || ''),
        branches: (t.branches || []).map((b, bIdx) => {
          const bId = (typeof b === 'object' && b.id) ? b.id : `branch-${topicId}-${bIdx + 1}`;
          const existingB = (existing?.branches || []).find((eb) => eb.id === bId || eb.order === (b.order || bIdx + 1));
          return {
            id: bId,
            type: 'branch',
            title: typeof b === 'string' ? b : b.title,
            rawTitle: typeof b === 'string' ? b : (b.rawTitle || b.title),
            order: b.order || bIdx + 1,
            parentId: topicId,
            rawContent: existingB?.rawContent || existingB?.content || b.rawContent || b.content || '',
            footnotes: existingB?.footnotes || b.footnotes || []
          };
        }),
        rawContent: existing?.rawContent || '',
        blocks: existing?.blocks && existing.blocks.length > 0
          ? existing.blocks.map((blk, bIdx) => (bIdx === 0 && (blk.type === 'h1' || blk.type === t.nodeType) ? { ...blk, text: t.h1Title } : blk))
          : [{ type: t.nodeType || 'matlab', text: t.h1Title }],
        footnotes: existing?.footnotes || []
      };
    });

    if (confirmed) {
      research.currentStep = 4;
      research.status = 'in_progress';
    }

    research.toc = [];
    research.documentMetadata = { ...(research.documentMetadata || {}), totalPages: null, lastExportedAt: null };

    await research.save();

    return res.json({
      success: true,
      message: 'تم تأكيد وحفظ هيكلية البحث بنجاح',
      data: { research, topics: research.topics }
    });
  } catch (err) {
    next(err);
  }
};


// 9. Save Topic Content & Footnotes
// Serialize autosaves per topic so a late request with older text cannot win.
const topicSaveQueues = new Map();

const saveTopic = async (req, res, next) => {
  const key = `${req.user?._id || 'anonymous'}:${req.params.id}:${req.params.topicId || req.body?.structureNodeId || req.body?.topicId || 'unknown'}`;
  const previous = topicSaveQueues.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => { release = resolve; });
  topicSaveQueues.set(key, current);
  await previous.catch(() => {});
  try {
    return await saveTopicUnsafe(req, res, next);
  } finally {
    release();
    if (topicSaveQueues.get(key) === current) topicSaveQueues.delete(key);
  }
};

const saveTopicUnsafe = async (req, res, next) => {
  try {
    const { id, topicId } = req.params;
    const { rawContent, blocks, footnotes, h1Title, status, nodeType, introPhrase, branches } = req.body;

    const research = await Research.findOne({ _id: id, userId: req.user._id });
    if (!research) {
      return res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'البحث غير موجود' });
    }

    const targetId = topicId || req.body.structureNodeId || req.body.topicId;
    let topicIndex = research.topics.findIndex(
      (t) =>
        t.topicId === targetId ||
        t.structureNodeId === targetId ||
        (t._id && t._id.toString() === targetId) ||
        (req.body.structureNodeId && (t.structureNodeId === req.body.structureNodeId || t.topicId === req.body.structureNodeId))
    );

    // Secondary fallback: Match by nodeType and title or order if available
    if (topicIndex === -1 && nodeType) {
      topicIndex = research.topics.findIndex(
        (t) =>
          t.nodeType === nodeType &&
          ((h1Title && (t.h1Title === h1Title || t.title === h1Title)) ||
            (req.body.order !== undefined && t.order === req.body.order))
      );
    }

    let topicRecord;
    if (topicIndex === -1) {
      topicRecord = new TopicModel({
        topicId: targetId,
        structureNodeId: targetId,
        researchId: research.id || research._id,
        nodeType: nodeType || 'matlab',
        introPhrase: introPhrase || '',
        order: research.topics.length + 1,
        h1Title: h1Title || `المطلب ${research.topics.length + 1}`,
        status: status || 'in_progress',
        rawContent: rawContent || '',
        blocks: blocks || [],
        footnotes: footnotes || [],
        branches: branches || []
      });
      research.topics.push(topicRecord);
    } else {
      topicRecord = research.topics[topicIndex];
      if (h1Title) topicRecord.h1Title = h1Title;
      if (nodeType) topicRecord.nodeType = nodeType;
      if (introPhrase !== undefined) topicRecord.introPhrase = introPhrase;
      if (status) topicRecord.status = status;
      if (rawContent !== undefined) topicRecord.rawContent = rawContent;
      if (blocks !== undefined) topicRecord.blocks = blocks;
      if (footnotes !== undefined) topicRecord.footnotes = footnotes;
      if (branches !== undefined) topicRecord.branches = branches;
      if (!topicRecord.structureNodeId) {
        topicRecord.structureNodeId = targetId;
      }
    }

    // Also synchronize to research.structure.tree node if it exists
    if (research.structure && Array.isArray(research.structure.tree)) {
      const updateTreeNode = (nodes) => {
        for (const n of nodes) {
          if (n.id === targetId || (req.body.structureNodeId && n.id === req.body.structureNodeId)) {
            if (introPhrase !== undefined) n.introPhrase = introPhrase;
            if (rawContent !== undefined) n.rawContent = rawContent;
            if (footnotes !== undefined) n.footnotes = footnotes;
            if (branches !== undefined) n.branches = branches;
            return true;
          }
          if (n.children && Array.isArray(n.children)) {
            if (updateTreeNode(n.children)) return true;
          }
        }
        return false;
      };
      updateTreeNode(research.structure.tree);
      research.markModified('structure.tree');
    }

    research.toc = [];
    research.documentMetadata = {
      ...(research.documentMetadata || {}),
      totalPages: null,
      lastExportedAt: null
    };

    // Persist the editable topic row independently of the research JSON row.
    // This avoids deleting/recreating every topic on each keystroke and keeps
    // stable topic/footnote ownership intact.
    await topicRecord.save();
    await research.save({ saveTopics: false });
    const freshResearch = await Research.findOne({ _id: id, userId: req.user._id });

    return res.json({
      success: true,
      message: 'تم حفظ القسم والهوامش بنجاح',
      data: { research: freshResearch || research }
    });
  } catch (err) {
    next(err);
  }
};

// 10. Auto Generate References from Footnotes
const generateReferences = async (req, res, next) => {
  try {
    const research = await Research.findOne({ _id: req.params.id, userId: req.user._id });
    if (!research) {
      return res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'البحث غير موجود' });
    }

    const references = await extractReferencesFromResearch(research, req.user._id);
    const updatedResearch = await Research.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      {
        $set: {
          references,
          currentStep: 7,
          toc: [],
          documentMetadata: { ...(research.documentMetadata || {}), totalPages: null, lastExportedAt: null }
        }
      },
      { new: true }
    );

    return res.json({
      success: true,
      message: `تم استخراج ${references.length} مصادر ومراجع بنجاح مع إزالة أرقام الأجزاء والصفحات`,
      data: {
        references,
        research: updatedResearch
      }
    });
  } catch (err) {
    next(err);
  }
};

// 11. Generate TOC & Paginate
const generateTOC = async (req, res, next) => {
  try {
    const research = await Research.findOne({ _id: req.params.id, userId: req.user._id });
    if (!research) {
      return res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'البحث غير موجود' });
    }

    const isForce = req.query.force === 'true' || req.body?.force === true;

    const documentModel = DocumentBuilder.buildDocument(research);
    const updatedResearch = await Research.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      {
        $set: {
          toc: documentModel.toc,
          'documentMetadata.totalPages': documentModel.totalPages,
          currentStep: 8
        }
      },
      { new: true }
    );

    if (!updatedResearch) {
      return res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'البحث غير موجود' });
    }

    return res.json({
      success: true,
      message: 'تم توليد فهرس الموضوعات وترقيم الصفحات النهائي بنجاح',
      data: {
        toc: documentModel.toc,
        totalPages: documentModel.totalPages,
        research: updatedResearch
      }
    });
  } catch (err) {
    next(err);
  }
};

// 12. Get Complete Document Preview Model
const getPreview = async (req, res, next) => {
  try {
    const research = await Research.findOne({ _id: req.params.id, userId: req.user._id });
    if (!research) {
      return res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'البحث غير موجود' });
    }

    const documentModel = DocumentBuilder.buildDocument(research);

    return res.json({
      success: true,
      data: {
        document: documentModel
      }
    });
  } catch (err) {
    next(err);
  }
};

// 13. Upload or remove University Logo
const uploadLogo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const research = await Research.findOne({ _id: id, userId: req.user._id });
    if (!research) {
      return res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'البحث غير موجود' });
    }

    if (req.body.action === 'remove') {
      research.cover.logoUrl = '';
      await research.save();
      return res.json({
        success: true,
        message: 'تمت إزالة الشعار بنجاح',
        data: { logoUrl: '', research }
      });
    }

    let logoUrl = '';
    if (req.file) {
      logoUrl = `/uploads/${req.file.filename}`;
    } else if (req.body.logoUrl) {
      logoUrl = req.body.logoUrl;
    }

    research.cover.logoUrl = logoUrl;
    await research.save();

    return res.json({
      success: true,
      message: 'تم حفظ وتحديث الشعار بنجاح',
      data: { logoUrl, research }
    });
  } catch (err) {
    next(err);
  }
};

// 14. AI Full Document Analysis
const analyzeFullDocument = async (req, res, next) => {
  try {
    const { text } = req.body;
    const { id } = req.params;

    if (!text || text.trim().length < 20) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_INPUT',
        message: 'يرجى إدخال نص البحث كاملاً للتحليل'
      });
    }

    const research = await Research.findOne({ _id: id, userId: req.user._id });
    if (!research) {
      return res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'البحث غير موجود' });
    }

    const analysis = await AIService.analyzeFullDocument({
      userId: req.user._id,
      researchId: research._id,
      text
    });

    return res.json({
      success: true,
      message: 'تم تحليل المستند الكامل بنجاح',
      data: { analysis }
    });
  } catch (err) {
    next(err);
  }
};

// 15. Apply Approved Full Document Structure
const applyFullDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { analysis } = req.body;

    if (!analysis) {
      return res.status(400).json({ success: false, message: 'بيانات التحليل مطلوبة' });
    }

    const research = await Research.findOne({ _id: id, userId: req.user._id });
    if (!research) {
      return res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'البحث غير موجود' });
    }

    if (analysis.title) research.title = analysis.title;
    if (analysis.cover) {
      research.cover = {
        ...research.cover.toObject(),
        ...analysis.cover
      };
    }
    if (analysis.introduction) {
      research.introduction = {
        opening: analysis.introduction.opening || research.introduction.opening,
        text: analysis.introduction.text || '',
        planSummary: analysis.introduction.planSummary || ''
      };
    }
    if (analysis.mataleeb && Array.isArray(analysis.mataleeb)) {
      research.structure.detectedMataleeb = analysis.mataleeb.map((m, idx) => ({
        title: m.title,
        order: idx + 1,
        branches: m.branches || []
      }));
      research.structure.confirmed = true;

      research.topics = analysis.mataleeb.map((m, idx) => ({
        topicId: `topic-${idx + 1}`,
        order: idx + 1,
        h1Title: m.title,
        branches: m.branches || [],
        rawContent: m.rawContent || '',
        blocks:
          m.blocks && m.blocks.length > 0
            ? m.blocks
            : [
                { type: 'h1', text: m.title },
                { type: 'paragraph', text: m.rawContent || '' }
              ],
        footnotes: (m.footnotes || []).map((fn, fIdx) => ({
          footnoteId: `fn-${idx + 1}-${fIdx + 1}`,
          number: fIdx + 1,
          marker: `(${fIdx + 1})`,
          text: fn.text
        })),
        status: 'complete'
      }));
    }
    if (analysis.conclusion) {
      research.conclusion = {
        title: analysis.conclusion.title || 'الخاتمة',
        text: analysis.conclusion.text || '',
        points: analysis.conclusion.points || []
      };
    }
    if (analysis.references && Array.isArray(analysis.references)) {
      research.references = analysis.references.map((r, idx) => ({
        order: idx + 1,
        book: r.book,
        author: r.author || '',
        publisher: r.publisher || '',
        city: r.city || '',
        edition: r.edition || '',
        year: r.year || '',
        rawFootnote: r.rawFootnote || ''
      }));
    }

    // Build paginated document to calculate TOC
    const docModel = DocumentBuilder.buildDocument(research);
    research.toc = docModel.toc;
    research.documentMetadata.totalPages = docModel.totalPages;
    research.currentStep = 9;
    research.status = 'ready';

    await research.save();

    return res.json({
      success: true,
      message: 'تم اعتماد وتطبيق نتائج التحليل الذكي على نموذج البحث بنجاح',
      data: { research, document: docModel }
    });
  } catch (err) {
    next(err);
  }
};

// 16. Export PDF (Strictly PDF-Only, Accepts Incomplete Research Gracefully)
const exportPDF = async (req, res, next) => {
  try {
    const research = await Research.findOne({ _id: req.params.id, userId: req.user._id });
    if (!research) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'مشروع البحث غير موجود أو لا تملك صلاحية الوصول إليه'
      });
    }

    // Always accept the user's choice even if research is incomplete!
    const safeTitle = (research.title || research.cover?.title || research.topic?.title || 'بحث أكاديمي').trim();
    research.title = safeTitle;
    if (!research.cover) research.cover = {};
    if (!research.cover.title) research.cover.title = safeTitle;

    research.status = 'exported';
    research.documentMetadata = research.documentMetadata || {};
    research.documentMetadata.lastExportedAt = new Date();
    await research.save().catch((e) => console.warn('[PDF Export save error]:', e.message));

    ActivityLog.record({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'pdf_exported',
      targetId: String(research._id),
      details: `تصدير ملف PDF للبحث: "${safeTitle}"`
    });

    // Attempt server-side Puppeteer generation if environment supports headless Chrome
    let pdfBuffer = null;
    try {
      pdfBuffer = await PDFGenerator.generatePDF(research);
    } catch (pdfErr) {
      console.warn('[PDFGenerator: headless chrome unavailable or failed, switching to direct print]:', pdfErr.message);
    }

    if (pdfBuffer && Buffer.isBuffer(pdfBuffer) && pdfBuffer.length > 1000) {
      const safeFilename = encodeURIComponent(safeTitle.replace(/\s+/g, '_'));
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="research_${research._id}.pdf"; filename*=UTF-8''${safeFilename}.pdf`);
      return res.send(pdfBuffer);
    }

    // Graceful fallback for shared hosting environments without GUI/Chromium libraries:
    // Returns 200 with direct print instructions
    return res.status(200).json({
      success: true,
      useDirectPrint: true,
      printUrl: `/api/researches/${research._id}/pdf/html?autoPrint=1`,
      title: safeTitle,
      message: 'تم تجهيز مستند البحث للطباعة والحفظ بصيغة PDF'
    });
  } catch (err) {
    console.error('[PDF Export Controller Error]:', err);
    return res.status(200).json({
      success: true,
      useDirectPrint: true,
      printUrl: `/api/researches/${req.params.id}/pdf/html?autoPrint=1`,
      message: 'تم تجهيز مستند البحث للطباعة والحفظ بصيغة PDF'
    });
  }
};

// 17. Get Printable HTML
const getPrintableHTML = async (req, res, next) => {
  try {
    const research = await Research.findOne({ _id: req.params.id, userId: req.user._id });
    if (!research) {
      return res.status(404).send('Research not found');
    }

    // Accept incomplete research gracefully
    research.title = (research.title || research.cover?.title || research.topic?.title || 'بحث أكاديمي').trim();
    if (!research.cover) research.cover = {};
    if (!research.cover.title) research.cover.title = research.title;

    const documentModel = DocumentBuilder.buildDocument(research);
    const html = PDFGenerator.buildDocumentHTML(documentModel);

    return res.send(html);
  } catch (err) {
    console.error('[getPrintableHTML Error]:', err);
    next(err);
  }
};

// 18. Get Available Research Fonts
const getResearchFonts = async (req, res, next) => {
  try {
    return res.json({
      success: true,
      data: {
        fonts: RESEARCH_FONTS,
        defaultFontId: DEFAULT_FONT_ID
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createResearch,
  listResearches,
  getResearchById,
  updateResearch,
  deleteResearch,
  generateIntroduction,
  analyzeIntroduction,
  updateStructure,
  saveTopic,
  generateReferences,
  generateTOC,
  getPreview,
  uploadLogo,
  analyzeFullDocument,
  applyFullDocument,
  exportPDF,
  getPrintableHTML,
  getResearchFonts
};

