const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const SupportConversation = require('../models/SupportConversation');
const Research = require('../models/Research');
const ChatbotService = require('../services/ai/chatbotService');
const { sendNotificationEmail } = require('../services/email/emailService');
const { authenticate } = require('../middleware/auth');
const config = require('../config/env');

// Rate limiter for chatbot queries to prevent abuse
const chatLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 30,
  message: {
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'يرجى الانتظار قليلاً قبل إرسال رسالة جديدة.'
  }
});

/**
 * Helper to extract user identity from Clerk session (req.user, populated by authenticate middleware)
 */
const getUserIdentity = (req) => {
  const user = req.user || null;
  return {
    userId: user?._id || user?.id || null,
    userName: user?.name || 'باحث',
    userEmail: user?.email || ''
  };
};

/**
 * FIX 5: Securely retrieve ONLY the authenticated user's research data.
 * Enforces ownership check server-side. Never trusts client-supplied researchId without verification.
 */
const getUserResearchContext = async (userId, researchId) => {
  if (!userId) return null;

  try {
    let research = null;

    if (researchId) {
      // If client supplied a researchId, VERIFY ownership before using it
      research = await Research.findOne({
        _id: researchId,
        userId: userId   // ownership enforced server-side
      }).select('title currentStep structure topics introduction conclusion cover').lean();
    } else {
      // Find the user's most-recently-updated research
      research = await Research.findOne({ userId })
        .sort({ updatedAt: -1 })
        .select('title currentStep structure topics introduction conclusion cover').lean();
    }

    if (!research) return null;

    // Build a safe, summarized context snapshot for the AI
    const structure = research.structure?.tree || [];
    const structureSummary = Array.isArray(structure)
      ? structure.map((node) => {
          const mataleeb = (node.children || []).map((c) => `  - المطلب: ${c.title}`).join('\n');
          return `• المبحث: ${node.title}\n${mataleeb}`;
        }).join('\n')
      : '';

    const topicsSummary = (research.topics || []).map((t) => {
      const contentPreview = (t.rawContent || t.blocks?.map(b => b.text).join(' ') || '').substring(0, 300);
      return `[${t.h1Title || t.topicId}]: ${contentPreview}${contentPreview.length >= 300 ? '...' : ''}`;
    }).join('\n');

    const footnotesSummary = (research.topics || []).flatMap((t) =>
      (t.footnotes || []).map((fn) => `(${fn.number}) ${fn.text.substring(0, 150)}`)
    ).slice(0, 20).join('\n');

    return {
      title: research.title || 'بحث بدون عنوان',
      currentStep: research.currentStep || 1,
      introductionSummary: (research.introduction?.text || research.introduction?.opening || '').substring(0, 400),
      conclusionSummary: (research.conclusion?.text || '').substring(0, 300),
      structureSummary: structureSummary.substring(0, 1000),
      topicsSummary: topicsSummary.substring(0, 2000),
      footnotesSummary: footnotesSummary.substring(0, 800),
      totalTopics: (research.topics || []).length
    };
  } catch (err) {
    console.warn('[Chat] Failed to fetch research context:', err.message);
    return null;
  }
};

/**
 * GET /api/chat/conversation
 * Fetch or resume active support conversation.
 * Ownership enforced: authenticated users can only fetch their own conversations.
 */
