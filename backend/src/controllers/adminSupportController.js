const KnowledgeEntry = require('../models/KnowledgeEntry');
const SupportConversation = require('../models/SupportConversation');
const { sendNotificationEmail } = require('../services/email/emailService');
const config = require('../config/env');

// ==========================================
// 1. KNOWLEDGE BASE CONTROLLER
// ==========================================

/**
 * GET /api/admin/knowledge
 * List knowledge base entries with optional filtering & pagination
 */
exports.listKnowledge = async (req, res, next) => {
  try {
    const { category, search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (category) query.category = category;
    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { question: { $regex: q, $options: 'i' } },
        { answer: { $regex: q, $options: 'i' } },
        { keywords: { $in: [new RegExp(q, 'i')] } }
      ];
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const [entries, total] = await Promise.all([
      KnowledgeEntry.find(query).sort({ priority: -1, updatedAt: -1 }).skip(skip).limit(parseInt(limit, 10)),
      KnowledgeEntry.countDocuments(query)
    ]);

    return res.json({
      success: true,
      data: {
        entries,
        total,
        page: parseInt(page, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10))
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/admin/knowledge
 * Create a new knowledge base entry
 */
exports.createKnowledge = async (req, res, next) => {
  try {
    const {
      title,
      category = 'general',
      question,
      answer,
      keywords = [],
      relatedVideo = 'none',
      priority = 0,
      isActive = true
    } = req.body;

    if (!title || !question || !answer) {
      return res.status(400).json({
        success: false,
        message: 'العنوان والسؤال والإجابة حقول مطلوبة'
      });
    }

    const entry = await KnowledgeEntry.create({
      title: title.trim(),
      category,
      question: question.trim(),
      answer: answer.trim(),
      keywords: Array.isArray(keywords)
        ? keywords.map((k) => String(k).trim()).filter(Boolean)
        : String(keywords || '').split(',').map((k) => k.trim()).filter(Boolean),
      relatedVideo,
      priority: parseInt(priority || '0', 10),
      isActive: isActive !== false
    });

    return res.status(201).json({
      success: true,
      message: 'تمت إضافة المعرفة بنجاح',
      data: { entry }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/admin/knowledge/:id
 * Update an existing knowledge entry
 */
exports.updateKnowledge = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      title,
      category,
      question,
      answer,
      keywords,
      relatedVideo,
      priority,
      isActive
    } = req.body;

    const entry = await KnowledgeEntry.findById(id);
    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'بند المعرفة غير موجود'
      });
    }

    if (title !== undefined) entry.title = title.trim();
    if (category !== undefined) entry.category = category;
    if (question !== undefined) entry.question = question.trim();
    if (answer !== undefined) entry.answer = answer.trim();
    if (keywords !== undefined) {
      entry.keywords = Array.isArray(keywords)
        ? keywords.map((k) => String(k).trim()).filter(Boolean)
        : String(keywords || '').split(',').map((k) => k.trim()).filter(Boolean);
    }
    if (relatedVideo !== undefined) entry.relatedVideo = relatedVideo;
    if (priority !== undefined) entry.priority = parseInt(priority, 10);
    if (isActive !== undefined) entry.isActive = Boolean(isActive);

    await entry.save();

    return res.json({
      success: true,
      message: 'تم تحديث بند المعرفة بنجاح',
      data: { entry }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/admin/knowledge/:id
 * Delete a knowledge entry
 */
exports.deleteKnowledge = async (req, res, next) => {
  try {
    const { id } = req.params;
    const entry = await KnowledgeEntry.findByIdAndDelete(id);
    if (!entry) {
      return res.status(404).json({
        success: false,
        message: 'بند المعرفة غير موجود'
      });
    }

    return res.json({
      success: true,
      message: 'تم حذف بند المعرفة بنجاح'
    });
  } catch (err) {
    next(err);
  }
};

// ==========================================
// 2. SUPPORT CONVERSATIONS (HUMAN CHAT) CONTROLLER
// ==========================================

/**
 * GET /api/admin/support
 * List all support conversations with status tabs
 */
exports.listSupportConversations = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { userName: { $regex: q, $options: 'i' } },
        { userEmail: { $regex: q, $options: 'i' } },
        { currentStep: { $regex: q, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const [conversations, total, countWaiting, countOpen, countActive, countResolved] = await Promise.all([
      SupportConversation.find(query)
        .sort({ updatedAt: -1, lastMessageAt: -1 })
        .skip(skip)
        .limit(parseInt(limit, 10))
        .lean(),
      SupportConversation.countDocuments(query),
      SupportConversation.countDocuments({ status: 'waiting_admin' }),
      SupportConversation.countDocuments({ status: 'open' }),
      SupportConversation.countDocuments({ status: 'active' }),
      SupportConversation.countDocuments({ status: 'resolved' })
    ]);

    return res.json({
      success: true,
      data: {
        conversations,
        total,
        page: parseInt(page, 10),
        totalPages: Math.ceil(total / parseInt(limit, 10)),
        stats: {
          waiting: countWaiting,
          open: countOpen,
          active: countActive,
          resolved: countResolved
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/admin/support/:id
 * Retrieve specific conversation with full history
 */
exports.getSupportConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const conversation = await SupportConversation.findById(id).lean();
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'المحادثة غير موجودة'
      });
    }

    return res.json({
      success: true,
      data: { conversation }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/admin/support/:id/reply
 * Admin replies directly into user's chat, with optional email notification
 */
exports.replySupportConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { text, sendEmail = true } = req.body;
    const adminUser = req.user;

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'نص الرد مطلوب'
      });
    }

    const conversation = await SupportConversation.findById(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'المحادثة غير موجودة'
      });
    }

    const adminMsg = {
      sender: 'admin',
      senderName: adminUser?.name || 'فريق الدعم الأكاديمي',
      text: text.trim(),
      timestamp: new Date()
    };

    conversation.messages.push(adminMsg);
    conversation.status = 'active';
    conversation.lastMessageAt = new Date();
    conversation.lastMessagePreview = text.trim().slice(0, 100);
    await conversation.save();

    // Optionally notify user via email if userEmail is registered
    if (sendEmail && conversation.userEmail) {
      try {
        await sendNotificationEmail({
          to: conversation.userEmail,
          subject: 'رد جديد من إدارة منصة بحوثي الأكاديمية',
          title: 'رد من فريق الدعم الأكاديمي',
          preheader: 'قام فريق الإدارة بالرد على استفسارك في المنصة',
          bodyHtml: `
            <p>مرحباً <strong>${conversation.userName || 'عزيزي الباحث'}</strong>،</p>
            <p>قام فريق الدعم الأكاديمي بالرد على استفسارك المتعلق بـ (${conversation.currentStep || 'المنصة'}):</p>
            <div style="background-color: #f1f5f9; border-right: 4px solid #0F8F83; padding: 14px; border-radius: 8px; margin: 16px 0; font-size: 14px;">
              ${text.trim().replace(/\n/g, '<br>')}
            </div>
            <p>يمكنك أيضاً المتابعة المباشرة داخل المنصة من خلال نافذة المساعد الذكي في أي وقت.</p>
          `,
          actionUrl: config.frontendUrl,
          actionText: 'الدخول إلى المنصة ومتابعة المحادثة'
        });
      } catch (emailErr) {
        console.warn('[Support Reply] Failed to send user notification email:', emailErr.message);
      }
    }

    return res.json({
      success: true,
      message: 'تم إرسال الرد بنجاح',
      data: {
        conversation,
        sentMessage: adminMsg
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/admin/support/:id/status
 * Update conversation status (resolved, active, open)
 */
exports.updateSupportStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['open', 'waiting_admin', 'active', 'resolved'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'الحالة المحددة غير صحيحة'
      });
    }

    const conversation = await SupportConversation.findById(id);
    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'المحادثة غير موجودة'
      });
    }

    conversation.status = status;
    await conversation.save();

    return res.json({
      success: true,
      message: `تم تغيير حالة المحادثة إلى ${status}`,
      data: { conversation }
    });
  } catch (err) {
    next(err);
  }
};
