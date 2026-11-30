const fs = require('fs');
const path = require('path');
const Research = require('../models/Research');
const ActivityLog = require('../models/ActivityLog');
const AIService = require('../services/ai/aiService');
const DocumentBuilder = require('../services/document/documentBuilder');
const { extractReferencesFromResearch } = require('../services/references/extractor');
const TOCBuilder = require('../services/toc/tocBuilder');
const PDFGenerator = require('../services/pdf/pdfGenerator');
const pdfCacheService = require('../services/pdf/pdfCacheService');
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

function saveBase64ImageToUploads(base64Str) {
  if (!base64Str || typeof base64Str !== 'string' || !base64Str.startsWith('data:image/')) {
    return null;
  }
  try {
    const matches = base64Str.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
    if (!matches) return null;
    const rawExt = matches[1].toLowerCase();
    const ext = rawExt === 'jpeg' ? '.jpg' : rawExt === 'svg+xml' ? '.svg' : `.${rawExt}`;
    const buffer = Buffer.from(matches[2], 'base64');
    const filename = `logo-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    if (!fs.existsSync(config.uploadDir)) {
      fs.mkdirSync(config.uploadDir, { recursive: true });
    }
    const fullPath = path.join(config.uploadDir, filename);
    fs.writeFileSync(fullPath, buffer);
    return `/api/uploads/${filename}`;
  } catch (err) {
    console.warn('[saveBase64ImageToUploads] Error:', err.message);
    return null;
  }
}

// In-flight project creation locks to prevent duplicate submissions on double-clicks
const userCreationLocks = new Map();

// 1. Create Research Project
const createResearch = async (req, res, next) => {
  const userIdStr = String(req.user?._id || req.user?.id || 'anonymous');

  // If user already has an active creation request in flight, reuse the promise
  if (userCreationLocks.has(userIdStr)) {
    try {
      const existing = await userCreationLocks.get(userIdStr);
      return res.status(200).json(existing);
    } catch (_) {}
  }

  const creationPromise = (async () => {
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

    if (coverData && typeof coverData.logoUrl === 'string' && coverData.logoUrl.startsWith('data:image/')) {
      const savedLogo = saveBase64ImageToUploads(coverData.logoUrl);
      if (savedLogo) {
        coverData.logoUrl = savedLogo;
        if (Array.isArray(coverData.coverLayout?.elements)) {
          coverData.coverLayout.elements = coverData.coverLayout.elements.map(el =>
            el.id === 'logo' ? { ...el, source: savedLogo } : el
          );
        }
      }
    }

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

    return {
      success: true,
      message: 'تم إنشاء مشروع البحث بنجاح',
      data: { research }
    };
  })();

  userCreationLocks.set(userIdStr, creationPromise);

  try {
    const responsePayload = await creationPromise;
    return res.status(201).json(responsePayload);
  } catch (err) {
    next(err);
  } finally {
    userCreationLocks.delete(userIdStr);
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

    if (updates.cover) {
      if (typeof updates.cover.logoUrl === 'string' && updates.cover.logoUrl.startsWith('data:image/')) {
        const savedLogo = saveBase64ImageToUploads(updates.cover.logoUrl);
        if (savedLogo) {
          updates.cover.logoUrl = savedLogo;
          if (Array.isArray(updates.cover.coverLayout?.elements)) {
            updates.cover.coverLayout.elements = updates.cover.coverLayout.elements.map(el =>
              el.id === 'logo' ? { ...el, source: savedLogo } : el
            );
          }
        }
      }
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

    // Invalidate cached PDF on content update
    pdfCacheService.invalidateCache(req.params.id);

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

    pdfCacheService.invalidateCache(req.params.id);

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
        _id: existing?._id || undefined,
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

    // Invalidate PDF cache on structure modification
    pdfCacheService.invalidateCache(req.params.id);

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
    const {
      rawContent,
      blocks,
      footnotes,
      h1Title,
      status,
      nodeType,
      introPhrase,
      branches,
      mabhathId,
      mabhathTitle,
      mabhathOrder,
      matlabOrder,
      order
    } = req.body;

    const research = await Research.findOne({ _id: id, userId: req.user._id });
    if (!research) {
      return res.status(404).json({ success: false, code: 'NOT_FOUND', message: 'البحث غير موجود' });
    }

    const targetId = topicId || req.body.structureNodeId || req.body.topicId;
    let topicIndex = research.topics.findIndex(
      (t) =>
        (t.topicId === targetId ||
          t.structureNodeId === targetId ||
          (t._id && t._id.toString() === targetId) ||
          (req.body.structureNodeId && (t.structureNodeId === req.body.structureNodeId || t.topicId === req.body.structureNodeId))) &&
        (!mabhathId || !t.mabhathId || String(t.mabhathId) === String(mabhathId))
    );

    // Secondary fallback: Match by nodeType and title or order ONLY within the same mabhath!
    if (topicIndex === -1 && nodeType) {
      topicIndex = research.topics.findIndex(
        (t) =>
          t.nodeType === nodeType &&
          (!mabhathId || !t.mabhathId || String(t.mabhathId) === String(mabhathId)) &&
          ((h1Title && (t.h1Title === h1Title || t.title === h1Title)) ||
            (matlabOrder !== undefined && t.matlabOrder === matlabOrder) ||
            (order !== undefined && t.order === order))
      );
    }

    if (topicIndex === -1) {
      research.topics.push({
        topicId: targetId,
        structureNodeId: targetId,
        nodeType: nodeType || 'matlab',
        introPhrase: introPhrase || '',
        order: order !== undefined ? order : research.topics.length + 1,
        mabhathId: mabhathId || null,
        mabhathTitle: mabhathTitle || null,
        mabhathOrder: mabhathOrder || null,
        matlabOrder: matlabOrder || null,
        h1Title: h1Title || `المطلب ${research.topics.length + 1}`,
        status: status || 'in_progress',
        rawContent: rawContent || '',
        blocks: blocks || [],
        footnotes: footnotes || [],
        branches: branches || []
      });
    } else {
      const topicRecord = research.topics[topicIndex];
      if (h1Title) topicRecord.h1Title = h1Title;
      if (nodeType) topicRecord.nodeType = nodeType;
      if (mabhathId) topicRecord.mabhathId = mabhathId;
      if (mabhathTitle) topicRecord.mabhathTitle = mabhathTitle;
      if (mabhathOrder) topicRecord.mabhathOrder = mabhathOrder;
      if (matlabOrder) topicRecord.matlabOrder = matlabOrder;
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

    research.markModified('topics');
    await research.save();

    // Invalidate PDF cache on topic text/footnote save
    pdfCacheService.invalidateCache(id);

    return res.json({
      success: true,
      message: 'تم حفظ القسم والهوامش بنجاح',
      data: { research }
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

    let documentModel;
    try {
      documentModel = DocumentBuilder.buildDocument(research);
    } catch (buildErr) {
      console.warn('[generateTOC] Standard build failed, falling back to algebraic pagination:', buildErr.message);
      documentModel = DocumentBuilder.buildDocument(research, { useBrowserMeasurement: false });
    }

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

    let documentModel;
    try {
      documentModel = DocumentBuilder.buildDocument(research);
    } catch (buildErr) {
      console.warn('[getPreview] Standard build failed, falling back to algebraic pagination:', buildErr.message);
      documentModel = DocumentBuilder.buildDocument(research, { useBrowserMeasurement: false });
    }

    // Pre-warm PDF cache in the background while the researcher reviews Step 8 Preview
    setImmediate(() => {
      if (!pdfCacheService.getCachedPDF(research)) {
        PDFGenerator.generatePDF(research, { documentModel }).catch(() => {});
      }
    });

    return res.json({
      success: true,
      data: {
        document: documentModel
      }
    });
  } catch (err) {
    console.error('[getPreview Error]:', err);
    next(err);
  }
};

// 13. Upload or remove University Logo
const uploadLogo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const isNewOrDraft = !id || id === 'new' || id === 'draft';

    if (req.body.action === 'remove') {
      if (!isNewOrDraft) {
        const research = await Research.findOne({ _id: id, userId: req.user._id });
        if (research) {
          if (!research.cover) research.cover = {};
          research.cover.logoUrl = '';
          if (Array.isArray(research.cover.coverLayout?.elements)) {
            research.cover.coverLayout.elements = research.cover.coverLayout.elements.map(el =>
              el.id === 'logo' ? { ...el, source: '' } : el
            );
          }
          await research.save();
          pdfCacheService.invalidateCache(id);
        }
      }
      return res.json({
        success: true,
        message: 'تمت إزالة الشعار واستعادة الشعار الافتراضي بنجاح',
        data: { logoUrl: '' }
      });
    }

    let logoUrl = '';
    if (req.file) {
      logoUrl = `/api/uploads/${req.file.filename}`;
    } else if (req.body.logoUrl) {
      if (typeof req.body.logoUrl === 'string' && req.body.logoUrl.startsWith('data:image/')) {
        const savedLogo = saveBase64ImageToUploads(req.body.logoUrl);
        logoUrl = savedLogo || req.body.logoUrl;
      } else {
        logoUrl = req.body.logoUrl;
      }
    }

    if (!logoUrl) {
      return res.status(400).json({
        success: false,
        message: 'لم يتم استلام أي ملف شعار'
      });
    }

    if (!isNewOrDraft) {
      const research = await Research.findOne({ _id: id, userId: req.user._id });
      if (research) {
        if (!research.cover) research.cover = {};
        research.cover.logoUrl = logoUrl;
        if (Array.isArray(research.cover.coverLayout?.elements)) {
          research.cover.coverLayout.elements = research.cover.coverLayout.elements.map(el =>
            el.id === 'logo' ? { ...el, source: logoUrl } : el
          );
        }
        await research.save();
        pdfCacheService.invalidateCache(id);
      }
    }

    return res.json({
      success: true,
      message: 'تم حفظ وتحديث الشعار بنجاح',
      data: { logoUrl }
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
        ...(research.cover?.toObject ? research.cover.toObject() : research.cover),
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

    // Invalidate PDF cache on full document AI application
    pdfCacheService.invalidateCache(req.params.id);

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

    const safeTitle = (research.title || research.cover?.title || research.topic?.title || 'بحث أكاديمي').trim();
    const safeFilename = encodeURIComponent(safeTitle.replace(/\s+/g, '_'));

    // Update export metadata asynchronously without mutating updatedAt or blocking PDF delivery
    if (typeof Research.updateOne === 'function') {
      Research.updateOne(
        { _id: research._id },
        {
          $set: {
            status: 'exported',
            title: safeTitle,
            'cover.title': research.cover?.title || safeTitle,
            'documentMetadata.lastExportedAt': new Date()
          }
        },
        { timestamps: false }
      ).catch((e) => console.warn('[PDF Export metadata update warning]:', e.message));
    }

    ActivityLog.record({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'pdf_exported',
      targetId: String(research._id),
      details: `تصدير ملف PDF للبحث: "${safeTitle}"`
    });

    // 1. FAST CACHE CHECK: If authentic PDF exists in cache, stream immediately (< 15ms)
    const cached = pdfCacheService.getCachedPDF(research);
    if (cached) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', cached.size);
      res.setHeader('ETag', `"${cached.hash}"`);
      res.setHeader('Cache-Control', 'private, no-transform, max-age=3600');
      res.setHeader('Content-Disposition', `attachment; filename="research_${research._id}.pdf"; filename*=UTF-8''${safeFilename}.pdf`);
      return fs.createReadStream(cached.filePath).pipe(res);
    }

    // Ensure in-memory title defaults match hash before generating
    research.title = safeTitle;
    if (!research.cover) research.cover = {};
    if (!research.cover.title) research.cover.title = safeTitle;

    // 2. Generate server-side with managed Puppeteer pool (caches result automatically)
    let pdfBuffer = null;
    try {
      pdfBuffer = await PDFGenerator.generatePDF(research);
    } catch (pdfErr) {
      console.warn('[PDFGenerator fast check failed, proceeding to direct client serving]:', pdfErr.message);
    }

    if (pdfBuffer && Buffer.isBuffer(pdfBuffer) && pdfBuffer.length > 1000) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Length', pdfBuffer.length);
      res.setHeader('Cache-Control', 'private, no-transform, max-age=3600');
      res.setHeader('Content-Disposition', `attachment; filename="research_${research._id}.pdf"; filename*=UTF-8''${safeFilename}.pdf`);
      return res.send(pdfBuffer);
    }

    return res.status(200).json({
      success: true,
      useClientGenerator: true,
      message: 'تم تجهيز المستند للتوليد المباشر'
    });
  } catch (err) {
    console.error('[PDF Export Controller Error]:', err);
    return res.status(200).json({
      success: true,
      useClientGenerator: true,
      message: 'تم تجهيز المستند للتوليد المباشر'
    });
  }
};

// 16.05. Pre-warm / Prepare PDF in Cache (lightweight JSON response, never returns PDF bytes)
const preparePDF = async (req, res, next) => {
  try {
    const research = await Research.findOne({ _id: req.params.id, userId: req.user._id });
    if (!research) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'مشروع البحث غير موجود'
      });
    }

    const existing = pdfCacheService.getCachedPDF(research);
    if (existing) {
      return res.json({
        success: true,
        data: { isCached: true, size: existing.size, hash: existing.hash }
      });
    }

    try {
      const buf = await PDFGenerator.generatePDF(research);
      return res.json({
        success: true,
        data: { isCached: !!(buf && buf.length > 1000), size: buf?.length || null }
      });
    } catch (_) {
      return res.json({
        success: true,
        data: { isCached: false }
      });
    }
  } catch (err) {
    next(err);
  }
};

// 16.1. Get PDF Status (checks if pre-generated cache is ready)
const getPDFStatus = async (req, res, next) => {
  try {
    const research = await Research.findOne({ _id: req.params.id, userId: req.user._id });
    if (!research) {
      return res.status(404).json({
        success: false,
        code: 'NOT_FOUND',
        message: 'مشروع البحث غير موجود أو لا تملك صلاحية الوصول إليه'
      });
    }

    const cached = pdfCacheService.getCachedPDF(research);
    return res.json({
      success: true,
      data: {
        isCached: !!cached,
        size: cached?.size || null,
        hash: cached?.hash || null,
        totalPages: research.documentMetadata?.totalPages || null,
        updatedAt: research.updatedAt
      }
    });
  } catch (err) {
    next(err);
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

    let documentModel;
    try {
      documentModel = DocumentBuilder.buildDocument(research);
    } catch (buildErr) {
      console.warn('[getPrintableHTML] Falling back to algebraic pagination:', buildErr.message);
      documentModel = DocumentBuilder.buildDocument(research, { useBrowserMeasurement: false });
    }

    const isDirectPrint = req.query.standalone === '1' ? false : (req.query.autoPrint === '1' || req.query.banner === '1');
    const html = PDFGenerator.buildDocumentHTML(documentModel, { isDirectPrint });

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

// 19. Al-Maktaba Al-Shamela AI Assistant Query
const queryShamela = async (req, res, next) => {
  try {
    const { query, context, model } = req.body || {};
    if (!query || typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        message: 'يرجى إدخال نص السؤال أو المسألة المراد البحث عنها في المكتبة الشاملة'
      });
    }

    const researchId = req.params?.id || req.body?.researchId || null;
    let enrichedContext = context;

    if (researchId && (!context || typeof context !== 'object' || !context.researchTitle)) {
      try {
        const research = await Research.findOne({
          _id: researchId,
          userId: req.user?._id
        });
        if (research) {
          enrichedContext = {
            researchTitle: research.cover?.title || research.title,
            ...(typeof context === 'object' ? context : { userContext: context })
          };
        }
      } catch (_) {
        // Fallback to provided context
      }
    }

    const result = await AIService.queryShamela({
      query: query.trim(),
      context: enrichedContext,
      model,
      userId: req.user?._id || req.user?.id,
      researchId
    });

    return res.json({
      success: true,
      message: 'تم استخراج وتحرير المسألة من المكتبة الشاملة بنجاح',
      data: result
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
  preparePDF,
  getPDFStatus,
  getPrintableHTML,
  getResearchFonts,
  queryShamela
};
