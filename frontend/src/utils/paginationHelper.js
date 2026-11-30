/**
 * Client-Side Deterministic A4 Pagination Helper
 * Mirrors backend PaginationEngine:
 * - Mathematical A4 Usable Height = 297mm - 25mm - 25mm = 247mm = 700.16pt
 * - Usable Width = 210mm - 25mm - 25mm = 160mm = 453.54pt
 * - True Arabic content-aware line wrapping & measurement
 * - Dynamic paragraph splitting & orphan prevention
 * - Page-based footnote numbering restarting at (1) on each page
 */

// Character advance metrics for Amiri Arabic font (calibrated against browser font rendering)
function getArabicCharWidthEm(char) {
  // Diacritics (Harakat / Tashkeel) take zero advance width
  if (/[\u064B-\u065F\u0670\u06D6-\u06ED]/.test(char)) {
    return 0;
  }
  // Whitespace
  if (char === ' ') return 0.32;
  if (char === '\t') return 0.60;

  // Narrowest Arabic letters: alif, lam
  if (/[ال]/.test(char)) {
    return 0.28;
  }
  // Narrow letters: baa, taa, thaa, noon, yaa, alif maksura, hamza on yaa, faa, taa marbuta
  if (/[بتثنيىئفة]/.test(char)) {
    return 0.36;
  }
  // Narrow-medium: qaaf, daal, dhaal
  if (/[قدذ]/.test(char)) {
    return 0.41;
  }
  // Medium: meem, haa, ayn, ghayn, kaaf, hamza
  if (/[مهعغكء]/.test(char)) {
    return 0.48;
  }
  // Medium-wide: waw, raa, zay
  if (/[ورز]/.test(char)) {
    return 0.56;
  }
  // Wide: jeem, haa (middle), khaa, seen, sheen, taa (emphatic), dhaa
  if (/[جحخسشطظ]/.test(char)) {
    return 0.66;
  }
  // Very wide: saad, daad
  if (/[صض]/.test(char)) {
    return 0.91;
  }
  // Digits (Arabic-Indic & Western)
  if (/[\u0660-\u06690-9]/.test(char)) {
    return 0.46;
  }
  // Punctuation
  if (/[.،؛:!؟?,\-\(\)\[\]"']/.test(char)) {
    return 0.33;
  }
  // Latin alphabet
  if (/[A-Z]/.test(char)) return 0.70;
  if (/[a-z]/.test(char)) return 0.50;

  // Default glyph fallback
  return 0.43;
}

function measureTextWidthPt(text, fontSizePt) {
  let ems = 0;
  for (let i = 0; i < text.length; i++) {
    ems += getArabicCharWidthEm(text[i]);
  }
  return ems * fontSizePt;
}

export function wrapArabicTextToLines(text, fontSizePt, containerWidthPt = 453.54) {
  if (!text) return [];
  const rawParagraphs = text.split('\n');
  const allLines = [];

  for (const p of rawParagraphs) {
    const trimmed = p.trim();
    if (!trimmed) {
      allLines.push('');
      continue;
    }

    const words = trimmed.split(/(\s+)/).filter(Boolean);
    let currentLine = '';
    let currentLineWidthPt = 0;

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (/^\s+$/.test(word)) {
        if (currentLine) {
          const spaceW = measureTextWidthPt(word, fontSizePt);
          currentLine += word;
          currentLineWidthPt += spaceW;
        }
        continue;
      }

      const cleanWord = word.replace(/\*\*/g, '').replace(/<\/?(?:b|strong)>/gi, '');
      const wordW = measureTextWidthPt(cleanWord, fontSizePt);

      if (currentLine.length === 0) {
        currentLine = word;
        currentLineWidthPt = wordW;
      } else if (currentLineWidthPt + wordW <= containerWidthPt) {
        currentLine += word;
        currentLineWidthPt += wordW;
      } else {
        allLines.push(currentLine.trimEnd());
        currentLine = word;
        currentLineWidthPt = wordW;
      }
    }

    if (currentLine) {
      allLines.push(currentLine.trimEnd());
    }
  }

  return allLines.length > 0 ? allLines : [''];
}

export const arabicIndicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function toArabicIndicDigits(num) {
  if (num === null || num === undefined) return '';
  return String(num).replace(/\d/g, (d) => arabicIndicDigits[parseInt(d, 10)]);
}

export function parseArabicIndicDigits(str) {
  if (str === null || str === undefined) return NaN;
  const normalized = String(str).replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  const digitsOnly = normalized.replace(/[^\d]/g, '');
  return digitsOnly ? parseInt(digitsOnly, 10) : NaN;
}

