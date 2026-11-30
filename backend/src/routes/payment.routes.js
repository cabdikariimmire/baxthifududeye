const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate, optionalAuthenticate, requireAdmin } = require('../middleware/auth');

// Public / Authenticated Support endpoints
router.get('/config', paymentController.getSupportConfig);
router.post('/support', optionalAuthenticate, paymentController.createSupportPayment);

// Admin Payments listing
router.get('/admin', authenticate, requireAdmin, paymentController.adminListPayments);

module.exports = router;
