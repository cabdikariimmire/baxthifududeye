const express = require('express');
const router = express.Router();
const researchController = require('../controllers/researchController');
const { authenticate } = require('../middleware/auth');
const { requirePdfPayment } = require('../controllers/pdfPaymentController');
const { validate } = require('../middleware/validator');
const {
  createResearchSchema,
  analyzeIntroSchema
} = require('../validators/researchValidator');

const multer = require('multer');
const path = require('path');
const config = require('../config/env');

const {
  rateLimitNormal,
  rateLimitResearchCreation,
  rateLimitAI,
  rateLimitFullDocumentAI,
  rateLimitPDF,
  concurrencyGuard
} = require('../middleware/resourceProtection');

// Configure multer storage for university logos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, config.uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    const uniqueSuffix = `logo-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, uniqueSuffix);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'image/webp'];
    if (allowed.includes(file.mimetype) || file.originalname.match(/\.(png|jpe?g|svg|webp)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('نوع الملف غير مدعوم. يرجى رفع صورة بصيغة PNG أو JPG أو SVG أو WEBP'));
    }
  }
});

// Safe multer wrapper to gracefully handle size/format errors without crashing
const handleLogoUpload = (req, res, next) => {
  upload.single('logo')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({
        success: false,
        message: `خطأ في رفع الملف: ${err.code === 'LIMIT_FILE_SIZE' ? 'حجم الملف يتجاوز الحد المسموح (5MB)' : err.message}`
      });
    } else if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'حدث خطأ أثناء رفع الشعار'
      });
    }
    next();
  });
};

// Protect all research routes with authentication
router.use(authenticate);

// ─── Normal Research Operations ────────────────────────────────────────────────
// These must NEVER block autosave, typing, navigation, or content editing.

router.post('/', rateLimitResearchCreation, validate(createResearchSchema), researchController.createResearch);
router.get('/', rateLimitNormal, researchController.listResearches);
router.get('/fonts', researchController.getResearchFonts); // No limit needed — static data

// Standalone Cover Logo Upload (supports new/draft researches before saving)
router.post('/upload-logo', rateLimitNormal, handleLogoUpload, researchController.uploadLogo);

router.get('/:id', rateLimitNormal, researchController.getResearchById);
router.patch('/:id/structure', rateLimitNormal, researchController.updateStructure); // Step 3 structure confirmation
router.put('/:id/structure', rateLimitNormal, researchController.updateStructure);
router.post('/:id/structure', rateLimitNormal, researchController.updateStructure);
router.post('/:id/topics/:topicId', rateLimitNormal, researchController.saveTopic); // Step 4 topic save
router.put('/:id/topics/:topicId', rateLimitNormal, researchController.saveTopic);
router.patch('/:id/topics/:topicId', rateLimitNormal, researchController.saveTopic);
router.patch('/:id', rateLimitNormal, researchController.updateResearch);         // autosave hits this
router.put('/:id', rateLimitNormal, researchController.updateResearch);
router.delete('/:id', rateLimitNormal, researchController.deleteResearch);

// Cover Logo Upload / Remove for existing research
router.post('/:id/logo', rateLimitNormal, handleLogoUpload, researchController.uploadLogo);

// ─── Local Deterministic Builders (Fast & Non-AI) ──────────────────────────────
// Bibliography extraction from existing footnotes and page numbering/TOC
// do NOT consume AI quotas and run instantly.
router.post('/:id/references/generate', rateLimitNormal, researchController.generateReferences);
router.post('/:id/toc/generate', rateLimitNormal, researchController.generateTOC);

// ─── AI Operations (Actual LLM Invocations) ────────────────────────────────────
router.post(
  '/:id/introduction/generate',
  rateLimitAI,
  concurrencyGuard('ai'),
  researchController.generateIntroduction
);

router.post(
  '/:id/introduction/analyze',
  rateLimitAI,
  concurrencyGuard('ai'),
  validate(analyzeIntroSchema),
  researchController.analyzeIntroduction
);

// ─── Full-Document AI ───────────────────────────────────────────────────────────
// rateLimitFullDocumentAI: one full-doc AI per user+research at a time
router.post(
  '/:id/ai/full-document',
  rateLimitFullDocumentAI,
  concurrencyGuard('ai_full'),
  researchController.analyzeFullDocument
);

router.post(
  '/:id/ai/apply-full-document',
  rateLimitFullDocumentAI,
  researchController.applyFullDocument
);

// ─── Maktaba Shamela AI Assistant ──────────────────────────────────────────────
router.post(
  '/:id/shamela-assistant',
  rateLimitAI,
  concurrencyGuard('ai'),
  researchController.queryShamela
);

router.post(
  '/shamela-assistant',
  rateLimitAI,
  concurrencyGuard('ai'),
  researchController.queryShamela
);

// ─── Preview & PDF ─────────────────────────────────────────────────────────────
router.get('/:id/preview', rateLimitNormal, researchController.getPreview);
router.get('/:id/pdf/status', rateLimitNormal, researchController.getPDFStatus);
router.post('/:id/pdf/prepare', rateLimitNormal, researchController.preparePDF);

// ─── PDF Generation ────────────────────────────────────────────────────────────
// rateLimitPDF: 5 per 15 min per user
// concurrencyGuard('pdf'): ONE Puppeteer process per user+research at a time

router.post(
  '/:id/pdf',
  rateLimitPDF,
  requirePdfPayment,
  concurrencyGuard('pdf'),
  researchController.exportPDF
);

router.get('/:id/pdf/html', rateLimitNormal, requirePdfPayment, researchController.getPrintableHTML);
router.get('/:id/printable', rateLimitNormal, requirePdfPayment, researchController.getPrintableHTML);

module.exports = router;