export function paginateTopicContent({
  title = '',
  h1Title = '',
  topicId = '',
  blocks = [],
  footnotes = [],
  startPageNumber = 3
}) {
  // Physical A4 Dimensions (210mm × 297mm)
  const pageWidthPt = 595.28;  // 210mm
  const pageHeightPt = 841.89; // 297mm
  const topMarginPt = 32.6;    // 11.5mm (matches CSS .a4-content-layer top: 11.5mm)
  const bottomMarginPt = 68.03;// 24mm
  const sideMarginPt = 70.87;  // 25mm

  const contentWidthPt = 453.54; // 160mm printable width
  const usableHeightPt = 741.26; // 841.89 - 32.6 - 68.03 = 741.26pt (261.5mm usable)
  const maxContentHeightPt = usableHeightPt;

  const headingFontSizePt = 18;
  const headingLineHeightPt = 24.3;  // 18pt * 1.35
  const headingMarginTopPt = 8.0;
  const headingMarginBottomPt = 8.0;

  const subheadingFontSizePt = 17;
  const subheadingLineHeightPt = 23.0;// 17pt * 1.35
  const subheadingMarginTopPt = 10.0;
  const subheadingMarginBottomPt = 8.0;

  const bodyFontSizePt = 16;
  const bodyLineHeightPt = 24.0;     // 16pt * 1.5 (matches CSS leading-[1.5])
  const bodyMarginBottomPt = 6.0;

  const footnoteFontSizePt = 12;
  const footnoteLineHeightPt = 16.2; // 12pt * 1.35
  const footnoteMarginBottomPt = 4.0;
  // Measured occupied height of the actual A4 preview footnote separator
  const footnoteSeparatorHeightPt = 19.125;

  const estimateBlockHeight = (block) => {
    if (!block) return 0;
    if (block.type === 'spacer') return bodyLineHeightPt;
    if (!block.text) return 0;
    const text = block.text.trim();
    if (!text) {
      if (block.type === 'spacer') return bodyLineHeightPt;
      return 0;
    }

    if (block.type === 'h1' || block.type === 'mabhath') {
      const lines = wrapArabicTextToLines(text, headingFontSizePt, contentWidthPt);
      const lineCount = Math.max(1, lines.length);
      return (lineCount * headingLineHeightPt) + headingMarginTopPt + headingMarginBottomPt;
    }
    if (block.type === 'h2' || block.type === 'matlab') {
      const lines = wrapArabicTextToLines(text, subheadingFontSizePt, contentWidthPt);
      const lineCount = Math.max(1, lines.length);
      return (lineCount * subheadingLineHeightPt) + subheadingMarginTopPt + subheadingMarginBottomPt;
    }
    if (block.type === 'h3' || block.type === 'branch') {
      const lines = wrapArabicTextToLines(text, subheadingFontSizePt, contentWidthPt);
      const lineCount = Math.max(1, lines.length);
      return (lineCount * 20.0) + 16.0;
    }
    if (block.type === 'intro_phrase') {
      const lines = wrapArabicTextToLines(text, bodyFontSizePt, contentWidthPt);
      const lineCount = Math.max(1, lines.length);
      return (lineCount * bodyLineHeightPt) + 4.0 + 8.0;
    }
    if (block.type === 'quote') {
      const lines = wrapArabicTextToLines(text, bodyFontSizePt, contentWidthPt - 20);
      const lineCount = Math.max(1, lines.length);
      return (lineCount * bodyLineHeightPt) + 16.0;
    }

    const lines = wrapArabicTextToLines(text, bodyFontSizePt, contentWidthPt);
    const lineCount = Math.max(1, lines.length);
    return (lineCount * bodyLineHeightPt) + bodyMarginBottomPt;
  };

  const estimateFootnoteHeight = (fn) => {
    const text = typeof fn === 'string' ? fn : (fn.text || '');
    if (!text.trim()) return 0;
    const lines = wrapArabicTextToLines(text, footnoteFontSizePt, contentWidthPt);
    const lineCount = Math.max(1, lines.length);
    return Math.max(22.0, (lineCount * footnoteLineHeightPt) + footnoteMarginBottomPt);
  };

  const splitParagraph = (text, availableHeightPt) => {
    const minRequired = (bodyLineHeightPt * 2) + bodyMarginBottomPt;
    if (availableHeightPt < minRequired) {
      return { part1: null, part2: text };
    }

    const maxFitLines = Math.floor((availableHeightPt - bodyMarginBottomPt) / bodyLineHeightPt);
    if (maxFitLines < 2) {
      return { part1: null, part2: text };
    }

    const wrappedLines = wrapArabicTextToLines(text, bodyFontSizePt, contentWidthPt);
    let effectiveFitLines = maxFitLines;
    if (wrappedLines.length <= effectiveFitLines) {
      const actualH = estimateBlockHeight({ type: 'paragraph', text });
      if (actualH <= availableHeightPt) {
        return { part1: text, part2: null };
      }
      effectiveFitLines = Math.min(maxFitLines, wrappedLines.length - 1);
      if (effectiveFitLines < 2) {
        return { part1: null, part2: text };
      }
    }

    const candidateLines = wrappedLines.slice(0, effectiveFitLines);
    const candidateWordText = candidateLines.join(' ');
    const candidateCharLimit = candidateWordText.length;

    // Search for best linguistic breakpoint:
    // 1. Sentence delimiter in later candidate text
    let splitIdx = -1;
    const sentenceDelimiters = ['. ', '! ', '؟ ', '.\n', '!\n', '؟\n', '\n\n', '\n'];
    for (const delim of sentenceDelimiters) {
      const idx = text.lastIndexOf(delim, candidateCharLimit);
      if (idx > candidateCharLimit * 0.70 && idx > splitIdx) {
        splitIdx = idx + delim.length;
      }
    }

    // 2. Clause boundaries (، ؛ : ) in later candidate text
    if (splitIdx === -1) {
      const clauseDelimiters = ['، ', '؛ ', ': '];
      for (const delim of clauseDelimiters) {
        const idx = text.lastIndexOf(delim, candidateCharLimit);
        if (idx > candidateCharLimit * 0.75 && idx > splitIdx) {
          splitIdx = idx + delim.length;
        }
      }
    }

    // 3. Sentence delimiter in earlier part (55%-70%) if no late delimiter
    if (splitIdx === -1) {
      for (const delim of sentenceDelimiters) {
        const idx = text.lastIndexOf(delim, candidateCharLimit);
        if (idx > candidateCharLimit * 0.55 && idx > splitIdx) {
          splitIdx = idx + delim.length;
        }
      }
    }

    // 4. Clause delimiter in earlier part (60%-75%) if no sentence delimiter
    if (splitIdx === -1) {
      const clauseDelimiters = ['، ', '؛ ', ': '];
      for (const delim of clauseDelimiters) {
        const idx = text.lastIndexOf(delim, candidateCharLimit);
        if (idx > candidateCharLimit * 0.60 && idx > splitIdx) {
          splitIdx = idx + delim.length;
        }
      }
    }

    // 5. Word boundary (clean space nearest candidateCharLimit)
    if (splitIdx === -1) {
      const spaceIdx = text.lastIndexOf(' ', candidateCharLimit);
      if (spaceIdx > candidateCharLimit * 0.75) {
        splitIdx = spaceIdx + 1;
      }
    }

    // Fallback: nearest space
    if (splitIdx <= 0 || splitIdx >= text.length) {
      const anySpace = text.lastIndexOf(' ', candidateCharLimit);
      splitIdx = anySpace > 0 ? anySpace + 1 : candidateCharLimit;
    }

    const part1 = text.substring(0, splitIdx).trim();
    const part2 = text.substring(splitIdx).trim();

    const p1Height = estimateBlockHeight({ type: 'paragraph', text: part1 });
    if (p1Height > availableHeightPt && maxFitLines > 2) {
      return splitParagraph(text, (maxFitLines - 1) * bodyLineHeightPt + bodyMarginBottomPt);
    }

    return { part1, part2 };
  };

  const resolveFootnote = (key, block) => {
    if (!key) return null;
    const bTopicId = (block && block.topicId) || topicId;
    if (bTopicId) {
      const scoped = footnoteMap.get(`${bTopicId}::${key}`);
      if (scoped) return scoped;
    }
    return footnoteMap.get(key);
  };

  const extractFootnotesFromText = (text, block) => {
    if (!text) return [];
    const matched = [];
    const seen = new Set();
    const matches = text.match(/\((\d+|[\u0660-\u0669]+)\)/g) || [];
    matches.forEach((m) => {
      const rawDigits = m.replace(/[()]/g, '');
      const parsedNum = parseArabicIndicDigits(rawDigits);
      const fnObj = resolveFootnote(m, block) || resolveFootnote(rawDigits, block) || resolveFootnote(String(parsedNum), block) || resolveFootnote(`(${parsedNum})`, block);
      if (fnObj && !seen.has(fnObj.footnoteId)) {
        seen.add(fnObj.footnoteId);
        matched.push(fnObj);
      }
    });
    return matched;
  };

  const pages = [];
  let currentPageBlocks = [];
  let currentFootnoteItems = [];
  let currentBodyHeight = 0;
  let currentFootnotesHeight = 0;
  let pageNumber = startPageNumber;

  const footnoteMap = new Map();
  const footnoteOrderMap = new Map();
  const allAssignedFootnoteIds = new Set();

  footnotes.forEach((fn, idx) => {
    const stableId = fn.footnoteId || fn.id || `fn-${topicId || 't'}-${idx + 1}`;
    let fnNum = fn.originalNumber || fn.number;
    if (fn.marker) {
      const parsed = parseArabicIndicDigits(fn.marker);
      if (!isNaN(parsed) && parsed > 0) fnNum = parsed;
    }
    if (!fnNum || isNaN(fnNum)) fnNum = idx + 1;
    const fnNumAr = toArabicIndicDigits(fnNum);
    const tId = fn.topicId || topicId;

    const entry = {
      ...fn,
      footnoteId: stableId,
      id: stableId,
      topicId: tId,
      originalNumber: fnNum,
      number: fnNum,
      marker: fn.marker || `(${fnNum})`,
      text: fn.text || ''
    };
    footnoteMap.set(stableId, entry);
    if (fn.id) footnoteMap.set(fn.id, entry);
    if (fn.footnoteId) footnoteMap.set(fn.footnoteId, entry);

    if (tId) {
      footnoteMap.set(`${tId}::${fnNum}`, entry);
      footnoteMap.set(`${tId}::(${fnNum})`, entry);
      footnoteMap.set(`${tId}::${fnNumAr}`, entry);
      footnoteMap.set(`${tId}::(${fnNumAr})`, entry);
      if (fn.marker) {
        footnoteMap.set(`${tId}::${fn.marker}`, entry);
        footnoteMap.set(`${tId}::${fn.marker.replace(/[()]/g, '')}`, entry);
      }
    }

    if (!footnoteMap.has(String(fnNum))) footnoteMap.set(String(fnNum), entry);
    if (!footnoteMap.has(`(${fnNum})`)) footnoteMap.set(`(${fnNum})`, entry);
    if (!footnoteMap.has(fnNumAr)) footnoteMap.set(fnNumAr, entry);
    if (!footnoteMap.has(`(${fnNumAr})`)) footnoteMap.set(`(${fnNumAr})`, entry);
    if (fn.marker) {
      if (!footnoteMap.has(fn.marker)) footnoteMap.set(fn.marker, entry);
      if (!footnoteMap.has(fn.marker.replace(/[()]/g, ''))) footnoteMap.set(fn.marker.replace(/[()]/g, ''), entry);
    }
    if (!footnoteMap.has(String(idx + 1))) footnoteMap.set(String(idx + 1), entry);
    if (!footnoteMap.has(`(${idx + 1})`)) footnoteMap.set(`(${idx + 1})`, entry);

    footnoteOrderMap.set(stableId, idx);
    if (fn.id) footnoteOrderMap.set(fn.id, idx);
    if (fn.footnoteId) footnoteOrderMap.set(fn.footnoteId, idx);
  });

  const commitPage = () => {
    if (currentPageBlocks.length === 0 && currentFootnoteItems.length === 0 && blockQueue.length > 0) return;
    if (currentPageBlocks.length === 0 && currentFootnoteItems.length === 0 && footnotes.length === 0) return;

    const orderedPageFootnotes = [];
    const seenIds = new Set();

    currentPageBlocks.forEach((b) => {
      if (b.footnoteRefs && Array.isArray(b.footnoteRefs)) {
        b.footnoteRefs.forEach((ref) => {
          const refId = typeof ref === 'string' ? ref : ref.footnoteId;
          const fnObj = resolveFootnote(refId, b);
          if (fnObj && !seenIds.has(fnObj.footnoteId)) {
            seenIds.add(fnObj.footnoteId);
            allAssignedFootnoteIds.add(fnObj.footnoteId);
            orderedPageFootnotes.push(fnObj);
          }
        });
      }

      if (b.text) {
        const matches = b.text.match(/\((\d+|[\u0660-\u0669]+)\)/g) || [];
        matches.forEach((m) => {
          const rawDigits = m.replace(/[()]/g, '');
          const parsedNum = parseArabicIndicDigits(rawDigits);
          const fnObj = resolveFootnote(m, b) || resolveFootnote(rawDigits, b) || resolveFootnote(String(parsedNum), b) || resolveFootnote(`(${parsedNum})`, b);
          if (fnObj && !seenIds.has(fnObj.footnoteId)) {
            seenIds.add(fnObj.footnoteId);
            allAssignedFootnoteIds.add(fnObj.footnoteId);
            orderedPageFootnotes.push(fnObj);
          }
        });
      }
    });

    currentFootnoteItems.forEach((fn) => {
      if (!seenIds.has(fn.footnoteId)) {
        seenIds.add(fn.footnoteId);
        allAssignedFootnoteIds.add(fn.footnoteId);
        orderedPageFootnotes.push(fn);
      }
    });

    orderedPageFootnotes.sort((a, b) => {
      const orderA = footnoteOrderMap.has(a.footnoteId) ? footnoteOrderMap.get(a.footnoteId) : (footnoteOrderMap.has(a.id) ? footnoteOrderMap.get(a.id) : 999);
      const orderB = footnoteOrderMap.has(b.footnoteId) ? footnoteOrderMap.get(b.footnoteId) : (footnoteOrderMap.has(b.id) ? footnoteOrderMap.get(b.id) : 999);
      return orderA - orderB;
    });

    const markerReplacementMap = new Map();
    const finalPageFootnotes = orderedPageFootnotes.map((fn, idx) => {
      const localNum = idx + 1;
      const localNumAr = toArabicIndicDigits(localNum);
      const origNum = fn.originalNumber || (idx + 1);
      const origNumAr = toArabicIndicDigits(origNum);

      markerReplacementMap.set(String(origNum), localNumAr);
      markerReplacementMap.set(origNumAr, localNumAr);
      if (fn.marker) {
        const raw = fn.marker.replace(/[()]/g, '');
        markerReplacementMap.set(raw, localNumAr);
      }

      return {
        id: fn.footnoteId,
        footnoteId: fn.footnoteId,
        number: localNum,
        numberAr: localNumAr,
        marker: `(${localNumAr})`,
        markerAr: `(${localNumAr})`,
        text: fn.text || '',
        source: fn.source || {},
        originalNumber: origNum
      };
    });

    // Safe single-pass regex replacement
    const finalPageBlocks = currentPageBlocks.map((b) => {
      if (!b.text) return b;
      const rewrittenText = b.text.replace(/\((\d+|[\u0660-\u0669]+)\)/g, (fullMatch, digits) => {
        const targetNum = markerReplacementMap.get(digits);
        if (targetNum !== undefined) {
          return `(${targetNum})`;
        }
        return fullMatch;
      });
      return {
        ...b,
        text: rewrittenText
      };
    });

    pages.push({
      pageNumber,
      pageNumberAr: toArabicIndicDigits(pageNumber),
      pageType: 'topic',
      title: title || h1Title,
      topicId,
      anchorId: `page-${pageNumber}`,
      blocks: finalPageBlocks,
      footnotes: finalPageFootnotes,
      debugContentHeight: currentBodyHeight,
      debugFootnoteHeight: currentFootnotesHeight
    });

    pageNumber++;
    currentPageBlocks = [];
    currentFootnoteItems = [];
    currentBodyHeight = 0;
    currentFootnotesHeight = 0;
  };

  const blockQueue = [...blocks];

  while (blockQueue.length > 0) {
    const block = blockQueue.shift();
    const blockHeight = estimateBlockHeight(block);

    const blockFootnotes = [];
    if (block.footnoteRefs && Array.isArray(block.footnoteRefs)) {
      block.footnoteRefs.forEach((ref) => {
        const refId = typeof ref === 'string' ? ref : ref.footnoteId;
        const fnObj = resolveFootnote(refId, block);
        if (fnObj && !currentFootnoteItems.some(f => f.footnoteId === fnObj.footnoteId)) {
          blockFootnotes.push(fnObj);
        }
      });
    } else if (block.text) {
      const markerMatches = block.text.match(/\((\d+|[\u0660-\u0669]+)\)/g) || [];
      markerMatches.forEach((m) => {
        const rawDigits = m.replace(/[()]/g, '');
        const parsedNum = parseArabicIndicDigits(rawDigits);
        const fnObj = resolveFootnote(m, block) || resolveFootnote(rawDigits, block) || resolveFootnote(String(parsedNum), block) || resolveFootnote(`(${parsedNum})`, block);
        if (fnObj && !currentFootnoteItems.some(f => f.footnoteId === fnObj.footnoteId)) {
          blockFootnotes.push(fnObj);
        }
      });
    }

    let additionalFnHeight = 0;
    if (currentFootnoteItems.length === 0 && blockFootnotes.length > 0) {
      additionalFnHeight += footnoteSeparatorHeightPt;
    }
    blockFootnotes.forEach((fn) => {
      additionalFnHeight += estimateFootnoteHeight(fn);
    });

    const totalProjectedHeight = currentBodyHeight + blockHeight + currentFootnotesHeight + additionalFnHeight;
    const isHeadingBlock = block.type === 'h1' || block.type === 'h2' || block.type === 'h3' ||
      block.type === 'mabhath' || block.type === 'matlab' || block.type === 'branch';

    // Heading orphan prevention: heading must have room for at least 1 line of body text (~30.8pt)
    const minHeadingRoom = isHeadingBlock ? (blockHeight + (bodyLineHeightPt * 1) + bodyMarginBottomPt) : blockHeight;
    const totalProjectedWithMinRoom = currentBodyHeight + minHeadingRoom + currentFootnotesHeight + additionalFnHeight;

    // =========================================================================
    // MATALAB & MABHATH PAGE BOUNDARY RULES:
    // 1. If a Mabhath starts, its opening block must fit or break.
    // 2. A Matlab must NEVER share the same page with another Matlab.
    //    When a Matlab begins:
    //    - If it is the first Matlab under a Mabhath, it attaches directly to the Mabhath opening.
    //    - If the page already has content from a previous Matlab (or previous section),
    //      FORCE a new A4 page boundary for this Matlab!
    //    Note: This rule applies ONLY to topic sections, NOT to introduction or conclusion.
    // =========================================================================
    const isIntroOrConclusion = topicId === 'introduction' || topicId === 'conclusion';
    const isMabhathStart = !isIntroOrConclusion && (block.type === 'mabhath' || (block.type === 'h1' && /^(المبحث|مبحث)/.test(block.text || '')));
    const isMatlabHeading = !isIntroOrConclusion && (block.type === 'matlab' || (block.type === 'h1' && /^(المطلب|مطلب)/.test(block.text || '')) ||
      ((block.type === 'h2' || !block.type) && /^(المطلب|مطلب)(\s+|[:：\-–—.]\s*)/.test(block.text || '')));

    if (isMatlabHeading && currentPageBlocks.length > 0) {
      const hasMabhathOnCurrentPage = currentPageBlocks.some((b) =>
        b.type === 'mabhath' || (b.type === 'h1' && /^(المبحث|مبحث)/.test(b.text || ''))
      );
      const hasPreviousMatlabOnCurrentPage = currentPageBlocks.some((b) =>
        b.type === 'matlab' || /^(المطلب|مطلب)(\s+|[:：\-–—.]\s*)/.test(b.text || '')
      );

      if (hasPreviousMatlabOnCurrentPage || !hasMabhathOnCurrentPage) {
        blockQueue.unshift(block);
        commitPage();
        continue;
      }
    }

    if (isMabhathStart && currentPageBlocks.length > 0) {
      let combinedOpeningHeight = blockHeight;
      let combinedFnHeight = additionalFnHeight;

      for (let i = 0; i < blockQueue.length; i++) {
        const nextBlock = blockQueue[i];
        const isNextMb = nextBlock.type === 'mabhath' || (nextBlock.type === 'h1' && /^(المبحث|مبحث)/.test(nextBlock.text || ''));
        if (isNextMb) break;

        const nextHeight = estimateBlockHeight(nextBlock);
        combinedOpeningHeight += nextHeight;

        let nextBlockFns = [];
        if (nextBlock.footnoteRefs && Array.isArray(nextBlock.footnoteRefs)) {
          nextBlock.footnoteRefs.forEach((ref) => {
            const refId = typeof ref === 'string' ? ref : ref.footnoteId;
            const fnObj = resolveFootnote(refId, nextBlock);
            if (fnObj && !currentFootnoteItems.some(f => f.footnoteId === fnObj.footnoteId)) {
              nextBlockFns.push(fnObj);
            }
          });
        } else if (nextBlock.text) {
          const matches = nextBlock.text.match(/\((\d+|[\u0660-\u0669]+)\)/g) || [];
          matches.forEach((m) => {
            const raw = m.replace(/[()]/g, '');
            const parsed = parseArabicIndicDigits(raw);
            const fnObj = resolveFootnote(m, nextBlock) || resolveFootnote(raw, nextBlock) || resolveFootnote(String(parsed), nextBlock) || resolveFootnote(`(${parsed})`, nextBlock);
            if (fnObj && !currentFootnoteItems.some(f => f.footnoteId === fnObj.footnoteId)) {
              nextBlockFns.push(fnObj);
            }
          });
        }

        if (currentFootnoteItems.length === 0 && combinedFnHeight === 0 && nextBlockFns.length > 0) {
          combinedFnHeight += footnoteSeparatorHeightPt;
        }
        nextBlockFns.forEach((fn) => {
          combinedFnHeight += estimateFootnoteHeight(fn);
        });

        const isNextMatlab = nextBlock.type === 'matlab' || nextBlock.type === 'h2' || /^(المطلب|مطلب)/.test(nextBlock.text || '');
        if (isNextMatlab) {
          break;
        }
      }

      const minBodyRoom = (bodyLineHeightPt * 1) + bodyMarginBottomPt;
      const totalOpeningNeeded = currentBodyHeight + combinedOpeningHeight + minBodyRoom + currentFootnotesHeight + combinedFnHeight;

      if (totalOpeningNeeded > usableHeightPt) {
        blockQueue.unshift(block);
        commitPage();
        continue;
      }
    }

    const footnoteSafetyBufferPt = 0;
    const effectiveUsableHeightPt = usableHeightPt;

    if (totalProjectedHeight <= effectiveUsableHeightPt && (!isHeadingBlock || currentPageBlocks.length === 0 || totalProjectedWithMinRoom <= effectiveUsableHeightPt)) {
      currentPageBlocks.push(block);
      currentBodyHeight += blockHeight;
      if (blockFootnotes.length > 0) {
        currentFootnoteItems.push(...blockFootnotes);
        currentFootnotesHeight += additionalFnHeight;
      }
    } else {
      // Block does not fit in remaining usable space
      // Base text available space on actual current page footprint (with footnote safety buffer respected)
      const baseTextAvailable = effectiveUsableHeightPt - currentBodyHeight - currentFootnotesHeight;
      const minRequired = (bodyLineHeightPt * 2) + bodyMarginBottomPt;

      if (block.type === 'paragraph' && block.text.length > 40 && baseTextAvailable >= minRequired) {
        let targetTextBudget = baseTextAvailable;
        let splitResult = splitParagraph(block.text, targetTextBudget);
        let validSplit = null;
        let validP1Fns = [];
        let validP1FnH = 0;
        let validP1Height = 0;

        // If splitParagraph returned the full block (no part2) because text alone fits without footnote height:
        if (splitResult && splitResult.part1 && !splitResult.part2) {
          const maxL = Math.floor((targetTextBudget - bodyMarginBottomPt) / bodyLineHeightPt);
          const wrapped = wrapArabicTextToLines(block.text, bodyFontSizePt, contentWidthPt);
          const fitLines = Math.min(maxL, wrapped.length - 1);
          if (fitLines >= 2) {
            splitResult = splitParagraph(block.text, fitLines * bodyLineHeightPt + bodyMarginBottomPt);
          }
        }

        while (splitResult && splitResult.part1 && splitResult.part2 && splitResult.part1.length > 15) {
          const p1Height = estimateBlockHeight({ type: 'paragraph', text: splitResult.part1 });
          const p1Fns = extractFootnotesFromText(splitResult.part1);
          let p1FnH = 0;
          const newFns = p1Fns.filter(fn => !currentFootnoteItems.some(f => f.footnoteId === fn.footnoteId));
          if (currentFootnotesHeight === 0 && newFns.length > 0) {
            p1FnH += footnoteSeparatorHeightPt;
          }
          newFns.forEach((f) => { p1FnH += estimateFootnoteHeight(f); });

          if (p1Height + p1FnH <= baseTextAvailable) {
            validSplit = splitResult;
            validP1Fns = newFns;
            validP1FnH = p1FnH;
            validP1Height = p1Height;
            break;
          } else {
            targetTextBudget = baseTextAvailable - p1FnH;
            if (targetTextBudget < minRequired) break;
            const maxL = Math.floor((targetTextBudget - bodyMarginBottomPt) / bodyLineHeightPt);
            const wrapped = wrapArabicTextToLines(block.text, bodyFontSizePt, contentWidthPt);
            const fitLines = Math.min(maxL, wrapped.length - 1);
            if (fitLines < 2) break;
            splitResult = splitParagraph(block.text, fitLines * bodyLineHeightPt + bodyMarginBottomPt);
          }
        }

        if (validSplit) {
          currentPageBlocks.push({ ...block, text: validSplit.part1 });
          currentBodyHeight += validP1Height;
          if (validP1Fns.length > 0) {
            currentFootnoteItems.push(...validP1Fns);
            currentFootnotesHeight += validP1FnH;
          }
          blockQueue.unshift({ ...block, text: validSplit.part2 });
          commitPage();
          continue;
        }
      }

      if (currentPageBlocks.length > 0) {
        blockQueue.unshift(block);
        commitPage();
      } else {
        if (block.type === 'paragraph' && blockHeight > usableHeightPt) {
          let targetBudget = usableHeightPt;
          let splitResult = splitParagraph(block.text, targetBudget);
          let validSplit = null;
          let validP1Fns = [];
          let validP1FnH = 0;
          let validP1Height = 0;

          if (splitResult && splitResult.part1 && !splitResult.part2) {
            const maxL = Math.floor((targetBudget - bodyMarginBottomPt) / bodyLineHeightPt);
            const wrapped = wrapArabicTextToLines(block.text, bodyFontSizePt, contentWidthPt);
            const fitLines = Math.min(maxL, wrapped.length - 1);
            if (fitLines >= 2) {
              splitResult = splitParagraph(block.text, fitLines * bodyLineHeightPt + bodyMarginBottomPt);
            }
          }

          while (splitResult && splitResult.part1 && splitResult.part2) {
            const p1Height = estimateBlockHeight({ type: 'paragraph', text: splitResult.part1 });
            const p1Fns = extractFootnotesFromText(splitResult.part1);
            let p1FnH = 0;
            if (p1Fns.length > 0) p1FnH += footnoteSeparatorHeightPt;
            p1Fns.forEach((f) => { p1FnH += estimateFootnoteHeight(f); });

            if (p1Height + p1FnH <= usableHeightPt) {
              validSplit = splitResult;
              validP1Fns = p1Fns;
              validP1FnH = p1FnH;
              validP1Height = p1Height;
              break;
            } else {
              targetBudget = usableHeightPt - p1FnH;
              if (targetBudget < minRequired) break;
              const maxL = Math.floor((targetBudget - bodyMarginBottomPt) / bodyLineHeightPt);
              const wrapped = wrapArabicTextToLines(block.text, bodyFontSizePt, contentWidthPt);
              const fitLines = Math.min(maxL, wrapped.length - 1);
              if (fitLines < 2) break;
              splitResult = splitParagraph(block.text, fitLines * bodyLineHeightPt + bodyMarginBottomPt);
            }
          }

          if (validSplit) {
            currentPageBlocks.push({ ...block, text: validSplit.part1 });
            currentBodyHeight += validP1Height;
            if (validP1Fns.length > 0) {
              currentFootnoteItems.push(...validP1Fns);
              currentFootnotesHeight += validP1FnH;
            }
            blockQueue.unshift({ ...block, text: validSplit.part2 });
            commitPage();
            continue;
          }
        }

        currentPageBlocks.push(block);
        currentBodyHeight += blockHeight;
        if (blockFootnotes.length > 0) {
          currentFootnoteItems.push(...blockFootnotes);
          currentFootnotesHeight += additionalFnHeight;
        }
        commitPage();
      }
    }
  }

  commitPage();

  if (pages.length >= 2) {
    const lastPage = pages[pages.length - 1];
    const prevPage = pages[pages.length - 2];
    const lastPageHeight = lastPage.debugContentHeight || 0;
    const prevPageHeight = prevPage.debugContentHeight || 0;
    const combinedHeight = prevPageHeight + lastPageHeight;
    const hasHeadingOnLast = lastPage.blocks.some(b => b.type === 'matlab' || b.type === 'mabhath' || (b.type === 'h1' && /^(المطلب|مطلب|المبحث|مبحث)/.test(b.text || '')));
    const hasFootnotesOnLast = Boolean(lastPage.footnotes && lastPage.footnotes.length > 0);

    if (!hasHeadingOnLast && lastPage.blocks.length <= 2 && !hasFootnotesOnLast && (combinedHeight <= usableHeightPt + 36 || lastPageHeight <= 75)) {
      prevPage.blocks.push(...lastPage.blocks);
      prevPage.debugContentHeight = combinedHeight;
      pages.pop();
      pageNumber--;
    }
  }

  return pages.length > 0 ? pages : [{
    pageNumber: startPageNumber,
    pageNumberAr: String(startPageNumber),
    pageType: 'topic',
    title: title || h1Title,
    topicId,
    anchorId: `page-${startPageNumber}`,
    blocks: blocks,
    footnotes: footnotes
  }];
}

