const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

// Models & Services
const KnowledgeEntry = require('../src/models/KnowledgeEntry');
const SupportConversation = require('../src/models/SupportConversation');
const ChatbotService = require('../src/services/ai/chatbotService');
const SiteSettings = require('../src/models/SiteSettings');

// MongoDB Test DB Connection
const MONGO_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai_research_assistant_test';

test.before(async () => {
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(MONGO_URI);
  }
  // Clear KnowledgeEntry to allow fresh seed
  await KnowledgeEntry.deleteMany({});

  // Setup tutorial videos in SiteSettings for test
  let settings = await SiteSettings.findOne();
  if (!settings) {
    settings = new SiteSettings();
  }
  settings.tutorialVideos = {
    video1: {
      videoUrl: '/uploads/videos/video1.mp4',
      title: 'كيف تحصل على المعلومات',
      description: 'طريقة جمع المعلومات وتجهيزها قبل البدء',
      active: true
    },
    video2: {
      videoUrl: '/uploads/videos/video2.mp4',
      title: 'كيف تستخدم المنصة لإنشاء البحث',
      description: 'شرح شامل لكافة خطوات المنصة',
      active: true
    }
  };
  await settings.save();
});

test.after(async () => {
  // Clean test artifacts
  await SupportConversation.deleteMany({ guestId: /^test_guest_/ });
  await mongoose.disconnect();
});

test('1. Seed Knowledge Base: Default entries are inserted and indexed', async () => {
  await ChatbotService.seedKnowledgeIfEmpty();
  const count = await KnowledgeEntry.countDocuments({ isActive: true });
  assert.ok(count >= 8, `Expected at least 8 knowledge entries, found ${count}`);

  const step4Entry = await KnowledgeEntry.findOne({ category: 'خطوات البحث', question: /الخطوة 4/ });
  assert.ok(step4Entry, 'Step 4 knowledge entry must exist');
  assert.ok(step4Entry.answer.includes('المطلب'), 'Step 4 entry must mention Matlab');
});

test('2. Video Recommendation: Information search query suggests Video 1 only', async () => {
  // Arabic query
  const resAr = await ChatbotService.generateAssistantResponse({
    query: 'كيف أبحث عن مصادر ومعلومات للبحث؟'
  });
  assert.strictEqual(resAr.suggestedVideo, 'video1', 'Must recommend video 1 for sources/info search');
  assert.ok(resAr.videoData, 'videoData must be attached');
  assert.strictEqual(resAr.videoData.title, 'كيف تحصل على المعلومات');

  // Somali query
  const resSo = await ChatbotService.generateAssistantResponse({
    query: 'Xogta research-ka sideen u raadiyaa?'
  });
  assert.strictEqual(resSo.suggestedVideo, 'video1', 'Must recommend video 1 for Somali info search');
});

test('3. Video Recommendation: How to use platform suggests Video 2 only', async () => {
  const res = await ChatbotService.generateAssistantResponse({
    query: 'كيف أستخدم الموقع لإنشاء البحث؟'
  });
  assert.strictEqual(res.suggestedVideo, 'video2', 'Must recommend video 2 for how-to-use site');
  assert.strictEqual(res.videoData.title, 'كيف تستخدم المنصة لإنشاء البحث');
});

test('4. Safe Boundaries: Unrelated question does not recommend videos or hallucinate', async () => {
  const res = await ChatbotService.generateAssistantResponse({
    query: 'ما هي عاصمة دولة البرازيل وأهم مدنها السياحية؟'
  });
  assert.strictEqual(res.suggestedVideo, 'none', 'Unrelated question must not attach any video');
  assert.strictEqual(res.isEscalation, true, 'Uncertain / off-topic question must offer escalation');
  assert.ok(
    res.text.includes('مساعد البحث الأكاديمي') || res.text.includes('الإدارة') || res.text.includes('maamulka'),
    'Should guide user politely or offer escalation'
  );
});

test('5. Multi-language: Somali question answered in Somali', async () => {
  const res = await ChatbotService.generateAssistantResponse({
    query: 'Sideen Step 4 u isticmaalaa?'
  });
  assert.ok(
    res.text.includes('Tallaabada 4') || res.text.includes('Matlab') || res.text.includes('Mabhath') || res.text.includes('xogta'),
    'Somali question should receive a Somali response addressing Step 4'
  );
});

test('6. Current Step Context: AI understands active step and location', async () => {
  // Context Step 4 with active Mabhath and Matlab
  const resStep4 = await ChatbotService.generateAssistantResponse({
    query: 'ماذا أكتب هنا في هذه الصفحة؟',
    context: {
      stepNumber: 4,
      stepTitle: 'خطوة 4: محتوى المطالب والفروع',
      mabhath: 'المبحث الأول: مفهوم الصلاة وأهميتها',
      matlab: 'المطلب الأول: تعريف الصلاة لغة واصطلاحاً'
    }
  });

  assert.ok(
    resStep4.text.includes('المطلب الأول') || resStep4.text.includes('المطلب') || resStep4.text.includes('الحواشي') || resStep4.text.includes('الخطوة 4'),
    'Must address the specific Step 4 context and Matlab'
  );
});

test('7. Continuous Conversation Lifecycle: User -> AI -> Escalation -> Admin Reply', async () => {
  const guestId = `test_guest_${Date.now()}`;
  const conversation = new SupportConversation({
    guestId,
    userName: 'باحث تجريبي',
    userEmail: 'test.scholar@example.com',
    currentPage: 'معالج البحث',
    currentStep: 'خطوة 4: محتوى المطالب',
    status: 'open',
    messages: [
      {
        sender: 'user',
        senderName: 'باحث تجريبي',
        text: 'كيف أضيف حاشية برقم محدد؟',
        timestamp: new Date()
      },
      {
        sender: 'ai',
        senderName: 'مساعد البحث الأكاديمي',
        text: 'يمكنك وضع المؤشر في المكان المطلوب ثم الضغط على زر (إدراج حاشية) أو كتابة رقم الحاشية بين قوسين.',
        timestamp: new Date()
      }
    ]
  });
  await conversation.save();

  // Escalate
  conversation.status = 'waiting_admin';
  await conversation.save();
  assert.strictEqual(conversation.status, 'waiting_admin');

  // Admin reply
  const adminMsg = {
    sender: 'admin',
    senderName: 'المشرف الأكاديمي',
    text: 'مرحباً، تم الاطلاع على استفسارك. الحواشي ترقم تلقائياً أسفل صفحة A4 بمجرد إدراجها.',
    timestamp: new Date()
  };
  conversation.messages.push(adminMsg);
  conversation.status = 'active';
  await conversation.save();

  const reloaded = await SupportConversation.findById(conversation._id);
  assert.strictEqual(reloaded.messages.length, 3);
  assert.strictEqual(reloaded.messages[2].sender, 'admin');
  assert.strictEqual(reloaded.status, 'active');
});
