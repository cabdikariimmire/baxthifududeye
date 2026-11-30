/**
 * Maktaba Shamela Official MCP Integration Service
 * Connects directly to https://mcp.shamela.ws via Model Context Protocol (MCP) JSON-RPC.
 * Searches authentic Islamic heritage books, tafsir, hadith, fiqh, and returns verified citations.
 */

const https = require('https');

/**
 * Executes a raw JSON-RPC tool call against the official Shamela MCP server
 * @param {string} toolName Name of the tool, e.g. 'shamela_find'
 * @param {object} args Arguments matching the tool's inputSchema
 * @returns {Promise<object>} Parsed JSON result
 */
function callShamelaMcp(toolName, args, timeoutMs = 25000) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: args
      }
    });

    const req = https.request('https://mcp.shamela.ws', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      },
      timeout: timeoutMs
    }, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          if (parsed.error) {
            return reject(new Error(parsed.error.message || 'خطأ في خادم الشاملة'));
          }
          resolve(parsed.result);
        } catch (err) {
          reject(new Error('تعذر قراءة استجابة خادم الشاملة'));
        }
      });
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('انتهت مهلة الاتصال بخادم المكتبة الشاملة'));
    });

    req.on('error', (err) => {
      reject(new Error(`فشل الاتصال بخادم الشاملة: ${err.message}`));
    });

    req.write(payload);
    req.end();
  });
}

/**
 * Cleans raw source text from Shamela book pages into readable academic paragraphs
 * @param {string} raw
 * @returns {string}
 */
function cleanShamelaText(raw) {
  if (!raw) return '';
  return raw
    .replace(/\[السُّؤَالُ\][\s\S]*?\[الفَتْوَى\]/g, '') // remove Q&A tags if fatwa
    .replace(/\[تَارِيخُ الْفَتْوَى\][\s\S]*/g, '')
    .replace(/ـ\[.*?\]ـ/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Formats Eastern Arabic numbers (١، ٢، ٣)
 */
function toArabicOrdinalNumber(num) {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).split('').map(d => digits[parseInt(d, 10)] || d).join('');
}

/**
 * Searches Maktaba Shamela via MCP and formats the authentic text & footnotes for instant auto-fill
 * @param {object} params
 * @param {string} params.query Search topic/question
 * @param {string} [params.difficulty='easy'] Search difficulty
 * @param {number} [params.maxSources=4] Max sources to synthesize into the direct body text
 */
async function searchShamelaAndFormat({ query, difficulty = 'easy', maxSources = 4 }) {
  const trimmed = (query || '').trim();
  if (!trimmed) {
    throw new Error('يرجى تحديد عنوان المسألة أو الكلمات الدلالية للبحث في الشاملة');
  }

  // Prepare keywords for shamela_find
  const keywords = [trimmed];

  const mcpResult = await callShamelaMcp('shamela_find', {
    keywords,
    difficulty: difficulty || 'easy'
  });

  const rawText = mcpResult?.content?.[0]?.text;
  if (!rawText) {
    throw new Error('لم يرجع خادم الشاملة أي نتائج لهذا البحث');
  }

  let shamelaData;
  try {
    shamelaData = JSON.parse(rawText);
  } catch (e) {
    throw new Error('تعذر معالجة بيانات الشاملة المسترجعة');
  }

  const rawSources = shamelaData?.evidence?.sources || [];
  if (!rawSources.length) {
    return {
      success: true,
      query: trimmed,
      title: trimmed,
      content: `لم يتم العثور على نصوص مطابقة مباشرة للعبارة «${trimmed}» في أمهات كتب الشاملة. يُرجى تجربة كلمات بحثية أكثر دقة أو صياغة فقهية بديلة.`,
      footnote: '',
      fullText: `لم يتم العثور على نصوص مطابقة مباشرة للعبارة «${trimmed}» في المكتبة الشاملة.`,
      sourcesCount: 0,
      sources: []
    };
  }

  // Select top unique, high-quality sources
  const selectedSources = [];
  const seenBooks = new Set();

  for (const src of rawSources) {
    if (selectedSources.length >= maxSources) break;
    const cleaned = cleanShamelaText(src.text);
    if (!cleaned || cleaned.length < 35) continue;

    // Extract book name from markdown citation
    const citeMarkdown = src.citation?.markdown || '';
    const bookTitleMatch = citeMarkdown.match(/\[(.*?)(?:\s*\([^)]*\))?\]/);
    const bookTitle = bookTitleMatch ? bookTitleMatch[1] : `كتاب برقم ${src.book_id}`;

    if (!seenBooks.has(bookTitle)) {
      seenBooks.add(bookTitle);
      selectedSources.push({
        book_id: src.book_id,
        page_id: src.page_id,
        bookTitle,
        cleanedText: cleaned,
        citationMarkdown: citeMarkdown,
        url: `https://shamela.ws/book/${src.book_id}/${src.page_id}`
      });
    }
  }

  // If no diverse sources, take whatever was returned
  if (!selectedSources.length && rawSources.length) {
    const first = rawSources[0];
    selectedSources.push({
      book_id: first.book_id,
      page_id: first.page_id,
      bookTitle: 'المكتبة الشاملة',
      cleanedText: cleanShamelaText(first.text),
      citationMarkdown: first.citation?.markdown || '',
      url: `https://shamela.ws/book/${first.book_id}/${first.page_id}`
    });
  }

  // Build academic paragraphs with numbered in-text footnotes: [١]، [٢]...
  const contentParagraphs = [];
  const footnoteLines = [];

  selectedSources.forEach((src, idx) => {
    const num = toArabicOrdinalNumber(idx + 1);
    
    // Create a concise, meaningful passage (up to ~350-450 characters)
    let passage = src.cleanedText;
    if (passage.length > 500) {
      const dotIndex = passage.indexOf('.', 350);
      if (dotIndex !== -1 && dotIndex < 600) {
        passage = passage.substring(0, dotIndex + 1);
      } else {
        passage = passage.substring(0, 480).trim() + '...';
      }
    }

    contentParagraphs.push(`${passage} [${num}]`);

    // Clean citation line for footnotes
    let citeStr = src.citationMarkdown.replace(/\[(.*?)\]\((.*?)\)/, '$1: $2');
    footnoteLines.push(`[${num}] ${citeStr}.`);
  });

  const contentText = contentParagraphs.join('\n\n');
  const footnoteText = footnoteLines.join('\n');

  // Full composite text ready for direct editor auto-fill
  const fullText = `${contentText}\n\nـــــــــــــــــــــــــــــــــــــــــــــــــ\nالهامش والتوثيق:\n${footnoteText}`;

  return {
    success: true,
    query: trimmed,
    title: trimmed,
    content: contentText,
    footnote: footnoteText,
    fullText,
    sourcesCount: rawSources.length,
    sources: selectedSources.map(s => ({
      bookTitle: s.bookTitle,
      citation: s.citationMarkdown,
      url: s.url
    }))
  };
}

module.exports = {
  callShamelaMcp,
  searchShamelaAndFormat
};