/**
 * Paginates Introduction & Research Plan into 1 or more A4 pages
 */
export function paginateIntroductionContent({
  title = 'المقدمة وخطة البحث',
  opening = '',
  content = '',
  text = '',
  startPageNumber = 2
}) {
  let fullText = content || text || '';
  if (opening && !fullText.includes('الحمد لله رب العالمين')) {
    fullText = `${opening}\n\n${fullText}`;
  }

  const lines = fullText
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean);

  const blocks = [
    { type: 'h1', text: title }
  ];

  lines.forEach((line) => {
    const cleanLine = line.replace(/^#{1,6}\s*/, '').trim();
    if (!cleanLine) return;

    const isMarkdownHeading = /^#{1,6}\s+/.test(line);
    const isAcademicMatlab = /^(المطلب|مطلب)(\s+|[:：\-–—.]\s*)/.test(cleanLine);
    const isAcademicMabhath = /^(المبحث|مبحث)(\s+|[:：\-–—.]\s*)/.test(cleanLine);
    const isAcademicBranch = /^(الفرع|فرع)(\s+|[:：\-–—.]\s*)/.test(cleanLine);
    const isPlanHeading = /^(خطة البحث|هيكل البحث|خطة الدراسة)(\s*[:：\-–—.]?\s*)$/.test(cleanLine);

    if (isPlanHeading) {
      blocks.push({ type: 'h2', text: cleanLine });
    } else if (isAcademicMabhath || isAcademicMatlab || isAcademicBranch) {
      // In the introduction, Mabhath/Matlab/Branch mentions belong to the research outline/plan,
      // not chapter headings. Rendering them as full H2 headings inflates spacing and triggers blank pages.
      blocks.push({ type: 'paragraph', text: cleanLine });
    } else if (isMarkdownHeading) {
      blocks.push({ type: 'h2', text: cleanLine });
    } else {
      blocks.push({ type: 'paragraph', text: cleanLine });
    }
  });

  const paginated = paginateTopicContent({
    title,
    h1Title: title,
    topicId: 'introduction',
    blocks,
    footnotes: [],
    startPageNumber
  });

  // Smart-Fit for Introduction: prevent 1-2 orphan lines on a trailing page
  if (paginated.length === 2) {
    const page2 = paginated[1];
    const page1 = paginated[0];
    const page2Blocks = page2.blocks || [];
    const page2Height = page2.debugContentHeight || 0;
    const combinedHeight = (page1.debugContentHeight || 0) + page2Height;
    if (page2Blocks.length <= 2 && (combinedHeight <= 745 || page2Height <= 65)) {
      page1.blocks = [...(page1.blocks || []), ...page2Blocks];
      page1.debugContentHeight = combinedHeight;
      paginated.pop();
    }
  }

  return paginated.map((p, idx) => ({
    ...p,
    pageType: 'introduction',
    title: idx === 0 ? title : `${title} (تابع)`,
    isContinuation: idx > 0,
    data: {
      title,
      text: fullText,
      content: fullText,
      paragraphs: (p.blocks || [])
        .filter((b) => b.type === 'paragraph' || b.type === 'h2' || b.type === 'h3')
        .map((b) => b.text)
    }
  }));
}

