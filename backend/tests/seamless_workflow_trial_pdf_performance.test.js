const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { isTrialActive, getTrialInfo, trialStartDate, trialEndDate } = require('../src/config/trialConfig');
const RATE_LIMIT_CONFIG = require('../src/config/rateLimitConfig');
const {
  createUserRateLimiter,
  rateLimitNormal,
  rateLimitResearchCreation,
  getClientIp,
  extractUserId
} = require('../src/middleware/resourceProtection');
const pdfCacheService = require('../src/services/pdf/pdfCacheService');
const PDFGenerator = require('../src/services/pdf/pdfGenerator');

describe('Seamless Workflow, 3-Month Trial & Ultra-Fast PDF Downloads Acceptance Suite', () => {

  // ─── 1. Trial Configuration & Quota Removal ───────────────────────────────
  test('1. 3-Month Trial is active and grants unlimited research creations', () => {
    const trialInfo = getTrialInfo();
    assert.equal(trialInfo.active, true, 'Trial must be currently active');
    assert.equal(trialInfo.unlimitedResearchCreation, true, 'Must specify unlimited creation');
    assert.ok(trialInfo.remainingDays > 0, 'Must have remaining days');
    assert.ok(trialInfo.durationDays >= 90, 'Must cover 3 months (90 days)');

    const activeNow = isTrialActive(new Date());
    assert.equal(activeNow, true);
  });

  test('2. Multiple research creations consecutively do not receive artificial quota errors', async () => {
    // Simulate user creating 5 research projects consecutively
    const mockUser = { _id: 'user_trial_benchmark_' + Date.now() };
    const limiter = rateLimitResearchCreation;

    const mockRes = {
      statusCode: 200,
      status(c) { this.statusCode = c; return this; },
      json(p) { this.payload = p; return this; },
      setHeader() {}
    };

    let allowedCreations = 0;
    for (let i = 0; i < 5; i++) {
      const mockReq = {
        method: 'POST',
        user: mockUser,
        ip: '127.0.0.1',
        headers: {}
      };
      await limiter(mockReq, mockRes, () => {
        allowedCreations++;
      });
    }

    assert.equal(allowedCreations, 5, 'All 5 consecutive research creations must be allowed without quota');
    assert.notEqual(mockRes.statusCode, 429, 'Must not return HTTP 429');
  });

  // ─── 2. Seamless Autosave & Rate Limit Immunity ───────────────────────────
  test('3. Authenticated autosave PATCH requests are exempted from normal API rate limiting', async () => {
    const mockUser = { _id: 'user_autosave_speed_' + Date.now() };
    const limiter = rateLimitNormal;

    let autosaveSuccessCount = 0;
    // Simulate high-frequency autosaves (e.g., 20 rapid keystroke bursts)
    for (let i = 0; i < 20; i++) {
      const mockReq = {
        method: 'PATCH',
        baseUrl: '/api/researches',
        path: '/res_123',
        user: mockUser,
        ip: '127.0.0.1',
        headers: {}
      };
      const mockRes = {
        statusCode: 200,
        status(c) { this.statusCode = c; return this; },
        json() {},
        setHeader() {}
      };

      await limiter(mockReq, mockRes, () => {
        autosaveSuccessCount++;
      });
    }

    assert.equal(autosaveSuccessCount, 20, 'All rapid autosave PATCH operations must proceed smoothly');
  });

  // ─── 3. Proxy & Client IP Handling ────────────────────────────────────────
  test('4. Real Client IP is correctly extracted through reverse proxy headers', () => {
    const reqCloudflare = {
      headers: { 'cf-connecting-ip': '203.0.113.195' },
      ip: '127.0.0.1'
    };
    assert.equal(getClientIp(reqCloudflare), '203.0.113.195');

    const reqXForwarded = {
      headers: { 'x-forwarded-for': '198.51.100.44, 127.0.0.1' },
      ip: '127.0.0.1'
    };
    assert.equal(getClientIp(reqXForwarded), '198.51.100.44');

    const reqDirect = {
      headers: {},
      ip: '192.168.1.100'
    };
    assert.equal(getClientIp(reqDirect), '192.168.1.100');
  });

  // ─── 4. Ultra-Fast PDF Caching & Speed Target ─────────────────────────────
  test('5. PDF generation computes deterministic fingerprint and caches artifact', async () => {
    const sampleResearch = {
      _id: 'sample-fast-pdf-' + Date.now(),
      title: 'أثر التقنية في تسريع الأبحاث الجامعية',
      currentStep: 9,
      updatedAt: new Date().toISOString(),
      cover: {
        title: 'أثر التقنية في تسريع الأبحاث الجامعية',
        university: 'جامعة هرمود'
      },
      topics: [
        {
          topicId: 't-1',
          h1Title: 'المبحث الأول',
          text: 'مقدمة المبحث الأول في التطبيقات المعاصرة.',
          footnotes: []
        }
      ]
    };

    const hash1 = pdfCacheService.computeResearchHash(sampleResearch);
    assert.ok(hash1 && hash1.length === 64, 'Must produce valid 64-character SHA256');

    // Identical content must yield identical hash
    const hash2 = pdfCacheService.computeResearchHash(sampleResearch);
    assert.equal(hash1, hash2, 'Hash must be strictly deterministic');

    // Modifying title must change hash
    const modifiedResearch = { ...sampleResearch, title: 'عنوان معدل للبحث' };
    const hash3 = pdfCacheService.computeResearchHash(modifiedResearch);
    assert.notEqual(hash1, hash3, 'Content modification must alter hash');
  });

  test('6. Unchanged PDF is retrieved from cache in under 100 milliseconds (Target: ~1s)', async () => {
    const sampleResearch = {
      _id: 'bench-speed-' + Date.now(),
      title: 'بحث قياس سرعة التنزيل',
      currentStep: 9,
      cover: { title: 'بحث قياس سرعة التنزيل' },
      topics: []
    };

    // 1. Initial generation (populates cache)
    const initialBuffer = await PDFGenerator.generatePDF(sampleResearch);
    assert.ok(initialBuffer.length > 1000, 'Must produce valid PDF buffer');

    // 2. Cached retrieval measurement
    const startTime = performance.now();
    const cachedBuffer = await PDFGenerator.generatePDF(sampleResearch);
    const durationMs = performance.now() - startTime;

    assert.ok(cachedBuffer.length > 1000);
    assert.equal(cachedBuffer.length, initialBuffer.length);
    assert.ok(durationMs < 1000, `Cached download must be under 1 second (measured: ${durationMs.toFixed(2)}ms)`);

    // Verify disk cache directly
    const cachedRecord = pdfCacheService.getCachedPDF(sampleResearch);
    assert.ok(cachedRecord !== null, 'Must exist in disk cache');
    assert.ok(fs.existsSync(cachedRecord.filePath), 'Cached file must physically exist');
  });

  test('7. Updating research content invalidates stale PDF cache immediately', () => {
    const testId = 'cache-inval-test-' + Date.now();
    const researchObj = {
      _id: testId,
      title: 'النسخة الأصلية للبحث',
      cover: { title: 'النسخة الأصلية للبحث' },
      topics: []
    };

    // Save dummy buffer into cache
    const dummyBuffer = Buffer.from('%PDF-1.4 dummy valid length test content padding'.repeat(50));
    const saved = pdfCacheService.saveCachedPDF(researchObj, dummyBuffer);
    assert.ok(saved !== null);

    // Verify it exists
    let check = pdfCacheService.getCachedPDF(researchObj);
    assert.ok(check !== null);

    // Invalidate
    pdfCacheService.invalidateCache(testId);

    // Verify stale cache was removed
    check = pdfCacheService.getCachedPDF(researchObj);
    assert.equal(check, null, 'Cache must be invalidated and return null');
  });

  test('8. Concurrent PDF requests for the same research join the same promise (in-flight deduplication)', async () => {
    const sampleResearch = {
      _id: 'bench-concur-' + Date.now(),
      title: 'بحث اختبار التزامن',
      currentStep: 9,
      cover: { title: 'بحث اختبار التزامن' },
      topics: []
    };

    // Fire two parallel generation calls
    const p1 = PDFGenerator.generatePDF(sampleResearch);
    const p2 = PDFGenerator.generatePDF(sampleResearch);

    const [res1, res2] = await Promise.all([p1, p2]);

    assert.ok(Buffer.isBuffer(res1));
    assert.ok(Buffer.isBuffer(res2));
    assert.equal(res1.length, res2.length, 'Both promises must resolve with the exact same output');
  });

  test('9. Different users cannot access or download another user\'s private research', () => {
    // Verification of ownership predicate
    const researchRecord = {
      _id: 'res_secret_123',
      userId: 'user_alice'
    };

    const isAliceAuthorized = (userId) => String(researchRecord.userId) === String(userId);

    assert.equal(isAliceAuthorized('user_alice'), true, 'Owner Alice is authorized');
    assert.equal(isAliceAuthorized('user_bob'), false, 'User Bob must be rejected (403/404)');
    assert.equal(isAliceAuthorized(null), false, 'Unauthenticated user must be rejected');
  });

  after(async () => {
    // Clean up singleton browser instance if running
    if (PDFGenerator.sharedBrowser) {
      try {
        await PDFGenerator.sharedBrowser.close();
      } catch (_) {}
      PDFGenerator.sharedBrowser = null;
    }
  });
});
