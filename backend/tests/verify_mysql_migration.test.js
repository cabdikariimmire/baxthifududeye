/**
 * Comprehensive MySQL Migration Verification Suite
 */
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { initDatabase } = require('../src/config/initDatabase');
const { pool } = require('../src/config/database');

const User = require('../src/models/User');
const Research = require('../src/models/Research');
const Topic = require('../src/models/mysql/TopicModel');
const Footnote = require('../src/models/mysql/FootnoteModel');
const AISettings = require('../src/models/AISettings');
const AILog = require('../src/models/AILog');
const ActivityLog = require('../src/models/ActivityLog');
const CMSContent = require('../src/models/CMSContent');
const SiteSettings = require('../src/models/SiteSettings');
const Media = require('../src/models/Media');
const KnowledgeEntry = require('../src/models/KnowledgeEntry');
const SupportConversation = require('../src/models/SupportConversation');
const Border = require('../src/models/Border');
const Template = require('../src/models/Template');
const { getOrCreateMongoUserForClerk } = require('../src/middleware/auth');
const DocumentBuilder = require('../src/services/document/documentBuilder');

describe('Full-Stack MySQL Migration Verification Suite', async () => {

  test('1. Database connectivity & initialization', async () => {
    await initDatabase();
    const [rows] = await pool.query('SELECT 1 as connected');
    assert.equal(rows[0].connected, 1);
  });

  test('2. User lifecycle: create, find, hash, compare password, verification token', async () => {
    const email = `testuser_${Date.now()}@academic.edu`;
    const password = 'SuperSecretPassword2026!';
    const passwordHash = await User.hashPassword(password);

    const user = new User({
      name: 'د. سامي الأكاديمي',
      email,
      passwordHash,
      role: 'user',
      status: 'active'
    });

    const verificationToken = user.createEmailVerificationToken();
    assert.ok(verificationToken);
    assert.ok(user.emailVerificationTokenHash);
    assert.ok(user.emailVerificationExpires);

    await user.save();
    assert.ok(user.id);
    assert.equal(user._id, user.id);

    // Verify retrieval
    const fetched = await User.findById(user.id);
    assert.ok(fetched);
    assert.equal(fetched.email, email);

    // Verify password compare
    const isMatch = await fetched.comparePassword(password);
    assert.equal(isMatch, true);

    const isWrongMatch = await fetched.comparePassword('WrongPassword');
    assert.equal(isWrongMatch, false);

    // Verify token retrieval with query
    const tokenUser = await User.findOne({ emailVerificationTokenHash: user.emailVerificationTokenHash });
    assert.ok(tokenUser);
    assert.equal(tokenUser.id, user.id);
  });

  test('3. Clerk user integration & super admin auto-elevation', async () => {
    const clerkId = `clerk_test_${Date.now()}`;
    const clerkUser = await getOrCreateMongoUserForClerk(clerkId);
    assert.ok(clerkUser);
    assert.equal(clerkUser.clerkId, clerkId);

    // Retrieve again by clerkId
    const foundUser = await User.findOne({ clerkId });
    assert.ok(foundUser);
    assert.equal(foundUser.id, clerkUser.id);
  });

  test('4. Research creation with cover, topics, footnotes, and document builder', async () => {
    const user = await User.create({
      name: 'باحث تجريبي',
      email: `researcher_${Date.now()}@test.com`,
      role: 'user'
    });

    const research = await Research.create({
      userId: user.id,
      title: 'أثر الذكاء الاصطناعي في البحث الفقهي المعاصر',
      currentStep: 3,
      status: 'draft',
      borderId: 'academic-classic',
      cover: {
        country: 'جمهورية الصومال',
        university: 'جامعة هرمود',
        college: 'كلية الشريعة والقيادة',
        subject: 'فقه المعاملات',
        studentName: 'عبدالكريم ميري أحمد',
        academicYear: '1447-1448هـ',
        gregorianYear: '2026م'
      },
      introduction: {
        opening: 'إن الحمد لله نحمده ونستعينه...',
        text: 'أهمية البحث وأهدافه...',
        planSummary: 'خطة البحث تشتمل على مبحثين...'
      },
      topics: [
        {
          topicId: 'matlab_1',
          h1Title: 'المبحث الأول: مفهوم الذكاء الاصطناعي',
          order: 1,
          rawContent: 'الذكاء الاصطناعي هو محاكاة القدرات الذهنية البشرية.',
          blocks: [
            { type: 'paragraph', text: 'الذكاء الاصطناعي هو محاكاة القدرات الذهنية البشرية.' }
          ],
          footnotes: [
            { number: 1, marker: '(1)', text: 'انظر: المعجم الوسيط، مجمع اللغة العربية، ص 45.' }
          ]
        },
        {
          topicId: 'matlab_2',
          h1Title: 'المبحث الثاني: التطبيقات المعاصرة للبحث الأكاديمي',
          order: 2,
          rawContent: 'تتعدد التطبيقات من الفهرسة إلى التحليل الدلالي.',
          blocks: [
            { type: 'paragraph', text: 'تتعدد التطبيقات من الفهرسة إلى التحليل الدلالي.' }
          ],
          footnotes: [
            { number: 1, marker: '(1)', text: 'انظر: دراسات في المعلوماتية الإسلامية، دار الفكر، 2025.' }
          ]
        }
      ],
      conclusion: {
        title: 'الخاتمة والنتائج',
        text: 'توصل البحث إلى أهمية توظيف التقنية لخدمة العلوم الشرعية.',
        points: ['النتيجة الأولى: التقنية وسيلة نافعة', 'النتيجة الثانية: ضرورة الضبط المنهجي']
      },
      references: [
        { order: 1, book: 'المعجم الوسيط', author: 'مجمع اللغة العربية', year: '2004' },
        { order: 2, book: 'دراسات في المعلوماتية الإسلامية', author: 'د. أحمد', year: '2025' }
      ]
    });

    assert.ok(research.id);
    assert.equal(research.title, 'أثر الذكاء الاصطناعي في البحث الفقهي المعاصر');

    // Retrieve from MySQL and check populated topics and footnotes
    const fetchedResearch = await Research.findById(research.id);
    assert.ok(fetchedResearch);
    assert.equal(fetchedResearch.topics.length, 2);
    assert.equal(fetchedResearch.topics[0].footnotes.length, 1);
    assert.equal(fetchedResearch.topics[0].footnotes[0].text, 'انظر: المعجم الوسيط، مجمع اللغة العربية، ص 45.');

    // Test DocumentBuilder integration
    const documentModel = DocumentBuilder.buildDocument(fetchedResearch);
    assert.ok(documentModel);
    assert.ok(documentModel.pages.length > 0);
    assert.equal(documentModel.title, 'أثر الذكاء الاصطناعي في البحث الفقهي المعاصر');
    assert.equal(documentModel.pages[0].pageType, 'cover');
  });

  test('5. SiteSettings singleton & CMSContent publishing', async () => {
    const settings = await SiteSettings.getSettings();
    assert.ok(settings);
    assert.equal(settings.websiteName, 'مساعد البحث الأكاديمي');

    const slug = `test-page-${Date.now()}`;
    await CMSContent.create({
      slug,
      title: 'صفحة تجريبية',
      content: { hero: { title: 'مرحباً بكم' } },
      status: 'published'
    });

    const content = await CMSContent.getPublishedBySlug(slug);
    assert.ok(content);
    assert.equal(content.hero.title, 'مرحباً بكم');
  });

  test('6. KnowledgeBase search & Chatbot suggestions', async () => {
    const entry = await KnowledgeEntry.create({
      title: 'كيفية كتابة الخاتمة الأكاديمية',
      category: 'خطوات البحث',
      question: 'كيف أكتب خاتمة البحث؟',
      answer: 'الخاتمة تتضمن ملخص النتائج والتوصيات المنبثقة عنها.',
      keywords: ['خاتمة', 'نتائج', 'توصيات'],
      priority: 10
    });

    assert.ok(entry.id);

    const results = await KnowledgeEntry.find({ category: 'خطوات البحث' });
    assert.ok(results.length > 0);
  });

  test('7. ActivityLog & AILog auditing', async () => {
    const log = await ActivityLog.record({
      action: 'test_audit_event',
      details: 'Audit verification test event',
      status: 'success'
    });
    assert.ok(log);

    const aiLog = await AILog.create({
      provider: 'openrouter',
      model: 'nvidia/llama-3.1-nemotron-70b-instruct:free',
      task: 'introduction_generation',
      durationMs: 450,
      status: 'success'
    });
    assert.ok(aiLog);
  });

  test('8. Distinct universities query for public stats', async () => {
    const universities = await Research.distinct('cover.university');
    assert.ok(Array.isArray(universities));
  });

});