/**
 * Paginates Conclusion into 1 or more A4 pages
 */
export function paginateConclusionContent({
  title = 'الخاتمة',
  opening = '',
  points = [],
  startPageNumber = 6
}) {
  const defaultOpening = opening || '';
  const validPoints = (points || []).filter((pt) => pt && pt.trim());

  const blocks = [
    { type: 'h1', text: title },
    ...(defaultOpening.trim() ? [{ type: 'paragraph', text: defaultOpening }] : []),
    ...validPoints.map((pt, idx) => ({
      type: 'paragraph',
      text: `.${toArabicIndicDigits(idx + 1)} ${pt}`
    }))
  ];

  const paginated = paginateTopicContent({
    title,
    h1Title: title,
    topicId: 'conclusion',
    blocks,
    footnotes: [],
    startPageNumber
  });

  return paginated.map((p, idx) => ({
    ...p,
    pageType: 'conclusion',
    title: idx === 0 ? title : `${title} (تابع)`,
    isContinuation: idx > 0,
    data: {
      title,
      opening: idx === 0 ? defaultOpening : '',
      text: defaultOpening,
      points: validPoints
    }
  }));
}

/**
 * Paginates References into 1 or more A4 pages based on dynamic content height
 */
export function paginateReferencesContent({
  references = [],
  startPageNumber = 7
}) {
  const pages = [];
  let currentPage = startPageNumber;
  const contentWidthPt = 453.54;
  const maxH = 700.16; // 247mm usable height

  const refChunks = [];
  if (references.length === 0) {
    refChunks.push([]);
  } else {
    let currentChunk = [];
    let currentHeight = 40.3; // Header 'المصادر والمراجع' height (18pt + margins)

    for (const r of references) {
      const displayTxt = r.displayText || [r.book, r.author, r.publisher, r.city, r.edition, r.year].filter(Boolean).join('، ');
      const lines = wrapArabicTextToLines(displayTxt, 16, contentWidthPt - 30);
      const itemHeight = (Math.max(1, lines.length) * 24.8) + 8.0;

      if (currentHeight + itemHeight > maxH && currentChunk.length > 0) {
        refChunks.push(currentChunk);
        currentChunk = [r];
        currentHeight = 40.3 + itemHeight; // Title on continuation page + first item
      } else {
        currentChunk.push(r);
        currentHeight += itemHeight;
      }
    }
    if (currentChunk.length > 0) {
      refChunks.push(currentChunk);
    }
  }

  let runningOrder = 1;
  refChunks.forEach((chunk, idx) => {
    pages.push({
      pageNumber: currentPage,
      pageNumberAr: String(currentPage),
      pageType: 'references',
      title: idx === 0 ? 'المصادر والمراجع' : 'المصادر والمراجع (تابع)',
      anchorId: `page-${currentPage}`,
      isContinuation: idx > 0,
      data: {
        references: chunk.map((r) => {
          const itemOrder = runningOrder++;
          return {
            ...r,
            order: itemOrder,
            orderAr: String(itemOrder),
            displayText: r.displayText || [r.book, r.author, r.publisher, r.city, r.edition, r.year].filter(Boolean).join('، ')
          };
        })
      }
    });
    currentPage++;
  });

  return pages;
}

