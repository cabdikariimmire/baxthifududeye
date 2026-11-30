const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const cmsController = require('../controllers/cmsController');
const { authenticate, requireAdmin, requireFullAdmin } = require('../middleware/auth');
const { upload } = require('../services/media/mediaService');

// Protect all admin routes: Authentication + Explicit Admin/Editor Role Check
router.use(authenticate, requireAdmin);

// 1. Dashboard Statistics & Reports
router.get('/dashboard', adminController.getStats);
router.get('/stats', adminController.getStats);
router.get('/reports/analytics', adminController.getReportsAnalytics);

// 2. CMS Content Management
router.get('/content/:slug', cmsController.getAdminContent);
router.put('/content/:slug', cmsController.updateAdminContent);
router.post('/content/:slug/publish', cmsController.publishContent);
router.post('/content/:slug/unpublish', cmsController.unpublishContent);

// 3. Media Library
router.get('/media', cmsController.listMedia);
router.post('/media', upload.single('file'), cmsController.uploadMedia);
router.delete('/media/:id', cmsController.deleteMedia);

// 4. Users Management
router.get('/users', adminController.listUsers);
router.get('/users/:id', adminController.getUserDetails);
router.get('/users/:id/researches', adminController.getUserResearches);
router.patch('/users/:id', requireFullAdmin, adminController.updateUserStatus);
router.patch('/users/:id/role', requireFullAdmin, adminController.updateUserRole);
router.patch('/users/:id/status', requireFullAdmin, adminController.updateUserStatus);

// 5. Research Management
router.get('/researches', adminController.listAllResearches);
router.get('/researches/:id', adminController.getResearchDetails);
router.patch('/researches/:id', adminController.updateResearchStatus);

// 6. Activity & Audit Logs
router.get('/activity', adminController.listActivityLogs);
router.get('/logs', adminController.listLogs); // Legacy AI logs alias

// 7. Site Settings & SEO
router.get('/settings', cmsController.getAdminSettings);
router.put('/settings', cmsController.updateAdminSettings);
router.patch('/settings', cmsController.updateAdminSettings);
router.post('/settings/maintenance', requireFullAdmin, cmsController.toggleMaintenanceMode);

router.get('/seo', cmsController.getAdminSEO);
router.put('/seo', cmsController.updateAdminSEO);

const paymentController = require('../controllers/paymentController');

// 8. AI, Border & Template endpoints (Preserved)
router.get('/ai-settings', adminController.getAISettings);
router.patch('/ai-settings', requireFullAdmin, adminController.updateAISettings);
router.post('/ai-settings/test', adminController.testAIConnection);

router.get('/borders', adminController.listBorders);
router.post('/borders', adminController.createBorder);
router.patch('/borders/:id/toggle', adminController.toggleBorder);

// 9. Payments & Donations Management
router.get('/payments', paymentController.adminListPayments);
router.patch('/payments/:id', requireFullAdmin, require('../controllers/pdfPaymentController').reviewPdfPayment);

router.get('/templates', adminController.listTemplates);
router.patch('/templates/:id/activate', adminController.activateTemplate);

// 9. AI Assistant Knowledge Base Management
const adminSupportController = require('../controllers/adminSupportController');
router.get('/knowledge', adminSupportController.listKnowledge);
router.post('/knowledge', adminSupportController.createKnowledge);
router.put('/knowledge/:id', adminSupportController.updateKnowledge);
router.delete('/knowledge/:id', adminSupportController.deleteKnowledge);

// 10. Human Support Conversations & Escalations
router.get('/support', adminSupportController.listSupportConversations);
router.get('/support/conversations', adminSupportController.listSupportConversations);

// 11. WhatsApp QR Connection, Onboarded Users & Broadcast
const whatsappController = require('../controllers/whatsappController');
router.get('/whatsapp/status', whatsappController.adminGetWhatsAppStatus);
router.post('/whatsapp/connect', requireFullAdmin, whatsappController.adminConnectWhatsApp);
router.post('/whatsapp/disconnect', requireFullAdmin, whatsappController.adminDisconnectWhatsApp);
router.post('/whatsapp/broadcast', requireFullAdmin, whatsappController.adminBroadcastWhatsApp);
router.get('/onboarded-users', whatsappController.adminListOnboardedUsers);
router.get('/support/:id', adminSupportController.getSupportConversation);
router.get('/support/conversations/:id', adminSupportController.getSupportConversation);
router.post('/support/:id/reply', adminSupportController.replySupportConversation);
router.post('/support/conversations/:id/reply', adminSupportController.replySupportConversation);
router.patch('/support/:id/status', adminSupportController.updateSupportStatus);
router.patch('/support/conversations/:id/status', adminSupportController.updateSupportStatus);

module.exports = router;

