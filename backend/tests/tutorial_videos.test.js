const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const config = require('../src/config/env');
const User = require('../src/models/User');
const SiteSettings = require('../src/models/SiteSettings');
const CMSContent = require('../src/models/CMSContent');
const app = require('../src/app');

describe('Tutorial Videos Acceptance Tests', () => {
  let server;
  let baseUrl;
  let adminUser;
  let normalUser;
  let adminToken;
  let normalToken;

  before(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(config.mongoUri || 'mongodb://localhost:27017/ai_research_assistant');
    }

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://localhost:${port}`;
        resolve();
      });
    });

    await User.deleteMany({ email: { $in: ['video-admin@test.com', 'video-normal@test.com'] } });
    adminUser = await User.create({
      name: 'مشرف الفيديو التجريبي',
      email: 'video-admin@test.com',
      passwordHash: 'dummyhash',
      role: 'admin',
      status: 'active'
    });
    normalUser = await User.create({
      name: 'مستخدم عادي تجريبي',
      email: 'video-normal@test.com',
      passwordHash: 'dummyhash',
      role: 'user',
      status: 'active'
    });

    adminToken = jwt.sign({ id: adminUser._id, email: adminUser.email, role: adminUser.role }, config.jwtSecret);
    normalToken = jwt.sign({ id: normalUser._id, email: normalUser.email, role: normalUser.role }, config.jwtSecret);
  });

  after(async () => {
    await User.deleteMany({ email: { $in: ['video-admin@test.com', 'video-normal@test.com'] } });
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('1. GET /api/public/settings returns tutorialVideos structure with default titles', async () => {
    const res = await fetch(`${baseUrl}/api/public/settings`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.tutorialVideos, 'Should have tutorialVideos in public settings');
    assert.ok(body.data.tutorialVideos.video1, 'Should have video1');
    assert.ok(body.data.tutorialVideos.video2, 'Should have video2');
    assert.ok(typeof body.data.tutorialVideos.video1.title === 'string');
    assert.ok(typeof body.data.tutorialVideos.video2.title === 'string');
  });

  it('2. PUT /api/admin/settings strictly blocks normal users with 403 Forbidden', async () => {
    const res = await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${normalToken}`
      },
      body: JSON.stringify({
        tutorialVideos: {
          video1: { videoUrl: '/uploads/hacked.mp4', title: 'Hacked', description: 'Hacked' }
        }
      })
    });
    assert.equal(res.status, 403);
  });

  it('3. Admin can update tutorial videos (Video 1 & Video 2) via PUT /api/admin/settings', async () => {
    const payload = {
      tutorialVideos: {
        video1: {
          videoUrl: '/uploads/media-tutorial-info-prep.mp4',
          title: 'كيف تجمع مصادرك وتجهز خطة البحث',
          description: 'خطوات إرشادية عملية لجمع المراجع الأكاديمية وتجهيز متطلبات البحث الجامعي.'
        },
        video2: {
          videoUrl: '/uploads/media-tutorial-platform-generate.mp4',
          title: 'كيف تصيغ وتنسق بحثك الذكي عبر المنصة',
          description: 'شرح تحويل المعطيات إلى فصول ومباحث وهوامش منسقة وفق الأصول العلمية.'
        }
      }
    };

    const res = await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify(payload)
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.settings.tutorialVideos.video1.videoUrl, '/uploads/media-tutorial-info-prep.mp4');
    assert.equal(body.data.settings.tutorialVideos.video1.title, 'كيف تجمع مصادرك وتجهز خطة البحث');
    assert.equal(body.data.settings.tutorialVideos.video2.videoUrl, '/uploads/media-tutorial-platform-generate.mp4');
    assert.equal(body.data.settings.tutorialVideos.video2.title, 'كيف تصيغ وتنسق بحثك الذكي عبر المنصة');
  });

  it('4. Public endpoint GET /api/public/settings reflects the updated tutorial videos', async () => {
    const res = await fetch(`${baseUrl}/api/public/settings`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.tutorialVideos.video1.videoUrl, '/uploads/media-tutorial-info-prep.mp4');
    assert.equal(body.data.tutorialVideos.video1.title, 'كيف تجمع مصادرك وتجهز خطة البحث');
    assert.equal(body.data.tutorialVideos.video2.videoUrl, '/uploads/media-tutorial-platform-generate.mp4');
    assert.equal(body.data.tutorialVideos.video2.title, 'كيف تصيغ وتنسق بحثك الذكي عبر المنصة');
  });

  it('5. Admin can delete a video (empty videoUrl) while keeping custom title & description safe', async () => {
    const payload = {
      tutorialVideos: {
        video1: {
          videoUrl: '', // Deleted
          title: 'كيف تجمع مصادرك وتجهز خطة البحث',
          description: 'خطوات إرشادية عملية لجمع المراجع الأكاديمية وتجهيز متطلبات البحث الجامعي.'
        },
        video2: {
          videoUrl: '/uploads/media-tutorial-platform-generate.mp4',
          title: 'كيف تصيغ وتنسق بحثك الذكي عبر المنصة',
          description: 'شرح تحويل المعطيات إلى فصول ومباحث وهوامش منسقة وفق الأصول العلمية.'
        }
      }
    };

    const res = await fetch(`${baseUrl}/api/admin/settings`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify(payload)
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.settings.tutorialVideos.video1.videoUrl, '');
    assert.equal(body.data.settings.tutorialVideos.video1.title, 'كيف تجمع مصادرك وتجهز خطة البحث', 'Title must be preserved');
  });

  it('6. CMS Content sync: GET /api/public/cms/video returns synchronized tutorial videos', async () => {
    const res = await fetch(`${baseUrl}/api/public/cms/video`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.content.tutorialVideos, 'Should have tutorialVideos in CMS content');
    assert.equal(body.data.content.tutorialVideos.video2.videoUrl, '/uploads/media-tutorial-platform-generate.mp4');
  });
});
