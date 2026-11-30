const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const pdfPayment = require('../controllers/pdfPaymentController');
const { rateLimitNormal } = require('../middleware/resourceProtection');
const { authenticate, optionalAuthenticate, requireAdmin } = require('../middleware/auth');

// Public / Authenticated Support endpoints
router.get('/config', paymentController.getSupportConfig);
router.post('/support', optionalAuthenticate, paymentController.createSupportPayment);

// Manual mobile-money payment for PDF export
router.get('/pdf/:researchId', authenticate, rateLimitNormal, pdfPayment.getPdfAccess);
router.post('/pdf/:researchId', authenticate, rateLimitNormal, pdfPayment.submitPdfPayment);

// SMS forwarder on the owner's phone (authenticated by SMS_WEBHOOK_SECRET)
router.post('/sms-webhook', pdfPayment.receiveSms);

// Admin Payments listing
router.get('/admin', authenticate, requireAdmin, paymentController.adminListPayments);

module.exports = router;
