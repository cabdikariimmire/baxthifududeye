/**
 * Rate Limit Configuration
 * ========================
 * Centralized configuration for all rate-limit policies.
 * Includes dynamic adaptation for the 3-Month Trial period.
 *
 * All windows are in milliseconds.
 */

const { isTrialActive } = require('./trialConfig');

const isTestEnv = process.env.NODE_ENV === 'test';

const RATE_LIMIT_CONFIG = {
  /**
   * Normal authenticated API operations
   * (autosave, navigation, research editing, preview, footnotes, structure, TOC calculation)
   * High ceiling so legitimate users editing and navigating never get blocked.
   */
  normalApi: {
    windowMs: 15 * 60 * 1000,            // 15 minutes
    max: isTestEnv ? 20000 : 5000,        // 5,000 req / 15 min per authenticated user (never blocks active editing)
    label: 'NORMAL_API'
  },

  /**
   * Unauthenticated Guest API baseline
   * Protects public routes and anonymous browsing from bot scraping.
   */
  guestApi: {
    windowMs: 15 * 60 * 1000,            // 15 minutes
    max: isTestEnv ? 10000 : 500,         // 500 req / 15 min per IP
    label: 'GUEST_API'
  },

  /**
   * Research Creation operations (POST /api/researches)
   * During the 3-Month trial: unlimited total projects per user.
   * Window is short (1 minute) solely to prevent runaway script loops / accidental double-clicks.
   */
  researchCreation: {
    windowMs: 1 * 60 * 1000,             // 1 minute
    max: isTestEnv ? 1000 : 60,           // Up to 60 creations per minute per user (unlimited workflow)
    label: 'RESEARCH_CREATION'
  },

  /**
   * AI generation / analysis operations (actual LLM calls only)
   * (introduction generation, introduction analysis, full document AI)
   */
  ai: {
    windowMs: 15 * 60 * 1000,            // 15 minutes
    max: isTestEnv ? 1000 : 30,           // 30 AI requests / 15 min per user
    label: 'AI_OPERATION'
  },

  /**
   * Full-document AI generation (heaviest LLM call)
   */
  aiFullDocument: {
    windowMs: 15 * 60 * 1000,            // 15 minutes
    max: isTestEnv ? 1000 : 10,           // 10 full-doc AI requests / 15 min per user
    label: 'AI_FULL_DOCUMENT'
  },

  /**
   * PDF generation (Puppeteer rendering)
   * Cached downloads do not consume this quota.
   */
  pdf: {
    windowMs: 15 * 60 * 1000,            // 15 minutes
    max: isTestEnv ? 1000 : 60,           // 60 PDF generations / 15 min per user
    label: 'PDF_EXPORT'
  },

  /**
   * Auth operations (Login, Register brute-force defense)
   */
  auth: {
    windowMs: 15 * 60 * 1000,
    max: isTestEnv ? 1000 : 30,
    label: 'AUTH'
  }
};

module.exports = RATE_LIMIT_CONFIG;
