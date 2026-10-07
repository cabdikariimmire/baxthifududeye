/**
 * Rate Limit Configuration
 * ========================
 * Centralized configuration for all rate-limit policies.
 * Change values here — no need to touch individual route files.
 *
 * All windows are in milliseconds.
 */

const isTestEnv = process.env.NODE_ENV === 'test';

const RATE_LIMIT_CONFIG = {
  /**
   * Normal authenticated API operations
   * (autosave, navigation, research editing, preview, footnotes, structure)
   * Very generous — should never block legitimate usage.
   */
  normalApi: {
    windowMs: 15 * 60 * 1000,            // 15 minutes
    max: isTestEnv ? 10000 : 200,         // 200 req / 15 min per user (very generous)
    label: 'NORMAL_API'
  },

  /**
   * AI generation / analysis operations
   * (introduction generation, introduction analysis, reference generation, TOC generation)
   */
  ai: {
    windowMs: 15 * 60 * 1000,            // 15 minutes
    max: isTestEnv ? 1000 : 10,           // 10 AI requests / 15 min per user
    label: 'AI_OPERATION'
  },

  /**
   * Full-document AI generation (most expensive — sends large text to LLM)
   */
  aiFullDocument: {
    windowMs: 15 * 60 * 1000,            // 15 minutes
    max: isTestEnv ? 1000 : 3,            // 3 full-doc AI requests / 15 min per user
    label: 'AI_FULL_DOCUMENT'
  },

  /**
   * PDF generation (launches Chromium/Puppeteer — expensive)
   */
  pdf: {
    windowMs: 15 * 60 * 1000,            // 15 minutes
    max: isTestEnv ? 1000 : 5,            // 5 PDF generations / 15 min per user
    label: 'PDF_EXPORT'
  },

  /**
   * Auth operations (reuse existing values for reference)
   */
  auth: {
    windowMs: 15 * 60 * 1000,
    max: isTestEnv ? 1000 : 30,
    label: 'AUTH'
  }
};

module.exports = RATE_LIMIT_CONFIG;
