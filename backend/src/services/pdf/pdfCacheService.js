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
 * aspects that influence the visual PDF output.
 * Any modification to cover, structure, topics, footnotes, fonts, borders,
 * conclusion, or bibliography changes this hash.
 */
function computeResearchHash(research) {
  if (!research) return '';

  const relevantData = {
    id: String(research._id || research.id || ''),
    title: (research.title || research.cover?.title || '').trim(),
    borderId: research.borderId || 'none',
    templateId: research.templateId || 'template-default-a4',
    fontFamily: research.fontFamily || 'amiri',
    cover: research.cover || {},
    introduction: {
      text: research.introduction?.cleanText || research.introduction?.rawText || '',
      plan: research.introduction?.plan || ''
    },
    topics: (research.topics || []).map((t) => ({
      id: t.topicId || t._id,
      title: t.title || t.h1Title,
      order: t.order,
      text: t.text || '',
      branches: (t.branches || []).map((b) => ({
        id: b.id,
        title: b.title,
        text: b.text || '',
        order: b.order,
        footnotes: (b.footnotes || []).map((fn) => fn.text || '')
      })),
      footnotes: (t.footnotes || []).map((fn) => fn.text || '')
    })),
    conclusion: {
      title: research.conclusion?.title || '',
      text: research.conclusion?.text || '',
      points: research.conclusion?.points || []
    },
    references: (research.references || []).map((r) => ({
      book: r.book || '',
      author: r.author || '',
      order: r.order
    })),
    toc: (research.toc || []).map((tc) => ({
      title: tc.title,
      pageNumber: tc.pageNumber
    })),
    updatedAt: research.updatedAt ? new Date(research.updatedAt).getTime() : 0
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
 * Returns { filePath, buffer, size, mtime } or null if not cached.
 */
function getCachedPDF(research, options = {}) {
  try {
    const researchId = String(research._id || research.id || '');
    if (!researchId) return null;

    const hash = computeResearchHash(research);
    const filePath = getCacheFilePath(researchId, hash);

    if (fs.existsSync(filePath)) {
      const stats = fs.statSync(filePath);
      // Verify file is not empty or corrupted (> 1KB)
      if (stats.size > 1000) {
        return {
          filePath,
          hash,
          size: stats.size,
          mtime: stats.mtime,
          // Return buffer only if requested; caller can stream directly from filePath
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

    // Atomic write
    fs.writeFileSync(tempPath, pdfBuffer);
    fs.renameSync(tempPath, filePath);

    // Clean up older cache files for this research to prevent disk bloat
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
