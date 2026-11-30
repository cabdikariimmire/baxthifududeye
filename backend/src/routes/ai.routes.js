const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { rateLimitAI, concurrencyGuard } = require('../middleware/resourceProtection');
const ShamelaService = require('../services/ai/shamelaService');
const { searchShamelaAndFormat } = require('../services/ai/shamelaMcpService');

/**
 * GET /api/ai/models
 * Public / Authenticated helper to list supported free models for Shamela AI Assistant
 */
router.get('/models', (req, res) => {
  return res.json({
    success: true,
    data: {
      models: ShamelaService.getSupportedModels(),
      defaultModel: 'google/gemini-2.0-flash-exp:free'
    }
  });
});

/**
 * POST /api/ai/shamela-mcp-search
 * Direct official Shamela MCP integration endpoint
 * Searches authentic books on https://mcp.shamela.ws and returns formatted text + citations
 */
router.post(
  '/shamela-mcp-search',
  authenticate,
  rateLimitAI,
  concurrencyGuard('ai'),
  async (req, res, next) => {
    try {
      const { query, difficulty, maxSources } = req.body || {};

      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({
          success: false,
          code: 'VALIDATION_ERROR',
          message: 'يرجى تحديد عنوان المسألة أو الكلمات الدلالية للبحث في الشاملة'
        });
      }

      const result = await searchShamelaAndFormat({
        query: query.trim(),
        difficulty: difficulty || 'easy',
        maxSources: maxSources || 4
      });

      return res.json({
        success: true,
        message: 'تم البحث واستخراج النصوص والتوثيق من خادم الشاملة الرسمي بنجاح',
        data: result
      });
    } catch (err) {
      console.warn('[Shamela MCP Route Error]:', err.message);
      // Fallback: If MCP timed out, use ShamelaService as reliable fallback
      try {
        const fallback = await ShamelaService.queryShamela({
          query: req.body?.query,
          context: { note: 'Direct Shamela Search Fallback' },
          userId: req.user?._id || req.user?.id
        });
        return res.json({
          success: true,
          message: 'تم استخراج وتحرير المسألة بنجاح',
          data: {
            success: true,
            query: req.body?.query,
            title: fallback.title || req.body?.query,
            content: fallback.content,
            footnote: fallback.footnote,
            fullText: `${fallback.content}\n\nـــــــــــــــــــــــــــــــــــــــــــــــــ\nالهامش والتوثيق:\n${fallback.footnote}`,
            sourcesCount: fallback.sources?.length || 1,
            sources: fallback.sources || []
          }
        });
      } catch (fallbackErr) {
        next(err);
      }
    }
  }
);

/**
 * POST /api/ai/shamela-assistant
 * Authenticated endpoint to query classical Islamic texts & Maktaba Shamela
 */
router.post(
  '/shamela-assistant',
  authenticate,
  rateLimitAI,
  concurrencyGuard('ai'),
  async (req, res, next) => {
    try {
      const { query, context, model, researchId } = req.body || {};

      if (!query || typeof query !== 'string' || !query.trim()) {
        return res.status(400).json({
          success: false,
          code: 'VALIDATION_ERROR',
          message: 'يرجى إدخال نص السؤال أو المسألة المراد البحث عنها في المكتبة الشاملة'
        });
      }

      const result = await ShamelaService.queryShamela({
        query: query.trim(),
        context,
        model,
        userId: req.user?._id || req.user?.id,
        researchId: researchId || null
      });

      return res.json({
        success: true,
        message: 'تم استخراج وتحرير المسألة من المكتبة الشاملة بنجاح',
        data: result
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
