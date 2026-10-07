/**
 * Production-grade Rate Limiting & Concurrency Protection Middleware
 * ==================================================================
 *
 * Strategy:
 * - Uses express-rate-limit (already installed) with a user-ID-based key.
 * - Authenticated users are keyed by their stable Clerk/MongoDB user ID.
 * - Guests are keyed by IP address (stricter limits applied via chat routes).
 * - Concurrency guards use a lightweight in-process Map (no Redis dependency).
 *
 * Limitation (documented per requirements §11):
 *   The in-process concurrency guard (activeJobs Map) is NOT shared across
 *   multiple Node.js server instances. In a multi-instance deployment, a user
 *   could theoretically start one PDF job per instance. This is acceptable
 *   because the per-user rate limit (5 PDF/15 min) already prevents abuse, and
 *   a single Puppeteer process takes 5–30 seconds, making simultaneous
 *   same-instance exploitation the real risk. If shared state is needed in the
 *   future, replace the Map with a Redis SETNX pattern.
 *
 * Exports:
 *   createUserRateLimiter(cfg)  – factory for user-keyed rate limiters
 *   rateLimitNormal             – for standard authenticated API calls
 *   rateLimitAI                 – for AI generation/analysis endpoints
 *   rateLimitFullDocumentAI     – for full-document AI (strictest AI limit)
 *   rateLimitPDF                – for PDF export endpoint
 *   concurrencyGuard(type)      – factory: prevents duplicate simultaneous jobs
 *   clearConcurrency(type, key) – helper to release a concurrency slot
 */

const rateLimit = require('express-rate-limit');
const RATE_LIMIT_CONFIG = require('../config/rateLimitConfig');

// ─── Safe Logger ─────────────────────────────────────────────────────────────
// Logs rate-limit events without exposing sensitive data.
function logRateLimitEvent({ userId, label, endpoint, rejected }) {
  const ts = new Date().toISOString();
  const status = rejected ? 'REJECTED' : 'ALLOWED';
  // Never log JWT, API keys, passwords, or research content.
  console.warn(`[RateLimit] ${ts} | ${status} | user=${userId || 'guest'} | type=${label} | endpoint=${endpoint || 'unknown'}`);
}

// ─── Key Generator ───────────────────────────────────────────────────────────
/**
 * Returns a stable key for rate limiting.
 * Priority: authenticated user ID → IP address.
 * This means authenticated users cannot bypass limits by rotating IPs.
 */
function buildKeyGenerator(label) {
  return (req) => {
    const userId =
      req.user?._id?.toString() ||
      req.user?.id?.toString() ||
      req.auth?.userId ||
      null;

    if (userId) {
      return `rl:${label}:user:${userId}`;
    }
    // Guest fallback — IP-based
    const ip = req.ip || req.connection?.remoteAddress || 'unknown';
    return `rl:${label}:ip:${ip}`;
  };
}

// ─── Standard 429 Response Builder ───────────────────────────────────────────
function buildHandler(label) {
  return (req, res, options) => {
    const userId =
      req.user?._id?.toString() ||
      req.user?.id?.toString() ||
      null;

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
/**
 * createUserRateLimiter
 * Builds an express-rate-limit middleware keyed by authenticated user ID,
 * with IP fallback for unauthenticated requests.
 */
function createUserRateLimiter(cfg) {
  const { windowMs, max, label } = cfg;

  return rateLimit({
    windowMs,
    max,
    keyGenerator: buildKeyGenerator(label),
    handler: buildHandler(label),
    standardHeaders: true,
    legacyHeaders: false,
    // Skip successful non-authenticated requests to auth endpoints
    skip: (req) => {
      // Never skip for the protected expensive endpoints
      return false;
    }
  });
}

// ─── Pre-built Limiters ───────────────────────────────────────────────────────

/**
 * rateLimitNormal
 * Apply to: standard research PATCH/GET/POST (autosave, navigation, preview)
 * 200 requests / 15 minutes per user — very generous; does not block editing.
 */
const rateLimitNormal = createUserRateLimiter(RATE_LIMIT_CONFIG.normalApi);

/**
 * rateLimitAI
 * Apply to: introduction/generate, introduction/analyze, references/generate, toc/generate
 * 10 requests / 15 minutes per user
 */
const rateLimitAI = createUserRateLimiter(RATE_LIMIT_CONFIG.ai);

/**
 * rateLimitFullDocumentAI
 * Apply to: ai/full-document, ai/apply-full-document
 * 3 requests / 15 minutes per user (most expensive LLM call)
 */
const rateLimitFullDocumentAI = createUserRateLimiter(RATE_LIMIT_CONFIG.aiFullDocument);

/**
 * rateLimitPDF
 * Apply to: /:id/pdf
 * 5 requests / 15 minutes per user (Puppeteer/Chromium)
 */
const rateLimitPDF = createUserRateLimiter(RATE_LIMIT_CONFIG.pdf);

// ─── Concurrency Guard ────────────────────────────────────────────────────────
/**
 * In-process concurrency tracking.
 * Key format: `${type}:${userId}:${resourceId}`
 * Value: true (job in progress)
 *
 * Note: scoped per process only (see module-level docs for limitation).
 */
const activeJobs = new Map();

/**
 * concurrencyGuard
 * Prevents a user from starting multiple expensive operations simultaneously
 * for the same resource (e.g., PDF for the same researchId).
 *
 * Usage in route: router.post('/:id/pdf', concurrencyGuard('pdf'), ...)
 *
 * @param {string} jobType - e.g. 'pdf', 'ai', 'ai_full'
 * @param {Function} [keyFn] - optional: (req) => string, defaults to user+research
 * @returns {Function} Express middleware
 */
function concurrencyGuard(jobType, keyFn) {
  return (req, res, next) => {
    const userId =
      req.user?._id?.toString() ||
      req.user?.id?.toString() ||
      req.ip ||
      'unknown';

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
        retryAfter: 30
      });
    }

    // Mark job as active
    activeJobs.set(jobKey, true);

    // Attach cleanup function to request for controller to call, or auto-cleanup on response finish
    req.__concurrencyKey = jobKey;
    const cleanup = () => {
      activeJobs.delete(jobKey);
    };

    // Auto-release on response finish (handles crashes/timeouts too)
    res.on('finish', cleanup);
    res.on('close', cleanup);

    next();
  };
}

/**
 * clearConcurrency
 * Manually release a concurrency slot (useful in controllers for error paths).
 * @param {string} key - the jobKey stored in req.__concurrencyKey
 */
function clearConcurrency(key) {
  if (key) activeJobs.delete(key);
}

// ─── Auth Limiters (kept for backward compat — used in existing auth routes) ──
const { authLimiter, passwordResetLimiter, verificationLimiter } = require('./rateLimiter');

module.exports = {
  // User-keyed rate limiters
  createUserRateLimiter,
  rateLimitNormal,
  rateLimitAI,
  rateLimitFullDocumentAI,
  rateLimitPDF,

  // Concurrency protection
  concurrencyGuard,
  clearConcurrency,

  // Re-export auth limiters (unchanged)
  authLimiter,
  passwordResetLimiter,
  verificationLimiter
};
