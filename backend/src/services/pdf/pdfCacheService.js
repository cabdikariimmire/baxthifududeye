const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../../config/env');

const CACHE_DIR = path.join(config.uploadDir || './uploads', 'pdf_cache');

// Ensure cache directory exists on startup
if (!fs.existsSync(CACHE_DIR)) {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  } catch (err) {
    console.warn('[PDFCacheService] Warning creating cache dir:', err.message);
  }
}

/**
 * Computes a deterministic SHA-256 fingerprint representing all document
 * content and styling fields that influence the visual PDF output.
 * Deliberately excludes mutable timestamps (updatedAt / lastExportedAt) so
 * pre-warmed PDFs from Step 8 / Step 9 hit the cache 100% of the time (< 15ms),
 * while any actual edit to cover, intro, structure, topics, footnotes,
 * conclusion, references, TOC, border, or font produces a new hash.
 */
function computeResearchHash(research) {
  if (!research) return '';

  const safeTitle = (research.title || research.cover?.title || research.topic?.title || 'بحث أكاديمي').trim();
  const cover = research.cover || {};

  const relevantData = {
    id: String(research._id || research.id || ''),
    title: safeTitle,
    borderId: research.borderId || cover.coverBorderId || 'none',
    templateId: research.templateId || 'template-default-a4',
    fontFamily: research.fontFamily || 'default',
    cover: {
      country: cover.country || '',
      university: cover.university || '',
      college: cover.college || '',
      subject: cover.subject || '',
      subjectLabel: cover.subjectLabel || '',
      title: (cover.title || safeTitle).trim(),
      studentName: cover.studentName || '',
      studentLabel: cover.studentLabel || '',
      level: cover.level || '',
      supervisor: cover.supervisor || '',
      supervisorLabel: cover.supervisorLabel || '',
      semester: cover.semester || '',
      academicYear: cover.academicYear || '',
      gregorianYear: cover.gregorianYear || '',
      badgeColor: cover.badgeColor || '',
      logoUrl: cover.logoUrl || '',
      coverLayout: cover.coverLayout || null
    },
    introduction: {
      opening: research.introduction?.opening || '',
      text:
        research.introduction?.text ||
        research.introduction?.cleanText ||
        research.introduction?.rawText ||
        '',
      plan: research.introduction?.plan || ''
    },
    structure: research.structure?.tree || research.structure?.detectedMataleeb || [],
    topics: (research.topics || []).map((t) => ({
      id: t.structureNodeId || t.topicId || t._id || t.id,
      nodeType: t.nodeType || '',
      title: t.h1Title || t.title || '',
      introPhrase: t.introPhrase || '',
      order: t.order,
      mabhathId: t.mabhathId || null,
      rawContent: t.rawContent || t.text || '',
      blocks: (t.blocks || []).map((b) => ({ type: b.type, text: b.text || '' })),
      branches: (t.branches || []).map((b) => ({
        id: b.id,
        title: b.title || b.h1Title || '',
        text: b.rawContent || b.text || '',
        order: b.order,
        footnotes: (b.footnotes || []).map((fn) => `${fn.marker || ''}:${fn.text || ''}`)
      })),
      footnotes: (t.footnotes || []).map((fn) => `${fn.marker || ''}:${fn.text || ''}`)
    })),
    conclusion: {
      title: research.conclusion?.title || '',
      opening: research.conclusion?.opening || '',
      text: research.conclusion?.text || '',
      points: research.conclusion?.points || []
    },
    references: (research.references || []).map((r) => ({
      displayText: r.displayText || r.book || '',
      book: r.book || '',
      author: r.author || '',
      order: r.order
    })),
    toc: (research.toc || []).map((tc) => ({
      title: tc.title,
      level: tc.level,
      pageNumber: tc.pageNumber
    }))
  };

  return crypto
    .createHash('sha256')
    .update(JSON.stringify(relevantData))
    .digest('hex');
}

/**
 * Returns the expected file path for a cached PDF artifact.
 */
function getCacheFilePath(researchId, hash) {
  const safeId = String(researchId).replace(/[^a-zA-Z0-9_-]/g, '');
  const shortHash = hash.slice(0, 20);
  return path.join(CACHE_DIR, `research_${safeId}_${shortHash}.pdf`);
}

/**
 * Retrieves a valid cached PDF if available on disk.
 * Returns { filePath, hash, size, mtime, getBuffer } or null if not cached.
 */
function getCachedPDF(research) {
  try {
    const researchId = String(research._id || research.id || '');
    if (!researchId) return null;

    const hash = computeResearchHash(research);
    const filePath = getCacheFilePath(researchId, hash);

    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      if (stats.size > 1000) {
        return {
          filePath,
          hash,
          size: stats.size,
          mtime: stats.mtime,
          getBuffer: () => fs.readFileSync(filePath)
        };
      }
    }
  } catch (err) {
    console.warn('[PDFCacheService] Error reading cache:', err.message);
  }
  return null;
}

/**
 * Atomically writes a freshly generated PDF buffer into the cache.
 */
function saveCachedPDF(research, pdfBuffer) {
  if (!Buffer.isBuffer(pdfBuffer) || pdfBuffer.length < 1000) {
    return null;
  }

  try {
    const researchId = String(research._id || research.id || '');
    if (!researchId) return null;

    const hash = computeResearchHash(research);
    const filePath = getCacheFilePath(researchId, hash);
    const tempPath = `${filePath}.${Date.now()}.tmp`;

    fs.writeFileSync(tempPath, pdfBuffer);
    fs.renameSync(tempPath, filePath);

    invalidateOldCachesForResearch(researchId, hash);

    return { filePath, hash, size: pdfBuffer.length };
  } catch (err) {
    console.warn('[PDFCacheService] Error saving cache:', err.message);
    return null;
  }
}

/**
 * Invalidates (deletes) all older cached files for a specific research project,
 * keeping only the latest current hash.
 */
function invalidateOldCachesForResearch(researchId, currentHash = '') {
  try {
    const safeId = String(researchId).replace(/[^a-zA-Z0-9_-]/g, '');
    const prefix = `research_${safeId}_`;

    if (!fs.existsSync(CACHE_DIR)) return;

    const files = fs.readdirSync(CACHE_DIR);
    for (const f of files) {
      if (f.startsWith(prefix) && f.endsWith('.pdf')) {
        if (!currentHash || !f.includes(currentHash.slice(0, 20))) {
          const oldPath = path.join(CACHE_DIR, f);
          try {
            fs.unlinkSync(oldPath);
          } catch (_) {}
        }
      }
    }
  } catch (err) {
    console.warn('[PDFCacheService] Cleanup notice:', err.message);
  }
}

/**
 * Explicit invalidation called whenever research content is modified.
 */
function invalidateCache(researchId) {
  invalidateOldCachesForResearch(researchId, '');
}

module.exports = {
  computeResearchHash,
  getCachedPDF,
  saveCachedPDF,
  invalidateCache,
  CACHE_DIR
};
