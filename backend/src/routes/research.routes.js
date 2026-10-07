const express = require('express');
const router = express.Router();
const researchController = require('../controllers/researchController');
const { authenticate } = require('../middleware/auth');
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
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml'];
    if (allowed.includes(file.mimetype) || file.originalname.match(/\.(png|jpe?g|svg)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('نوع الملف غير مدعوم. يرجى رفع صورة بصيغة PNG أو JPG أو SVG'));
    }
  }
});

// Protect all research routes with authentication
router.use(authenticate);

// ─── Normal Research Operations ────────────────────────────────────────────────
// These must NEVER block autosave, typing, navigation, or content editing.
// rateLimitNormal is very generous (200 req / 15 min per user).

router.post('/', rateLimitNormal, validate(createResearchSchema), researchController.createResearch);
router.get('/', rateLimitNormal, researchController.listResearches);
router.get('/fonts', researchController.getResearchFonts); // No limit needed — static data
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

// Cover Logo Upload / Remove
router.post('/:id/logo', rateLimitNormal, upload.single('logo'), researchController.uploadLogo);

// ─── AI Operations ─────────────────────────────────────────────────────────────
// rateLimitAI: 10 per 15 min per user
// concurrencyGuard('ai'): prevents duplicate simultaneous AI operations per user+research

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

router.post(
  '/:id/references/generate',
  rateLimitAI,
  concurrencyGuard('ai'),
  researchController.generateReferences
);

router.post(
  '/:id/toc/generate',
  rateLimitAI,
  concurrencyGuard('ai'),
  researchController.generateTOC
);

// ─── Full-Document AI ───────────────────────────────────────────────────────────
// rateLimitFullDocumentAI: 3 per 15 min per user (most expensive LLM call)
// concurrencyGuard('ai_full'): one full-doc AI per user+research at a time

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

// ─── Preview (read-only, no expensive resource usage) ─────────────────────────
router.get('/:id/preview', rateLimitNormal, researchController.getPreview);

// ─── PDF Generation ────────────────────────────────────────────────────────────
// rateLimitPDF: 5 per 15 min per user
// concurrencyGuard('pdf'): ONE Puppeteer process per user+research at a time

router.post(
  '/:id/pdf',
  rateLimitPDF,
  concurrencyGuard('pdf'),
  researchController.exportPDF
);

router.get('/:id/pdf/html', rateLimitNormal, researchController.getPrintableHTML);
router.get('/:id/printable', rateLimitNormal, researchController.getPrintableHTML);

module.exports = router;