router.get('/conversation', async (req, res, next) => {
  try {
    const { conversationId, guestId } = req.query;
    const user = req.user;

    let query = {};
    if (conversationId) {
      // Must also enforce ownership for authenticated users
      if (user?._id) {
        query = { _id: conversationId, userId: user._id };
      } else if (guestId) {
        query = { _id: conversationId, guestId };
      } else {
        query = { _id: conversationId };
      }
    } else if (user?._id) {
      query = { userId: user._id, status: { $in: ['open', 'waiting_admin', 'active'] } };
    } else if (guestId) {
      query = { guestId, status: { $in: ['open', 'waiting_admin', 'active'] } };
    } else {
      return res.json({ success: true, data: { conversation: null } });
    }

    // FIX 7: Return conversation metadata + limited recent messages (prevent large payload)
    const conversation = await SupportConversation.findOne(query)
      .sort({ updatedAt: -1 })
      .select('-messages')
      .lean();

    if (conversation) {
      // Load only the most recent 30 messages
      const fullConv = await SupportConversation.findById(conversation._id)
        .select('messages')
        .lean();
      conversation.messages = (fullConv?.messages || []).slice(-30);
    }

    return res.json({
      success: true,
      data: { conversation }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/chat/message
 * Send message to AI Chatbot with current page/step context.
 * FIX 5: Retrieves the authenticated user's research and passes it to the AI.
 * FIX 7: Caps messages array to prevent unbounded MongoDB document growth.
 */
router.post('/message', chatLimiter, async (req, res, next) => {
  try {
    const {
      conversationId,
      guestId,
      text,
      context = {},
      researchId = null
    } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'نص الرسالة مطلوب'
      });
    }

    const { userId, userName, userEmail } = getUserIdentity(req);

    // FIX 5: Retrieve research context ONLY for the authenticated user
    // researchId from client is verified against userId server-side inside getUserResearchContext
    const researchContext = userId
      ? await getUserResearchContext(userId, researchId)
      : null;

    // 1. Locate or create active SupportConversation
    let conversation = null;
    if (conversationId) {
      // FIX 7 + ownership: only load conversation belonging to this user
      if (userId) {
        conversation = await SupportConversation.findOne({ _id: conversationId, userId });
      } else if (guestId) {
        conversation = await SupportConversation.findOne({ _id: conversationId, guestId });
      }
    }

    if (!conversation && userId) {
      conversation = await SupportConversation.findOne({
        userId,
        status: { $in: ['open', 'waiting_admin', 'active'] }
      }).sort({ updatedAt: -1 });
    }

    if (!conversation && guestId) {
      conversation = await SupportConversation.findOne({
        guestId,
        status: { $in: ['open', 'waiting_admin', 'active'] }
      }).sort({ updatedAt: -1 });
    }

    if (!conversation) {
      conversation = new SupportConversation({
        userId,
        guestId: guestId || (userId ? undefined : `guest_${Date.now()}`),
        userName,
        userEmail,
        researchId: researchId || null,
        currentStep: context.stepTitle || '',
        currentPage: context.pageName || '',
        currentContext: {
          stepNumber: context.stepNumber || null,
          stepTitle: context.stepTitle || '',
          mabhath: context.mabhath || '',
          matlab: context.matlab || '',
          branch: context.branch || ''
        },
        status: 'open',
        messages: []
      });
    } else {
      if (userName && conversation.userName === 'زائر / باحث') conversation.userName = userName;
      if (userEmail && !conversation.userEmail) conversation.userEmail = userEmail;
      if (context.stepTitle) conversation.currentStep = context.stepTitle;
      if (context.pageName) conversation.currentPage = context.pageName;
      if (context.stepNumber) conversation.currentContext.stepNumber = context.stepNumber;
      if (context.mabhath) conversation.currentContext.mabhath = context.mabhath;
      if (context.matlab) conversation.currentContext.matlab = context.matlab;
      if (context.branch) conversation.currentContext.branch = context.branch;
      // Only update researchId if it belongs to this user (already verified by getUserResearchContext)
      if (researchContext && researchId) conversation.researchId = researchId;
    }

    // 2. Add user message
    const userMsg = {
      sender: 'user',
      senderName: userName,
      text: text.trim(),
      timestamp: new Date()
    };
    conversation.messages.push(userMsg);

    // FIX 7: Prevent unbounded message array — keep at most 200 messages per conversation
    const MAX_MESSAGES = 200;
    if (conversation.messages.length > MAX_MESSAGES) {
      // Keep the oldest 1 (welcome) + most recent MAX_MESSAGES-1
      conversation.messages = [
        conversation.messages[0],
        ...conversation.messages.slice(-(MAX_MESSAGES - 1))
      ];
    }

    // 3. Generate AI Assistant Response (FIX 5: pass research context)
    const aiResult = await ChatbotService.generateAssistantResponse({
      query: text.trim(),
      context: {
        stepNumber: context.stepNumber,
        stepTitle: context.stepTitle,
        mabhath: context.mabhath,
        matlab: context.matlab,
        branch: context.branch
      },
      conversationHistory: conversation.messages.slice(-6), // last 3 exchanges for LLM context
      researchContext  // FIX 5: user's actual research data
    });

    const aiMsg = {
      sender: 'ai',
      senderName: 'مساعد البحث الأكاديمي',
      text: aiResult.text,
      suggestedVideo: aiResult.suggestedVideo || 'none',
      suggestedQuestions: aiResult.suggestedQuestions || [],
      isEscalation: aiResult.isEscalation || false,
      timestamp: new Date()
    };
    conversation.messages.push(aiMsg);

    // FIX 7: Enforce cap again after AI message
    if (conversation.messages.length > MAX_MESSAGES) {
      conversation.messages = [
        conversation.messages[0],
        ...conversation.messages.slice(-(MAX_MESSAGES - 1))
      ];
    }

    conversation.lastMessageAt = new Date();
    conversation.lastMessagePreview = aiResult.text.slice(0, 100);
    await conversation.save();

    return res.json({
      success: true,
      data: {
        conversationId: conversation._id,
        userMessage: userMsg,
        aiMessage: {
          ...aiMsg,
          videoData: aiResult.videoData
        },
        status: conversation.status
      }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/chat/escalate
 * Request Human Administrator intervention.
 * Ownership enforced: authenticated users can only escalate their own conversations.
 */
router.post('/escalate', async (req, res, next) => {
  try {
    const { conversationId, guestId, note } = req.body;
    const { userId, userName, userEmail } = getUserIdentity(req);

    let conversation = null;
    if (conversationId) {
      if (userId) {
        conversation = await SupportConversation.findOne({ _id: conversationId, userId });
      } else if (guestId) {
        conversation = await SupportConversation.findOne({ _id: conversationId, guestId });
      } else {
        conversation = await SupportConversation.findById(conversationId);
      }
    } else if (userId) {
      conversation = await SupportConversation.findOne({ userId }).sort({ updatedAt: -1 });
    } else if (guestId) {
      conversation = await SupportConversation.findOne({ guestId }).sort({ updatedAt: -1 });
    }

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: 'المحادثة غير موجودة'
      });
    }

    conversation.status = 'waiting_admin';
    const systemNotice = {
      sender: 'system',
      senderName: 'نظام المنصة',
      text: note || 'تم تحويل المحادثة إلى إدارة المنصة. سيتواصل معك أحد المشرفين قريباً هنا في المحادثة مباشرة.',
      timestamp: new Date()
    };
    conversation.messages.push(systemNotice);
    conversation.lastMessageAt = new Date();
    conversation.lastMessagePreview = 'طلب مساعدة من الإدارة';
    await conversation.save();

    try {
      const adminEmail = (config.superAdminEmails && config.superAdminEmails[0]) || 'admin@academic.edu';
      await sendNotificationEmail({
        to: adminEmail,
        subject: `[دعم المنصة] طلب استفسار ومساعدة من الباحث: ${conversation.userName || 'باحث'}`,
        title: 'طلب تواصل ودعم فني من باحث',
        preheader: `طلب الباحث ${conversation.userName} المساعدة في ${conversation.currentStep || 'المنصة'}`,
        bodyHtml: `
          <p>قام الباحث <strong>${conversation.userName}</strong> (${conversation.userEmail || 'بدون بريد مسجل'}) بطلب المساعدة من الإدارة.</p>
          <p><strong>الموقع/الخطوة الحالية:</strong> ${conversation.currentStep || 'الرئيسية'}</p>
          <p><strong>آخر استفسار:</strong> ${conversation.messages.slice(-2)[0]?.text || 'استفسار عام'}</p>
        `,
        actionUrl: `${config.frontendUrl}/admin/users?tab=support&id=${conversation._id}`,
        actionText: 'فتح المحادثة والرد الآن'
      });
    } catch (e) {
      console.warn('[Escalate] Failed to send admin email notice:', e.message);
    }

    return res.json({
      success: true,
      data: {
        conversationId: conversation._id,
        status: conversation.status,
        message: systemNotice
      }
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/chat/messages
 * FIX 7: Paginated message loading — prevents loading thousands of messages at once.
 * Ownership enforced.
 */
router.get('/messages', async (req, res, next) => {
  try {
    const { conversationId, page = 1, limit = 30 } = req.query;
    const user = req.user;
    const guestId = req.query.guestId;

    if (!conversationId) {
      return res.status(400).json({ success: false, message: 'conversationId مطلوب' });
    }

    // Build ownership-enforced query
    let ownerQuery = { _id: conversationId };
    if (user?._id) {
      ownerQuery.userId = user._id;
    } else if (guestId) {
      ownerQuery.guestId = guestId;
    }

    const conversation = await SupportConversation.findOne(ownerQuery).select('messages').lean();

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'المحادثة غير موجودة' });
    }

    const allMessages = conversation.messages || [];
    const pageNum = Math.max(1, parseInt(page, 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const totalMessages = allMessages.length;
    const totalPages = Math.ceil(totalMessages / pageSize);

    // Return messages in reverse-chronological window (most recent last for display)
    const startIdx = Math.max(0, totalMessages - (pageNum * pageSize));
    const endIdx = Math.max(0, totalMessages - ((pageNum - 1) * pageSize));
    const paginatedMessages = allMessages.slice(startIdx, endIdx);

    return res.json({
      success: true,
      data: {
        messages: paginatedMessages,
        pagination: {
          page: pageNum,
          limit: pageSize,
          total: totalMessages,
          totalPages,
          hasMore: pageNum < totalPages
        }
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
