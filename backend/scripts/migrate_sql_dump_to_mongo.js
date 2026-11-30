/**
 * Migrate phpMyAdmin MySQL SQL Dump -> MongoDB (Academic Research Platform)
 * Usage:
 *   node scripts/migrate_sql_dump_to_mongo.js <path-to-sql-dump> [--dry-run]
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.join(__dirname, '../.env') });

const User = require('../src/models/mongo/UserModel');
const Research = require('../src/models/mongo/ResearchModel');
const Payment = require('../src/models/mongo/PaymentModel');
const SiteSettings = require('../src/models/mongo/SiteSettingsModel');
const CMSContent = require('../src/models/mongo/CMSContentModel');
const Border = require('../src/models/mongo/BorderModel');
const Template = require('../src/models/mongo/TemplateModel');
const KnowledgeEntry = require('../src/models/mongo/KnowledgeEntryModel');
const SupportConversation = require('../src/models/mongo/SupportConversationModel');
const Media = require('../src/models/mongo/MediaModel');
const ActivityLog = require('../src/models/mongo/ActivityLogModel');
const AISettings = require('../src/models/mongo/AISettingsModel');
const AILog = require('../src/models/mongo/AILogModel');

function toObjectId(uuidStr) {
  if (!uuidStr) return new mongoose.Types.ObjectId();
  const str = String(uuidStr);
  if (/^[0-9a-fA-F]{24}$/.test(str)) {
    return new mongoose.Types.ObjectId(str);
  }
  const hex24 = crypto.createHash('md5').update(str).digest('hex').slice(0, 24);
  return new mongoose.Types.ObjectId(hex24);
}

function safeJsonParse(val, fallback) {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

function toDate(val, fallback = new Date()) {
  if (!val || val === '0000-00-00 00:00:00') return fallback;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? fallback : d;
}

/**
 * Extract CREATE TABLE column order as fallback when INSERT omits column list
 */
function parseTableSchemas(sql) {
  const schemas = {};
  const createRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?`?(\w+)`?\s*\(([\s\S]*?)\)\s*ENGINE=/gi;
  let match;
  while ((match = createRegex.exec(sql)) !== null) {
    const tableName = match[1];
    const body = match[2];
    const cols = [];
    for (const line of body.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (
        !trimmed ||
        /^(PRIMARY|KEY|INDEX|UNIQUE|CONSTRAINT|FOREIGN|FULLTEXT)/i.test(trimmed)
      ) {
        continue;
      }
      const colMatch = trimmed.match(/^`?(\w+)`?\s+/);
      if (colMatch) cols.push(colMatch[1]);
    }
    schemas[tableName] = cols;
  }
  return schemas;
}

/**
 * Parse MySQL VALUES tuples from an INSERT statement string starting right after VALUES
 */
function parseValuesBlock(str, startIdx) {
  const rows = [];
  let i = startIdx;
  const len = str.length;

  const skipWs = () => {
    while (i < len && /\s/.test(str[i])) i++;
  };

  while (i < len) {
    skipWs();
    if (str[i] === ';') {
      i++;
      break;
    }
    if (str[i] === ',') {
      i++;
      continue;
    }
    if (str[i] !== '(') {
      break;
    }
    i++; // consume '('

    const row = [];
    while (i < len) {
      skipWs();
      if (str[i] === ')') {
        i++;
        break;
      }
      if (str[i] === ',') {
        i++;
        continue;
      }

      if (str[i] === "'" || str[i] === '"') {
        const quote = str[i++];
        let out = '';
        while (i < len) {
          const ch = str[i++];
          if (ch === '\\') {
            if (i >= len) break;
            const next = str[i++];
            switch (next) {
              case 'n': out += '\n'; break;
              case 'r': out += '\r'; break;
              case 't': out += '\t'; break;
              case '0': out += '\0'; break;
              case 'Z': out += '\x1a'; break;
              case 'b': out += '\b'; break;
              case "'": out += "'"; break;
              case '"': out += '"'; break;
              case '\\': out += '\\'; break;
              default: out += next;
            }
          } else if (ch === quote) {
            // Handle doubled quote '' inside SQL string
            if (str[i] === quote) {
              out += quote;
              i++;
            } else {
              break;
            }
          } else {
            out += ch;
          }
        }
        row.push(out);
      } else {
        // Unquoted literal: NULL, number, boolean
        let token = '';
        while (i < len && str[i] !== ',' && str[i] !== ')') {
          token += str[i++];
        }
        token = token.trim();
        if (/^null$/i.test(token)) {
          row.push(null);
        } else if (/^-?\d+(\.\d+)?$/.test(token)) {
          row.push(Number(token));
        } else {
          row.push(token);
        }
      }
    }
    rows.push(row);
  }

  return { rows, nextIdx: i };
}