/**
 * Paginates Table of Contents into 1 or more A4 pages based on dynamic content height
 */
export function paginateTOCContent({
  entries = [],
  startPageNumber = 8
}) {
  const pages = [];
  let currentPage = startPageNumber;
  const contentWidthPt = 453.54;
  const maxH = 705.83; // 249mm usable height

  const chunks = [];
  if (entries.length === 0) {
    chunks.push([]);
  } else {
    let currentChunk = [];
    let currentHeight = 40.3 + 36.0; // Header 'فهرس الموضوعات' (40.3pt) + Table Header Bar (36pt)

    for (const entry of entries) {
      const titleLen = entry.title || '';
      const lines = wrapArabicTextToLines(titleLen, entry.level === 2 ? 15 : 16, contentWidthPt - 60);
      const entryHeight = (Math.max(1, lines.length) * 24.0) + 6.0;

      if (currentHeight + entryHeight > maxH && currentChunk.length > 0) {
        chunks.push(currentChunk);
        currentChunk = [entry];
        currentHeight = 40.3 + 36.0 + entryHeight;
      } else {
        currentChunk.push(entry);
        currentHeight += entryHeight;
      }
    }
    if (currentChunk.length > 0) {
      chunks.push(currentChunk);
    }
  }

  chunks.forEach((chunk, idx) => {
    pages.push({
      pageNumber: currentPage,
      pageNumberAr: String(currentPage),
      pageType: 'toc',
      title: idx === 0 ? 'فهرس الموضوعات' : 'فهرس الموضوعات (تابع)',
      anchorId: `page-${currentPage}`,
      isContinuation: idx > 0,
      data: {
        entries: chunk.map((e) => ({
          ...e,
          pageNumberAr: String(e.pageNumber)
        }))
      }
    });
    currentPage++;
  });

  return pages;
}
