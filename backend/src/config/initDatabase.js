const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { pool } = require('./database');
const crypto = require('crypto');

async function initDatabase() {
  const host = process.env.MYSQL_HOST || 'localhost';
  const port = parseInt(process.env.MYSQL_PORT || '3306', 10);
  const user = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || '';
  const database = process.env.MYSQL_DATABASE || 'academic_research_db';

  // 1. Connect and ensure database exists
  const connConfig = {
    host,
    port,
    user,
    password,
    multipleStatements: true
  };
  let tempConn;
  try {
    tempConn = await mysql.createConnection({ ...connConfig, database });
  } catch (err) {
    tempConn = await mysql.createConnection(connConfig);
    try {
      await tempConn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    } catch (createErr) {
      // Ignored: On shared hosting, DB is pre-provisioned via cPanel
    }
    await tempConn.query(`USE \`${database}\`;`);
  }

  // 2. Execute schema.sql directly with multipleStatements
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  await tempConn.query(sql);
  await tempConn.end();

  // 2.1 Migrate users.role column if needed to support editor role
  try {
    await pool.query("ALTER TABLE users MODIFY COLUMN role ENUM('user', 'admin', 'super_admin', 'editor') NOT NULL DEFAULT 'user'");
  } catch (migErr) {
    // Non-fatal if already applied or restricted
  }

  // 3. Ensure default SiteSettings exists
  const [siteRows] = await pool.query('SELECT id FROM site_settings LIMIT 1');
  if (siteRows.length === 0) {
    const defaultSiteId = crypto.randomUUID();
    const defaultBrand = JSON.stringify({
      primaryColor: '#0F8F83',
      secondaryColor: '#0F2747',
      accentColor: '#14b8a6'
    });
    const defaultContact = JSON.stringify({
      email: 'info@baxthi.com',
      phone: '+966 50 000 0000',
      address: 'المملكة العربية السعودية',
      socialLinks: {
        twitter: 'https://twitter.com',
        linkedin: 'https://linkedin.com',
        github: 'https://github.com',
        facebook: '',
        youtube: ''
      }
    });
    const defaultSystem = JSON.stringify({
      maintenanceMode: false,
      registrationEnabled: true,
      publicWebsiteEnabled: true,
      maintenanceTitle: 'الموقع قيد الصيانة حالياً',
      maintenanceMessage: 'نعمل حالياً على إجراء بعض التحسينات والإصلاحات لنقدم لكم تجربة بحث أكاديمي أفضل. يرجى الانتظار حتى انتهاء أعمال الصيانة.',
      maintenanceImage: '',
      maintenanceLastUpdatedByName: '',
      maintenanceLastUpdatedAt: null
    });
    const defaultTutorials = JSON.stringify({
      video1: {
        videoUrl: '',
        title: 'كيف تحصل على المعلومات',
        description: 'شرح طريقة الحصول على المعلومات وتجهيزها قبل البدء في إنشاء البحث.'
      },
      video2: {
        videoUrl: '',
        title: 'كيف تستخدم المنصة لإنشاء البحث',
        description: 'شرح طريقة استخدام المنصة وتحويل المعلومات التي تم جمعها إلى بحث أكاديمي.'
      }
    });

    await pool.query(
      `INSERT INTO site_settings (id, website_name, website_subtitle, logo, favicon, default_language, timezone, brand, contact, system, tutorial_videos)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        defaultSiteId,
        'مساعد البحث الأكاديمي',
        'من الفكرة إلى البحث المتكامل',
        '',
        '',
        'ar',
        'Asia/Riyadh',
        defaultBrand,
        defaultContact,
        defaultSystem,
        defaultTutorials
      ]
    );
  }

  // 4. Ensure default AISettings exists
  const [aiRows] = await pool.query('SELECT id FROM ai_settings LIMIT 1');
  if (aiRows.length === 0) {
    const defaultAiId = crypto.randomUUID();
    await pool.query(
      `INSERT INTO ai_settings (id, provider, model, custom_api_key, temperature, active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        defaultAiId,
        process.env.AI_PROVIDER || 'openrouter',
        process.env.AI_MODEL || 'nvidia/llama-3.1-nemotron-70b-instruct:free',
        '',
        0.10,
        true
      ]
    );
  }

  console.log('✅ MySQL schema initialized and default settings verified.');
}

module.exports = { initDatabase };