/**
 * Parse all INSERT statements in SQL dump into { tableName: [rowObj, ...] }
 */
function parseSqlDump(sql) {
  const schemas = parseTableSchemas(sql);
  const tables = {};
  const insertRegex = /INSERT\s+(?:IGNORE\s+)?INTO\s+`?(\w+)`?\s*(?:\(([^)]+)\))?\s*VALUES\s*/gi;

  let match;
  while ((match = insertRegex.exec(sql)) !== null) {
    const tableName = match[1];
    const colListRaw = match[2];
    const cols = colListRaw
      ? colListRaw.split(',').map((c) => c.trim().replace(/^`|`$/g, ''))
      : schemas[tableName] || [];

    const { rows, nextIdx } = parseValuesBlock(sql, insertRegex.lastIndex);
    insertRegex.lastIndex = nextIdx;

    if (!tables[tableName]) tables[tableName] = [];
    for (const vals of rows) {
      const obj = {};
      for (let c = 0; c < cols.length; c++) {
        obj[cols[c]] = vals[c] !== undefined ? vals[c] : null;
      }
      tables[tableName].push(obj);
    }
  }

  return tables;
}

async function run() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const sqlArg = args.find((a) => !a.startsWith('--'));
  if (!sqlArg) {
    console.error('Usage: node scripts/migrate_sql_dump_to_mongo.js <sql-file> [--dry-run]');
    process.exit(1);
  }

  const sqlPath = path.resolve(sqlArg);
  if (!fs.existsSync(sqlPath)) {
    console.error('SQL file not found:', sqlPath);
    process.exit(1);
  }

  console.log(`Reading SQL dump: ${sqlPath}`);
  const sql = fs.readFileSync(sqlPath, 'utf8');
  const tables = parseSqlDump(sql);

  console.log('\n--- Parsed MySQL Tables ---');
  for (const [name, rows] of Object.entries(tables)) {
    console.log(`  ${name}: ${rows.length} rows`);
  }

  if (dryRun) {
    console.log('\n[Dry Run] Exiting without writing to MongoDB.');
    process.exit(0);
  }

  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/academic_research';
  console.log(`\nConnecting to MongoDB: ${mongoUri}`);
  await mongoose.connect(mongoUri);

  // Maps old MySQL UUID -> MongoDB ObjectId
  const userIdMap = new Map();
  const researchIdMap = new Map();

  // 1. USERS
  const mysqlUsers = tables.users || [];
  let usersCreated = 0;
  let usersUpdated = 0;
  for (const u of mysqlUsers) {
    const email = (u.email || '').trim().toLowerCase();
    if (!email) continue;

    let existing = await User.findOne({ email });
    if (!existing && u.clerk_id) {
      existing = await User.findOne({ clerkId: u.clerk_id });
    }

    if (existing) {
      userIdMap.set(u.id, existing._id);
      let changed = false;
      if (!existing.passwordHash && u.password_hash) {
        existing.passwordHash = u.password_hash;
        changed = true;
      }
      if (!existing.clerkId && u.clerk_id) {
        existing.clerkId = u.clerk_id;
        changed = true;
      }
      if (u.role === 'super_admin' && existing.role !== 'super_admin') {
        existing.role = 'super_admin';
        changed = true;
      }
      if (changed) {
        await existing.save();
        usersUpdated++;
      }
    } else {
      const _id = toObjectId(u.id);
      userIdMap.set(u.id, _id);
      await User.collection.insertOne({
        _id,
        name: u.name || 'باحث أكاديمي',
        email,
        passwordHash: u.password_hash || undefined,
        ...(u.clerk_id ? { clerkId: u.clerk_id } : {}),
        role: u.role || 'user',
        status: u.status || 'active',
        emailVerified: Boolean(u.email_verified),
        createdAt: toDate(u.created_at),
        updatedAt: toDate(u.updated_at)
      });
      usersCreated++;
    }
  }
  console.log(`Users -> created: ${usersCreated}, merged/updated: ${usersUpdated}`);

  // 2. RESEARCHES + TOPICS + FOOTNOTES
  const mysqlResearches = tables.researches || [];
  const mysqlTopics = tables.topics || [];
  const mysqlFootnotes = tables.footnotes || [];

  // Group footnotes by topic_id (MySQL topic UUID)
  const footnotesByTopicId = new Map();
  for (const fn of mysqlFootnotes) {
    if (!footnotesByTopicId.has(fn.topic_id)) {
      footnotesByTopicId.set(fn.topic_id, []);
    }
    footnotesByTopicId.get(fn.topic_id).push({
      _id: toObjectId(fn.id),
      footnoteId: fn.id || `fn-${fn.number}`,
      number: Number(fn.number) || 1,
      marker: fn.marker || `(${fn.number || 1})`,
      text: fn.text || '',
      rawText: fn.text || '',
      sortOrder: Number(fn.sort_order) || 0
    });
  }

  // Group topics by research_id
  const topicsByResearchId = new Map();
  for (const t of mysqlTopics) {
    if (!topicsByResearchId.has(t.research_id)) {
      topicsByResearchId.set(t.research_id, []);
    }
    const fns = (footnotesByTopicId.get(t.id) || []).sort((a, b) => a.sortOrder - b.sortOrder);
    const blocks = safeJsonParse(t.blocks, []).map((b) => ({
      ...b,
      _id: b._id && /^[0-9a-fA-F]{24}$/.test(b._id) ? toObjectId(b._id) : new mongoose.Types.ObjectId()
    }));

    topicsByResearchId.get(t.research_id).push({
      _id: toObjectId(t.id),
      topicId: t.topic_id || t.id,
      order: Number(t.sort_order) || 0,
      h1Title: t.h1_title || 'موضوع',
      nodeType: 'matlab',
      status: (t.raw_content || '').trim() ? 'complete' : 'incomplete',
      rawContent: t.raw_content || '',
      blocks,
      footnotes: fns
    });
  }

  let researchesImported = 0;
  for (const r of mysqlResearches) {
    const _id = toObjectId(r.id);
    researchIdMap.set(r.id, _id);
    const mappedUserId = userIdMap.get(r.user_id) || toObjectId(r.user_id);

    const coverObj = safeJsonParse(r.cover, null) || {
      country: r.cover_country || 'جمهورية الصومال',
      university: r.cover_university || 'جامعة هرمود',
      college: r.cover_college || 'كلية الشريعة والقيادة',
      department: r.cover_department || '',
      subject: r.cover_subject || '',
      title: r.title || '',
      studentName: r.cover_student_name || '',
      level: r.cover_level || '',
      supervisor: r.cover_supervisor || '',
      academicYear: r.cover_academic_year || '',
      gregorianYear: r.cover_gregorian_year || '',
      badgeColor: r.cover_badge_color || '#38761d',
      logoUrl: r.cover_logo || '',
      coverBorderId: r.cover_border_id || 'none'
    };

    const topics = (topicsByResearchId.get(r.id) || []).sort((a, b) => a.order - b.order);

    const doc = {
      _id,
      userId: mappedUserId,
      title: r.title || coverObj.title || 'بحث بدون عنوان',
      currentStep: Number(r.current_step) || 1,
      status: r.status || 'draft',
      templateId: r.template_id || 'template-default-a4',
      borderId: r.border_id || 'none',
      fontFamily: r.font_family || 'Amiri',
      fontSize: Number(r.font_size) || 16,
      lineHeight: Number(r.line_height) || 1.8,
      cover: coverObj,
      introduction: safeJsonParse(r.introduction, { opening: '', text: '', planSummary: '' }),
      conclusion: safeJsonParse(r.conclusion, { title: 'الخاتمة', text: '', points: [] }),
      structure: safeJsonParse(r.structure, { confirmed: false, tree: [], detectedMataleeb: [] }),
      references: safeJsonParse(r.references, []),
      toc: safeJsonParse(r.toc, []),
      documentMetadata: safeJsonParse(r.document_metadata, { totalPages: 1, version: 1, lastExportedAt: null }),
      topics,
      createdAt: toDate(r.created_at),
      updatedAt: toDate(r.updated_at)
    };

    await Research.collection.updateOne(
      { _id },
      { $set: doc },
      { upsert: true }
    );
    researchesImported++;
  }
  console.log(`Researches -> imported/upserted: ${researchesImported}`);

  // 3. PAYMENTS
  let paymentsImported = 0;
  for (const p of tables.payments || []) {
    const _id = toObjectId(p.id);
    await Payment.collection.updateOne(
      { _id },
      {
        $set: {
          _id,
          userId: p.user_id ? (userIdMap.get(p.user_id) || toObjectId(p.user_id)) : null,
          researchId: p.research_id ? (researchIdMap.get(p.research_id) || toObjectId(p.research_id)) : null,
          amount: Number(p.amount) || 0,
          currency: p.currency || 'USD',
          paymentMethod: p.payment_method || 'EVC',
          customerPhone: p.customer_phone || '',
          reference: p.reference || null,
          providerRef: p.provider_ref || '',
          gateway: p.gateway || 'SOOMARPAY',
          status: p.status || 'COMPLETED',
          mode: p.mode || 'SANDBOX',
          metadata: safeJsonParse(p.metadata, {}),
          createdAt: toDate(p.created_at),
          updatedAt: toDate(p.updated_at)
        }
      },
      { upsert: true }
    );
    paymentsImported++;
  }
  console.log(`Payments -> imported/upserted: ${paymentsImported}`);

  // 4. SITE SETTINGS (preserve old site settings if present)
  if ((tables.site_settings || []).length > 0) {
    const s = tables.site_settings[0];
    const existingSettings = await SiteSettings.findOne();
    const payload = {
      websiteName: s.website_name || 'مساعد البحث الأكاديمي',
      websiteSubtitle: s.website_subtitle || 'من الفكرة إلى البحث المتكامل',
      logo: s.logo || '',
      favicon: s.favicon || '',
      defaultLanguage: s.default_language || 'ar',
      timezone: s.timezone || 'Asia/Riyadh',
      brand: safeJsonParse(s.brand, undefined),
      contact: safeJsonParse(s.contact, undefined),
      system: safeJsonParse(s.system, undefined),
      tutorialVideos: safeJsonParse(s.tutorial_videos, undefined),
      supportSettings: safeJsonParse(s.support_settings, undefined),
      pdfPayment: safeJsonParse(s.pdf_payment, undefined)
    };
    Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k]);

    if (existingSettings) {
      await SiteSettings.updateOne({ _id: existingSettings._id }, { $set: payload });
    } else {
      await SiteSettings.collection.insertOne({
        _id: toObjectId(s.id),
        ...payload,
        createdAt: toDate(s.created_at),
        updatedAt: toDate(s.updated_at)
      });
    }
    console.log('SiteSettings -> migrated');
  }

  // 5. CMS CONTENTS
  let cmsCount = 0;
  for (const c of tables.cms_contents || []) {
    if (!c.slug) continue;
    await CMSContent.collection.updateOne(
      { slug: c.slug },
      {
        $set: {
          slug: c.slug,
          title: c.title || '',
          content: safeJsonParse(c.content, {}),
          draftContent: safeJsonParse(c.draft_content, {}),
          status: c.status || 'published',
          publishedAt: c.published_at ? toDate(c.published_at) : null,
          updatedAt: toDate(c.updated_at)
        }
      },
      { upsert: true }
    );
    cmsCount++;
  }
  console.log(`CMSContents -> imported/upserted: ${cmsCount}`);

  // 6. BORDERS & TEMPLATES
  let borderCount = 0;
  for (const b of tables.borders || []) {
    const _id = toObjectId(b.id);
    await Border.collection.updateOne(
      { _id },
      {
        $set: {
          _id,
          name: b.name || 'إطار',
          svgData: b.svg_data || '',
          isActive: Boolean(b.is_active),
          isDefault: Boolean(b.is_default),
          sortOrder: Number(b.sort_order) || 0,
          createdAt: toDate(b.created_at),
          updatedAt: toDate(b.updated_at)
        }
      },
      { upsert: true }
    );
    borderCount++;
  }
  console.log(`Borders -> imported/upserted: ${borderCount}`);

  let tplCount = 0;
  for (const t of tables.templates || []) {
    const _id = toObjectId(t.id);
    await Template.collection.updateOne(
      { _id },
      {
        $set: {
          _id,
          name: t.name || 'قالب',
          config: safeJsonParse(t.config, {}),
          isActive: Boolean(t.is_active),
          createdAt: toDate(t.created_at),
          updatedAt: toDate(t.updated_at)
        }
      },
      { upsert: true }
    );
    tplCount++;
  }
  console.log(`Templates -> imported/upserted: ${tplCount}`);

  // 7. KNOWLEDGE ENTRIES
  let kbCount = 0;
  for (const k of tables.knowledge_entries || []) {
    const _id = toObjectId(k.id);
    await KnowledgeEntry.collection.updateOne(
      { _id },
      {
        $set: {
          _id,
          title: k.title || '',
          category: k.category || 'general',
          question: k.question || '',
          answer: k.answer || '',
          keywords: safeJsonParse(k.keywords, []),
          relatedVideo: k.related_video || 'none',
          priority: Number(k.priority) || 0,
          isActive: Boolean(k.is_active),
          createdAt: toDate(k.created_at),
          updatedAt: toDate(k.updated_at)
        }
      },
      { upsert: true }
    );
    kbCount++;
  }
  console.log(`KnowledgeEntries -> imported/upserted: ${kbCount}`);

  // 8. SUPPORT CONVERSATIONS
  let supCount = 0;
  for (const sc of tables.support_conversations || []) {
    const _id = toObjectId(sc.id);
    await SupportConversation.collection.updateOne(
      { _id },
      {
        $set: {
          _id,
          userId: sc.user_id ? (userIdMap.get(sc.user_id) || toObjectId(sc.user_id)) : null,
          guestId: sc.guest_id || null,
          userName: sc.user_name || '',
          userEmail: sc.user_email || '',
          researchId: sc.research_id ? (researchIdMap.get(sc.research_id) || toObjectId(sc.research_id)) : null,
          currentStep: sc.current_step || '',
          currentPage: sc.current_page || '',
          currentContext: safeJsonParse(sc.current_context, {}),
          status: sc.status || 'open',
          messages: safeJsonParse(sc.messages, []),
          lastMessageAt: sc.last_message_at ? toDate(sc.last_message_at) : null,
          lastMessagePreview: sc.last_message_preview || '',
          createdAt: toDate(sc.created_at),
          updatedAt: toDate(sc.updated_at)
        }
      },
      { upsert: true }
    );
    supCount++;
  }
  console.log(`SupportConversations -> imported/upserted: ${supCount}`);

  // 9. MEDIA
  let mediaCount = 0;
  for (const m of tables.media || []) {
    const _id = toObjectId(m.id);
    await Media.collection.updateOne(
      { _id },
      {
        $set: {
          _id,
          filename: m.filename || '',
          originalName: m.original_name || '',
          url: m.url || '',
          path: m.path || '',
          mimeType: m.mime_type || '',
          size: Number(m.size) || 0,
          type: m.type || 'document',
          uploadedBy: m.uploaded_by ? (userIdMap.get(m.uploaded_by) || toObjectId(m.uploaded_by)) : null,
          createdAt: toDate(m.created_at)
        }
      },
      { upsert: true }
    );
    mediaCount++;
  }
  console.log(`Media -> imported/upserted: ${mediaCount}`);

  // 10. ACTIVITY LOGS, AI SETTINGS & AI LOGS
  let actCount = 0;
  for (const a of tables.activity_logs || []) {
    const _id = toObjectId(a.id);
    await ActivityLog.collection.updateOne(
      { _id },
      {
        $set: {
          _id,
          userId: a.user_id ? (userIdMap.get(a.user_id) || toObjectId(a.user_id)) : null,
          userName: a.user_name || '',
          userEmail: a.user_email || '',
          action: a.action || 'activity',
          targetId: a.target_id || '',
          details: a.details || '',
          ipAddress: a.ip_address || '',
          userAgent: a.user_agent || '',
          createdAt: toDate(a.created_at)
        }
      },
      { upsert: true }
    );
    actCount++;
  }
  console.log(`ActivityLogs -> imported/upserted: ${actCount}`);

  for (const ai of tables.ai_settings || []) {
    const _id = toObjectId(ai.id);
    await AISettings.collection.updateOne(
      { _id },
      {
        $set: {
          _id,
          provider: ai.provider || 'openrouter',
          model: ai.model || 'nvidia/llama-3.1-nemotron-70b-instruct:free',
          customApiKey: ai.custom_api_key || '',
          temperature: Number(ai.temperature) || 0.1,
          active: Boolean(ai.active),
          createdAt: toDate(ai.created_at),
          updatedAt: toDate(ai.updated_at)
        }
      },
      { upsert: true }
    );
  }

  let aiLogCount = 0;
  for (const l of tables.ai_logs || []) {
    const _id = toObjectId(l.id);
    await AILog.collection.updateOne(
      { _id },
      {
        $set: {
          _id,
          userId: l.user_id ? (userIdMap.get(l.user_id) || toObjectId(l.user_id)) : null,
          researchId: l.research_id ? (researchIdMap.get(l.research_id) || toObjectId(l.research_id)) : null,
          provider: l.provider || '',
          model: l.model || '',
          task: l.task || '',
          promptSummary: l.prompt_summary || '',
          durationMs: Number(l.duration_ms) || 0,
          status: l.status || 'success',
          errorMessage: l.error_message || '',
          createdAt: toDate(l.created_at)
        }
      },
      { upsert: true }
    );
    aiLogCount++;
  }
  console.log(`AILogs -> imported/upserted: ${aiLogCount}`);

  console.log('\n=== MIGRATION COMPLETED SUCCESSFULLY ===');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
