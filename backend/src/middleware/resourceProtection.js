/**
 * Production-grade Rate Limiting & Concurrency Protection Middleware
 * ==================================================================
 *
 * Strategy:
 * - Uses express-rate-limit with authenticated user ID preference over IP.
 * - Extracts real client IP behind reverse proxies (Namecheap Stellar / cPanel / Cloudflare / LiteSpeed).
 * - Authenticated users are keyed strictly by user ID, preventing noisy neighbors on shared IPs.
 * - Autosaves (PATCH /researches/:id) are exempted from rate limits for active editing.
 * - Concurrency guards prevent duplicate simultaneous heavy operations (PDF/AI).
 * - Supports 3-Month Unlimited Research Trial.
 */

const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const RATE_LIMIT_CONFIG = require('../config/rateLimitConfig');
const { isTrialActive, getTrialInfo } = require('../config/trialConfig');

// ─── IP & User Extraction Helpers ───────────────────────────────────────────

function getClientIp(req) {
  return (
    req.headers['cf-connecting-ip'] ||
    (typeof req.headers['x-forwarded-for'] === 'string'
      ? req.headers['x-forwarded-for'].split(',')[0].trim()
      : null) ||
    req.headers['x-real-ip'] ||
    req.ip ||
    req.socket?.remoteAddress ||
    '127.0.0.1'
  );
}

function extractUserId(req) {
  if (req.user?._id) return req.user._id.toString();
  if (req.user?.id) return req.user.id.toString();
  if (req.auth?.userId) return req.auth.userId;

  // Fallback: peek at Authorization Bearer header
  const authHeader = req.headers?.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.decode(token);
      if (decoded?.id) return decoded.id.toString();
      if (decoded?.sub) return decoded.sub.toString();
    } catch (_) {}
  }

  // Fallback: peek at cookies
  if (req.cookies?.token || req.cookies?.auth_token) {
    try {
      const token = req.cookies.token || req.cookies.auth_token;
      const decoded = jwt.decode(token);
      if (decoded?.id) return decoded.id.toString();
      if (decoded?.sub) return decoded.sub.toString();
    } catch (_) {}
  }

  return null;
}

// ─── Safe Logger ─────────────────────────────────────────────────────────────
function logRateLimitEvent({ userId, label, endpoint, rejected }) {
  const ts = new Date().toISOString();
  const status = rejected ? 'REJECTED' : 'ALLOWED';
  console.warn(`[RateLimit] ${ts} | ${status} | user=${userId || 'guest'} | type=${label} | endpoint=${endpoint || 'unknown'}`);
}

// ─── Key Generator ───────────────────────────────────────────────────────────
function buildKeyGenerator(label) {
  return (req) => {
    const userId = extractUserId(req);
    if (userId) {
      return `rl:${label}:user:${userId}`;
    }
    const ip = getClientIp(req);
    return `rl:${label}:ip:${ip}`;
  };
}

// ─── Standard 429 Response Builder ───────────────────────────────────────────
function buildHandler(label) {
  return (req, res, options) => {
    const userId = extractUserId(req);

    logRateLimitEvent({
      userId,
      label,
      endpoint: req.originalUrl,
      rejected: true
    });

    const resetTime = options?.resetTime
      ? Math.ceil((options.resetTime - Date.now()) / 1000)
      : 60;

    res.status(429).json({
      success: false,
      error: 'RATE_LIMIT_EXCEEDED',
      message: 'تم تجاوز الحد المسموح من الطلبات. يرجى المحاولة بعد قليل.',
      retryAfter: resetTime
    });
  };
}

// ─── Rate Limiter Factory ─────────────────────────────────────────────────────
function createUserRateLimiter(cfg) {
  const { windowMs, max, label } = cfg;

  return rateLimit({
    windowMs,
    max,
    keyGenerator: buildKeyGenerator(label),
    handler: buildHandler(label),
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
      // 1. Skip pre-flight CORS requests
      if (req.method === 'OPTIONS') return true;

      // 2. Skip autosave PATCH requests from authenticated users so typing is never interrupted
      if (label === 'NORMAL_API' && req.method === 'PATCH' && extractUserId(req)) {
        return true;
      }

      // 3. Skip static fonts and public assets
      if (req.path?.startsWith('/fonts') || req.path?.startsWith('/uploads')) {
        return true;
      }

      return false;
    }
  });
}

// ─── Pre-built Limiters ───────────────────────────────────────────────────────

/**
 * rateLimitNormal
 * Standard research PATCH/GET/POST (autosave, navigation, preview, structure, footnotes)
 * 5,000 req / 15 min per user; autosave is exempted.
 */
const rateLimitNormal = createUserRateLimiter(RATE_LIMIT_CONFIG.normalApi);

/**
 * rateLimitResearchCreation
 * Research project creation (POST /api/researches).
 * During 3-Month trial: unlimited total research creation.
 * Prevents rapid double-clicks / looping scripts.
 */
const rateLimitResearchCreation = createUserRateLimiter(RATE_LIMIT_CONFIG.researchCreation);

/**
 * rateLimitAI
 * Real LLM calls only (introduction generate, analyze, full document).
 */
const rateLimitAI = createUserRateLimiter(RATE_LIMIT_CONFIG.ai);

/**
 * rateLimitFullDocumentAI
 * Full-document AI generation.
 */
const rateLimitFullDocumentAI = createUserRateLimiter(RATE_LIMIT_CONFIG.aiFullDocument);

/**
 * rateLimitPDF
 * Server-side Puppeteer PDF generation.
 */
const rateLimitPDF = createUserRateLimiter(RATE_LIMIT_CONFIG.pdf);

// ─── Concurrency Guard ────────────────────────────────────────────────────────
const activeJobs = new Map();

function concurrencyGuard(jobType, keyFn) {
  return (req, res, next) => {
    const userId = extractUserId(req) || getClientIp(req);
    const resourceId = req.params?.id || 'global';

    const jobKey = keyFn
      ? keyFn(req)
      : `concur:${jobType}:${userId}:${resourceId}`;

    if (activeJobs.has(jobKey)) {
      logRateLimitEvent({
        userId,
        label: `CONCURRENCY_${jobType.toUpperCase()}`,
        endpoint: req.originalUrl,
        rejected: true
      });

      return res.status(429).json({
        success: false,
        error: 'OPERATION_IN_PROGRESS',
        message:
          jobType === 'pdf'
            ? 'جاري إنشاء ملف PDF بالفعل. يرجى الانتظار حتى يكتمل.'
            : 'عملية الذكاء الاصطناعي قيد التنفيذ بالفعل. يرجى الانتظار حتى تكتمل.',
        retryAfter: 15
      });
    }

    activeJobs.set(jobKey, true);
    req.__concurrencyKey = jobKey;

    const cleanup = () => {
      activeJobs.delete(jobKey);
    };

    res.on('finish', cleanup);
    res.on('close', cleanup);

    next();
  };
}

function clearConcurrency(key) {
  if (key) activeJobs.delete(key);
}

// ─── Auth Limiters (re-export for backward compat) ───────────────────────────
const { authLimiter, passwordResetLimiter, verificationLimiter } = require('./rateLimiter');

module.exports = {
  extractUserId,
  getClientIp,
  createUserRateLimiter,
  rateLimitNormal,
  rateLimitResearchCreation,
  rateLimitAI,
  rateLimitFullDocumentAI,
  rateLimitPDF,
  concurrencyGuard,
  clearConcurrency,
  authLimiter,
  passwordResetLimiter,
  verificationLimiter,
  isTrialActive,
  getTrialInfo
};
