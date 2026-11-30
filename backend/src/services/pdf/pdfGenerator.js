const puppeteer = require('puppeteer');
const DocumentBuilder = require('../document/documentBuilder');
const defaultBorders = require('../document/defaultBorders');
const documentSpec = require('../document/documentSpec');
const { resolveLogoBase64 } = require('../document/logoResolver');
const {
  detectAcademicLevel,
  hasMabhathLevel,
  getHighestAcademicLevel,
  formatAcademicHeadingTitle,
  resolveAcademicHeadingStyle,
  ACADEMIC_LEVELS
} = require('../document/academicHierarchy');
const { getFontConfig } = require('../../config/researchFonts');
const { toArabicIndicDigits } = require('../document/arabic');
const { formatHijriYearDisplay } = require('../../utils/academicYear');
const { getEmbeddedAmiriFontCSS, resolveBrowserExecutable } = require('./localFontEmbedder');

/**
 * Server-Side A4 RTL PDF Generator
 * Strict A4 (210mm x 297mm) renderer with letter-grouped bibliography and structured TOC.
 */
class PDFGenerator {
  /**
   * Builds standalone HTML representation of the complete research document
   */
  static buildDocumentHTML(documentModel, options = {}) {
    const { pages, border, title, fontFamily } = documentModel;
    const researchFont = getFontConfig(fontFamily);
    const researchFontFamily = researchFont.cssValue;
    const isDirectPrint = options.isDirectPrint || false;

    function formatCoverPrefix(label, fallbackPrefix) {
      if (!label || !label.trim()) return fallbackPrefix;
      const t = label.trim();
      if (t === 'المادة / المقرر') return 'المادة : ';
      if (t === 'إعداد الطالب / الباحث') return 'إعداد الطالب : ';
      if (t === 'إشراف الدكتور / المشرف العلمي') return 'إشراف الدكتور : ';
      if (t.endsWith(':') || t.endsWith(' :')) {
        return t.endsWith(' ') ? t : `${t} `;
      }
      return `${t} : `;
    }

    const getDefaultCoverElements = (d = {}) => {
      const subjectPrefix = d.subjectPrefix || formatCoverPrefix(d.subjectLabel, 'المادة : ');
      const studentPrefix = d.studentPrefix || formatCoverPrefix(d.studentLabel, 'إعداد الطالب : ');
      const supervisorPrefix = d.supervisorPrefix || formatCoverPrefix(d.supervisorLabel, 'إشراف الدكتور : ');

      return [
        { id: 'country', type: 'text', fieldKey: 'country', label: 'الدولة', content: d.country || '', x: 25, y: 26, width: 160, height: 9, fontSize: 20, fontWeight: 'bold', textAlign: 'center', color: '#0f172a', zIndex: 1 },
        { id: 'university', type: 'text', fieldKey: 'university', label: 'الجامعة', content: d.university || '', x: 25, y: 37, width: 160, height: 9, fontSize: 20.5, fontWeight: 'bold', textAlign: 'center', color: '#0f172a', zIndex: 1 },
        { id: 'logo', type: 'image', fieldKey: 'logoUrl', label: 'شعار الجامعة', source: d.logoUrl || '', x: 87.5, y: 50, width: 35, height: 35, aspectRatio: 1, zIndex: 2 },
        { id: 'college', type: 'text', fieldKey: 'college', label: 'الكلية', content: d.college || '', x: 25, y: 92, width: 160, height: 9, fontSize: 20, fontWeight: 'bold', textAlign: 'center', color: '#0f172a', zIndex: 1 },
        { id: 'subject', type: 'text', fieldKey: 'subject', label: d.subjectLabel || 'المادة', prefix: subjectPrefix, content: d.subject || '', x: 25, y: 103, width: 160, height: 9, fontSize: 19.5, fontWeight: 'bold', textAlign: 'center', color: '#1e293b', zIndex: 1 },
        { id: 'title', type: 'pill', fieldKey: 'title', label: 'عنوان البحث', content: d.title || '', badgeColor: d.badgeColor || '#38761d', x: 35, y: 121, width: 140, height: 16, fontSize: 20.5, fontWeight: 'bold', textAlign: 'center', color: '#0f172a', zIndex: 3 },
        { id: 'studentName', type: 'text', fieldKey: 'studentName', label: d.studentLabel || 'اسم الطالب', prefix: studentPrefix, content: d.studentName || '', x: 25, y: 148, width: 160, height: 9, fontSize: 19.5, fontWeight: 'bold', textAlign: 'center', color: '#1e293b', zIndex: 1 },
        { id: 'level', type: 'text', fieldKey: 'level', label: 'المستوى الدراسي', content: d.level || '', x: 25, y: 159, width: 160, height: 9, fontSize: 19, fontWeight: 'bold', textAlign: 'center', color: '#334155', zIndex: 1 },
        { id: 'supervisor', type: 'text', fieldKey: 'supervisor', label: d.supervisorLabel || 'المشرف العلمي', prefix: supervisorPrefix, content: d.supervisor || '', x: 25, y: 170, width: 160, height: 9, fontSize: 19.5, fontWeight: 'bold', textAlign: 'center', color: '#1e293b', zIndex: 1 },
        { id: 'semester', type: 'text', fieldKey: 'semester', label: 'الفصل الدراسي', content: d.semester || '', x: 25, y: 181, width: 160, height: 9, fontSize: 18.5, fontWeight: 'bold', textAlign: 'center', color: '#334155', zIndex: 1 },
        { id: 'academicYearLabel', type: 'text', fieldKey: 'academicYearLabel', label: 'تسمية العام الدراسي', content: d.academicYear ? 'العام الدراسي' : '', x: 25, y: 194, width: 160, height: 9, fontSize: 18.5, fontWeight: 'bold', textAlign: 'center', color: '#1e293b', zIndex: 1 },
        { id: 'academicYear', type: 'text', fieldKey: 'academicYear', label: 'العام الجامعي الهجري', content: formatHijriYearDisplay(d.academicYear) || '', x: 25, y: 203, width: 160, height: 9, fontSize: 18.5, fontWeight: 'bold', textAlign: 'center', color: '#334155', zIndex: 1 },
        { id: 'gregorianYearLabel', type: 'text', fieldKey: 'gregorianYearLabel', label: 'تسمية العام الميلادي', content: d.gregorianYear ? 'الموافق' : '', x: 25, y: 214, width: 160, height: 9, fontSize: 17.5, fontWeight: 'bold', textAlign: 'center', color: '#1e293b', zIndex: 1 },
        { id: 'gregorianYear', type: 'text', fieldKey: 'gregorianYear', label: 'العام الميلادي', content: d.gregorianYear || '', x: 25, y: 223, width: 160, height: 9, fontSize: 18.5, fontWeight: 'bold', textAlign: 'center', color: '#334155', zIndex: 1 }
      ];
    };

    let mabhathIdx = 0;
    let matlabIdx = 0;

    const pagesHtml = pages.map((page) => {
      let contentHtml = '';

      if (page.pageType === 'cover') {
        const d = page.data || {};
        const coverElements = (d.coverLayout?.elements && Array.isArray(d.coverLayout.elements) && d.coverLayout.elements.length > 0)
          ? d.coverLayout.elements
          : getDefaultCoverElements(d);

        const elementsHtml = coverElements.map((el) => {
          let prefix = el.prefix;
          if (el.id === 'subject') prefix = d.subjectPrefix || formatCoverPrefix(d.subjectLabel, el.prefix || 'المادة : ');
          if (el.id === 'studentName') prefix = d.studentPrefix || formatCoverPrefix(d.studentLabel, el.prefix || 'إعداد الطالب : ');
          if (el.id === 'supervisor') prefix = d.supervisorPrefix || formatCoverPrefix(d.supervisorLabel, el.prefix || 'إشراف الدكتور : ');
          const raw = el.content || (d[el.fieldKey || el.id] || '');
          let displayText = raw ? (prefix ? `${prefix}${raw}` : raw) : '';
          if (el.id === 'academicYear' || el.fieldKey === 'academicYear') {
            displayText = formatHijriYearDisplay(displayText);
          }

          if (el.type === 'image') {
            const logoToResolve = (d.logoUrl !== undefined) ? d.logoUrl : (el.source || '');
            const logoSrc = resolveLogoBase64(logoToResolve);
            if (!logoSrc) return '';
            return `
              <div class="pdf-cover-element" style="position: absolute; left: ${el.x}mm; top: ${el.y}mm; width: ${el.width}mm; height: ${el.height ? el.height + 'mm' : 'auto'}; z-index: ${el.zIndex || 2}; display: flex; align-items: center; justify-content: center; box-sizing: border-box;">
                <img class="cover-logo" src="${logoSrc}" style="max-width: 100%; max-height: 100%; object-fit: contain;" alt="شعار الجامعة" />
              </div>
            `;
          }

          if (el.type === 'badge' || el.type === 'shape' || el.id === 'title_badge') {
            const bg = el.badgeColor || d.badgeColor || '#38761d';
            return `
              <div class="pdf-cover-element" style="position: absolute; left: ${el.x}mm; top: ${el.y}mm; width: ${el.width}mm; height: ${el.height ? el.height + 'mm' : '16mm'}; z-index: ${el.zIndex || 2}; box-sizing: border-box;">
                <div style="background-color: ${bg}; border-radius: 9999px; width: 100%; height: 100%; box-shadow: 0 2px 4px rgba(0,0,0,0.08); box-sizing: border-box;"></div>
              </div>
            `;
          }

          if (el.type === 'pill') {
            const titleText = displayText || d.title || '';
            if (!titleText) return '';
            const bg = el.badgeColor || d.badgeColor || '#38761d';
            return `
              <div class="pdf-cover-element" style="position: absolute; left: ${el.x}mm; top: ${el.y}mm; width: ${el.width}mm; height: ${el.height ? el.height + 'mm' : '16mm'}; z-index: ${el.zIndex || 3}; display: flex; align-items: center; justify-content: center; box-sizing: border-box;">
                <div style="background-color: ${bg}; border-radius: 9999px; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 4px rgba(0,0,0,0.08); box-sizing: border-box; padding: 0 16px;">
                  <span style="font-family: ${researchFontFamily}; font-size: ${el.fontSize || 20.5}pt; font-weight: bold; color: #ffffff; text-align: center; direction: rtl; line-height: 1; margin: 0; padding: 0; display: inline-block; transform: translateY(-2.2mm);">${titleText}</span>
                </div>
              </div>
            `;
          }

          if (!displayText) return '';
          const align = el.textAlign === 'right' ? 'right' : (el.textAlign === 'left' ? 'left' : 'center');
          const justify = el.textAlign === 'right' ? 'flex-start' : (el.textAlign === 'left' ? 'flex-end' : 'center');
          const textColor = el.color || (el.id === 'title' ? '#ffffff' : '#0f172a');
          const fontSize = el.fontSize || (el.id === 'title' ? 20.5 : 20);
          const isTitle = el.id === 'title';
          const titleExtraStyle = isTitle ? 'display: inline-block; transform: translateY(-2.2mm); line-height: 1;' : 'line-height: 1.2;';

          return `
            <div class="pdf-cover-element" style="position: absolute; left: ${el.x}mm; top: ${el.y}mm; width: ${el.width}mm; height: ${el.height ? el.height + 'mm' : 'auto'}; z-index: ${el.zIndex || (isTitle ? 3 : 1)}; display: flex; align-items: center; justify-content: ${justify}; text-align: ${align}; box-sizing: border-box;">
              <span style="font-family: ${researchFontFamily}; font-size: ${fontSize}pt; font-weight: ${el.fontWeight || 'bold'}; color: ${textColor}; width: 100%; direction: rtl; unicode-bidi: isolate; ${titleExtraStyle}">${displayText}</span>
            </div>
          `;
        }).join('');

        contentHtml = `
          <div class="a4-cover-layer" style="position: absolute; inset: 0; width: 210mm; height: 297mm; z-index: 2; overflow: hidden;">
            ${elementsHtml}
          </div>
        `;
      } else if (page.pageType === 'introduction') {
        const d = page.data || {};
        const isContinuation = page.isContinuation;
        let paragraphs = [];
        if (page.blocks && page.blocks.length > 0) {
          paragraphs = page.blocks
            .filter((b) => b.type === 'paragraph')
            .map((b) => b.text)
            .filter(Boolean);
        } else if (d.paragraphs && d.paragraphs.length > 0) {
          paragraphs = d.paragraphs;
        } else {
          let rawContent = d.content || d.text || '';
          if (d.opening && !rawContent.includes('الحمد لله رب العالمين')) {
            rawContent = `${d.opening}\n\n${rawContent}`;
          }
          paragraphs = rawContent
            .split('\n')
            .map((p) => p.trim())
            .filter(Boolean);
        }

        const introBlocks = (page.blocks && page.blocks.length > 0)
          ? page.blocks.filter((b) => b.type !== 'h1')
          : paragraphs.map((p) => {
              const clean = p.replace(/^#{1,6}\s*/, '').trim();
              const isMd = /^#{1,6}\s+/.test(p);
              const isPlanHeading = /^(خطة البحث|هيكل البحث|خطة الدراسة)(\s*[:：\-–—.]?\s*)$/.test(clean);
              const isMatlab = /^(المطلب|مطلب)(\s+|[:：\-–—.]\s*)/.test(clean);
              const isMabhath = /^(المبحث|مبحث)(\s+|[:：\-–—.]\s*)/.test(clean);
              const isBranch = /^(الفرع|فرع)(\s+|[:：\-–—.]\s*)/.test(clean);
              if (isPlanHeading) return { type: 'h2', text: clean };
              if (isMabhath || isMatlab || isBranch) return { type: 'paragraph', text: clean };
              if (isMd) return { type: 'h2', text: clean };
              return { type: 'paragraph', text: clean };
            });

        const formatInlineBold = (text) => {
          if (!text) return '';
          return text
            .replace(/\*\*(.+?)\*\*/gs, '<strong style="font-weight: bold;">$1</strong>')
            .replace(/<b>(.+?)<\/b>/gs, '<strong style="font-weight: bold;">$1</strong>')
            .replace(/<strong>(.+?)<\/strong>/gs, '<strong style="font-weight: bold;">$1</strong>');
        };

        const renderedIntroFlow = introBlocks.map((b) => {
          const cleanText = (b.text || '').replace(/^#{1,6}\s*/, '').trim();
          if (!cleanText) return '';
          if (b.type === 'h2' || b.type === 'matlab') {
            return `<h2 class="topic-h2" style="font-size: 17pt; font-weight: bold; text-align: right; font-family: ${researchFontFamily}; direction: rtl; margin-top: 4pt; margin-bottom: 6pt;">${formatInlineBold(cleanText)}</h2>`;
          }
          if (b.type === 'h3' || b.type === 'branch') {
            return `<h3 class="topic-h3" style="font-size: 16pt; font-weight: bold; text-align: right; font-family: ${researchFontFamily}; direction: rtl; margin-top: 4pt; margin-bottom: 4pt;">${formatInlineBold(cleanText)}</h3>`;
          }
          return `<p class="body-text" style="font-size: 16pt; font-weight: normal; text-align: justify; font-family: ${researchFontFamily}; direction: rtl; line-height: 1.5 !important; margin-top: 0; margin-bottom: 6pt;">${formatInlineBold(cleanText)}</p>`;
        }).filter(Boolean).join('\n              ');

        contentHtml = `
          <div class="inner-page">
            ${!isContinuation ? `<h1 class="main-heading page-title">${page.title || 'المقدمة وخطة البحث'}</h1>` : `<div style="font-size: 13pt; color: #64748b; font-family: ${researchFontFamily}; font-weight: bold; margin-bottom: 8px;">${page.title || 'المقدمة وخطة البحث (تابع)'}</div>`}
            <div class="intro-flow">
              ${renderedIntroFlow}
            </div>
          </div>
        `;
      } else if (page.pageType === 'topic') {
        const formatParagraphWithFootnotes = (text) => {
          if (!text) return '';
          return text
            .replace(/\n/g, '<br/>')
            .replace(/\*\*(.+?)\*\*/gs, '<strong style="font-weight: bold;">$1</strong>')
            .replace(/<b>(.+?)<\/b>/gs, '<strong style="font-weight: bold;">$1</strong>')
            .replace(/<strong>(.+?)<\/strong>/gs, '<strong style="font-weight: bold;">$1</strong>')
            .replace(/(\(\d+\)|\([\u0660-\u0669]+\))([.،,؛;:]?)/g, (match, marker, punct) => {
              return `<span class="inline-footnote-marker">${toArabicIndicDigits(marker)}${punct || ''}</span>`;
            });
        };

        const hasMabhath = hasMabhathLevel(page.blocks, documentModel);
        const highestLevel = hasMabhath ? ACADEMIC_LEVELS.MABHATH : ACADEMIC_LEVELS.MATALAB;

        const normalizedBlocks = [];
        (page.blocks || []).forEach((block) => {
          if (!block) return;
          if (block.type === 'spacer') {
            normalizedBlocks.push({ type: 'spacer' });
            return;
          }
          if (!block.text) return;
          const textTrim = block.text.trim();
          if (!textTrim) return;

          const level = detectAcademicLevel(block);
          if (level === ACADEMIC_LEVELS.MABHATH || level === ACADEMIC_LEVELS.MATALAB || level === ACADEMIC_LEVELS.BRANCH) {
            normalizedBlocks.push({ type: level, text: textTrim });
            return;
          }

          if (block.type === 'quote') {
            normalizedBlocks.push({ type: 'quote', text: block.text });
            return;
          }

          const lines = block.text.split('\n');
          let currentParagraphLines = [];

          const flushParagraph = () => {
            if (currentParagraphLines.length > 0) {
              const pText = currentParagraphLines.join('\n').trim();
              if (pText) {
                normalizedBlocks.push({ type: 'paragraph', text: pText });
              }
              currentParagraphLines = [];
            }
          };

          lines.forEach((line) => {
            const lineTrim = line.trim();
            if (!lineTrim) {
              flushParagraph();
              return;
            }

            const lineLevel = detectAcademicLevel(lineTrim);
            if (lineLevel === ACADEMIC_LEVELS.MABHATH || lineLevel === ACADEMIC_LEVELS.MATALAB || lineLevel === ACADEMIC_LEVELS.BRANCH) {
              flushParagraph();
              normalizedBlocks.push({ type: lineLevel, text: lineTrim });
            } else {
              currentParagraphLines.push(line);
            }
          });

          flushParagraph();
        });

        let branchIdx = 0;

        const blocksHtml = normalizedBlocks.map((b) => {
          const bLevel = detectAcademicLevel(b);
          const isHeading = bLevel === ACADEMIC_LEVELS.MABHATH || bLevel === ACADEMIC_LEVELS.MATALAB || bLevel === ACADEMIC_LEVELS.BRANCH;
          
          let itemIndex = 0;
          if (bLevel === ACADEMIC_LEVELS.MABHATH) {
            itemIndex = mabhathIdx++;
            matlabIdx = 0;
          } else if (bLevel === ACADEMIC_LEVELS.MATALAB) {
            itemIndex = matlabIdx++;
          } else if (bLevel === ACADEMIC_LEVELS.BRANCH) {
            itemIndex = branchIdx++;
          }

          const displayTitle = isHeading
            ? (b.text && /^(المبحث|مبحث|المطلب|مطلب|الفرع|فرع)\s+(الأول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن|التاسع|العاشر|الحادي\s+عشر|الثاني\s+عشر|\d+)/i.test(b.text.trim())
                ? b.text.trim()
                : formatAcademicHeadingTitle(b.text, bLevel, {
                    hasMabhath,
                    index: itemIndex,
                    branchIndex: itemIndex
                  }))
            : b.text;

          const styleConfig = resolveAcademicHeadingStyle(b, highestLevel);
          const headingId = b.structureNodeId || b.blockId || '';
          if (styleConfig.isMainHeading) {
            return `<h1 class="topic-h1"${headingId ? ` id="${headingId}"` : ''} style="font-size: 18pt; font-weight: bold; text-align: center; font-family: ${researchFontFamily}; direction: rtl; margin-top: 0; margin-bottom: 8pt;">${displayTitle}</h1>`;
          }
          if (styleConfig.isSubHeading) {
            return `<h2 class="topic-h2"${headingId ? ` id="${headingId}"` : ''} style="font-size: 17pt; font-weight: bold; text-align: right; font-family: ${researchFontFamily}; direction: rtl; margin-top: 2pt; margin-bottom: 8pt;">${displayTitle}</h2>`;
          }
          if (b.type === 'intro_phrase' || ((b.type === 'subheading' || b.type === 'h2') && /^(وفيه|وفيهما)/i.test(b.text || ''))) {
            return `<div class="mabhath-intro-phrase" style="font-size: 16pt; font-weight: normal; text-align: right; font-family: ${researchFontFamily}; direction: rtl; margin-top: 4pt; margin-bottom: 8pt; width: 100%; line-height: 1.5 !important;">${b.text}</div>`;
          }
          if (b.type === 'spacer') {
            return `<div class="spacer-line" style="height: 24pt; width: 100%;"></div>`;
          }
          if (b.type === 'quote') {
            return `<blockquote class="topic-quote" style="font-size: 16pt; font-family: ${researchFontFamily}; direction: rtl; line-height: 1.5 !important;">${formatParagraphWithFootnotes(b.text)}</blockquote>`;
          }
          return `<p class="topic-p" style="font-size: 16pt; font-weight: normal; text-align: justify; font-family: ${researchFontFamily}; direction: rtl; line-height: 1.5 !important;">${formatParagraphWithFootnotes(b.text)}</p>`;
        }).join('');

        const footnotesHtml = (page.footnotes || []).map((fn) => `
          <div class="footnote-item" id="${fn.footnoteId || `fn-${fn.number}`}">
            <span class="fn-num">${toArabicIndicDigits(fn.marker || `(${fn.numberAr || fn.number})`)}</span>
            <span class="fn-text">${fn.text}</span>
          </div>
        `).join('');

        contentHtml = `
          <div class="inner-page topic-page">
            <div class="topic-content">
              ${blocksHtml}
            </div>
            ${page.footnotes && page.footnotes.length > 0 ? `
              <div class="footnotes-container">
                <div class="footnote-separator"></div>
                ${footnotesHtml}
              </div>
            ` : ''}
          </div>
        `;
      } else if (page.pageType === 'conclusion') {
        const d = page.data || {};
        const isContinuation = page.isContinuation;
        const openingText = !isContinuation ? (d.opening || d.text || '') : '';

        let points = d.points || [];
        if (page.blocks && page.blocks.length > 0) {
          const pointBlocks = page.blocks.filter((b) => b.type === 'paragraph');
          if (pointBlocks.length > 0 && isContinuation) {
            points = pointBlocks.map((b) => b.text.replace(/^\.\d+\s*/, ''));
          } else if (pointBlocks.length > 0 && !isContinuation) {
            const numberedOnly = pointBlocks.filter((b) => /^\.\d+/.test(b.text.trim()));
            if (numberedOnly.length > 0) {
              points = numberedOnly.map((b) => b.text.replace(/^\.\d+\s*/, ''));
            }
          }
        }

        contentHtml = `
          <div class="inner-page">
            ${!isContinuation ? `<h1 class="page-title">${page.title || d.title || 'الخاتمة'}</h1>` : `<div style="font-size: 13pt; color: #64748b; font-family: ${researchFontFamily}; font-weight: bold; margin-bottom: 8px;">${page.title || 'الخاتمة (تابع)'}</div>`}
            ${openingText.trim() ? `<p class="body-text" style="font-size: 16pt; font-weight: normal; text-align: justify; font-family: ${researchFontFamily}; direction: rtl; line-height: 1.5 !important;">${openingText}</p>` : ''}
            <div class="conclusion-points">
              ${points.map((pt, idx) => `
                <div class="point-row" style="line-height: 1.5 !important;">
                  <span class="pt-num" style="line-height: 1.5 !important; color: #000000 !important;">${toArabicIndicDigits(idx + 1)}.</span>
                  <span class="pt-text" style="line-height: 1.5 !important;">${pt}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      } else if (page.pageType === 'references') {
        const d = page.data || {};
        const refsList = d.references || page.references || [];
        contentHtml = `
          <div class="inner-page">
            <h1 class="page-title">${page.title || 'المصادر والمراجع'}</h1>
            <div class="references-list">
              ${refsList.map((ref) => `
                <div class="ref-row" style="line-height: 1.5 !important;">
                  <span class="ref-num" style="line-height: 1.5 !important;">${ref.orderAr || ref.order}.</span>
                  <span class="ref-text" style="line-height: 1.5 !important;">${ref.displayText || ref.book || ''}</span>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      } else if (page.pageType === 'toc') {
        const d = page.data;
        contentHtml = `
          <div class="inner-page">
            <h1 class="page-title">${page.title}</h1>
            <div class="toc-table">
              <div class="toc-header-bar">
                <span class="col-title" style="text-align: right;">الموضوع</span>
                <span class="col-page" style="text-align: left;">الصفحة</span>
              </div>
              <div class="toc-rows">
                ${(d.entries || []).map((entry) => `
                  <a href="#${entry.targetId || entry.anchorId}" class="toc-row level-${entry.level}">
                    <span class="entry-title">${entry.title}</span>
                    <span class="entry-leader"></span>
                    <span class="entry-page">${entry.pageNumberAr || entry.pageNumber}</span>
                  </a>
                `).join('')}
              </div>
            </div>
          </div>
        `;
      }

      const isCover = page.pageType === 'cover';

      return `
        <div class="a4-page" id="${page.anchorId}">
          <div class="border-layer">
            ${border ? border.svgPattern : ''}
          </div>
          ${isCover ? `
            ${contentHtml}
            <div class="page-footer">
              <span class="page-number">${page.pageNumberAr || page.pageNumber || '١'}</span>
            </div>
          ` : `
            <div class="page-body">
              ${contentHtml}
            </div>
            <div class="page-footer">
              <span class="page-number">${page.pageNumberAr || page.pageNumber}</span>
            </div>
          `}
        </div>
      `;
    }).join('\n');

    const embeddedFontCss = !isDirectPrint ? getEmbeddedAmiriFontCSS() : '';
    const fontHeadLinks = embeddedFontCss
      ? ''
      : `<link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400;1,700&family=Cairo:wght@400;500;600;700;800&display=swap" rel="stylesheet">`;

    return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  ${fontHeadLinks}
  <style>
    ${embeddedFontCss}
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: ${researchFontFamily};
      direction: rtl;
      text-align: right;
      background-color: #ffffff;
      color: #0f172a;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .a4-page {
      position: relative;
      width: 210mm;
      height: 297mm;
      min-height: 297mm;
      max-height: 297mm;
      margin: 0 auto;
      background: #ffffff;
      page-break-after: always;
      overflow: hidden;
      box-sizing: border-box;
    }
    .border-layer {
      position: absolute;
      top: 0;
      left: 0;
      width: 210mm;
      height: 297mm;
      pointer-events: none;
      z-index: 1;
    }
    .page-body {
      position: absolute;
      top: 11.5mm;
      bottom: 24mm;
      right: 25mm;
      left: 25mm;
      z-index: 2;
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      font-family: ${researchFontFamily};
    }
    .page-footer {
      position: absolute;
      bottom: 12mm;
      left: 0;
      right: 0;
      text-align: center;
      z-index: 2;
    }
    .page-number {
      font-family: ${researchFontFamily};
      font-size: 14pt;
      color: #334155;
    }

    /* Inner Page Styles */
    .inner-page {
      display: flex;
      flex-direction: column;
      height: 100%;
      font-family: ${researchFontFamily};
    }
    .main-heading, .page-title, .topic-h1 {
      font-family: ${researchFontFamily} !important;
      font-size: 18pt !important; /* Exact 18pt Main Headings Centered */
      font-weight: 700 !important;
      text-align: center !important;
      margin-left: auto !important;
      margin-right: auto !important;
      margin-top: 0 !important;
      margin-bottom: 8pt !important;
      color: #0f172a !important;
      width: 100% !important;
      display: block !important;
      direction: rtl !important;
    }
    .sub-heading, .subheading, .topic-h2, .topic-h3, .page-h2-subheading {
      font-family: ${researchFontFamily} !important;
      font-size: 17pt !important; /* Exact 17pt Subheadings Right-Aligned */
      font-weight: 700 !important;
      text-align: right !important;
      margin-top: 2pt !important;
      margin-bottom: 8pt !important;
      color: #0f172a !important;
      width: 100% !important;
      display: block !important;
      direction: rtl !important;
    }
    .body-text, .topic-p, p, .intro-flow p, .topic-content p, .inner-page p, .point-row, .ref-row, .pt-text, .ref-text {
      font-family: ${researchFontFamily} !important;
      font-size: 16pt !important; /* Exact 16pt Body */
      font-weight: 400 !important;
      line-height: 1.5 !important;
      text-align: justify !important;
      margin-top: 0 !important;
      margin-bottom: 6pt !important;
      color: #0f172a !important;
      direction: rtl !important;
    }
    .mabhath-intro-phrase {
      line-height: 1.5 !important;
    }
    .inline-footnote-marker {
      font-family: ${researchFontFamily} !important;
      font-size: 16pt !important;
      font-weight: 400 !important;
      color: #000000 !important; /* Solid Black Footnote Marker */
      margin: 0 2px !important;
      padding: 0 1px !important;
      display: inline-block !important;
      vertical-align: baseline !important;
      line-height: inherit !important;
      direction: rtl !important;
      white-space: nowrap !important;
    }
    .topic-quote {
      font-size: 16pt !important;
      line-height: 1.5 !important;
      padding: 6px 14px;
      margin: 8px 0;
      border-right: 3px solid #0f766e;
      background: #fdfaf7;
      font-style: italic;
    }
    .topic-page {
      justify-content: space-between;
    }
    .topic-content {
      flex: 1 1 auto;
      min-height: 0;
      overflow: hidden;
    }
    .footnotes-container {
      margin-top: auto !important;
      flex: 0 0 auto;
      padding-top: 10px !important;
      width: 100% !important;
      text-align: right !important;
      direction: rtl !important;
      align-self: flex-start !important;
    }
    .footnote-separator {
      width: 38mm !important; /* Exact 38mm separator line */
      max-width: 140px !important;
      height: 1.5px !important;
      background-color: #000000 !important;
      margin-top: 8px !important;
      margin-bottom: 6px !important;
      margin-right: 0 !important;
      margin-left: auto !important;
      display: block !important;
    }
    .footnote-item {
      font-family: ${researchFontFamily} !important;
      font-size: 12pt !important; /* Exact 12pt Footnotes */
      line-height: 1.35 !important;
      margin-bottom: 4px !important;
      text-align: right !important;
      direction: rtl !important;
      color: #1e293b !important;
      width: 100% !important;
      align-self: flex-start !important;
    }
    .fn-num {
      font-weight: bold;
      margin-left: 4px;
      direction: rtl;
      unicode-bidi: isolate;
      color: #000000 !important;
    }

    /* Conclusion */
    .conclusion-points {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 6px;
    }
    .point-row {
      display: flex;
      gap: 8px;
      font-size: 16pt; /* Exact 16pt Body */
      line-height: 1.5;
      text-align: justify;
      direction: rtl;
    }
    .pt-num {
      font-weight: bold;
      color: #000000;
    }

    /* References Continuous List */
    .references-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 8px;
      direction: rtl;
    }
    .ref-row {
      display: flex;
      gap: 8px;
      font-size: 16pt; /* Exact 16pt Body */
      line-height: 1.5;
      text-align: right;
      direction: rtl;
    }
    .ref-num {
      font-weight: bold;
      color: #000000 !important;
      min-width: 24px;
      text-align: right;
      direction: rtl;
    }

    /* Table of Contents */
    .toc-table {
      width: 100%;
      margin-top: 8px;
      direction: rtl;
    }
    .toc-header-bar {
      display: flex;
      justify-content: space-between;
      padding: 6px 12px;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      font-family: ${researchFontFamily} !important;
      font-weight: 700;
      font-size: 16pt;
      margin-bottom: 12px;
      color: #000000;
      direction: rtl;
    }
    .toc-rows {
      display: flex;
      flex-direction: column;
      gap: 10px;
      direction: rtl;
    }
    .toc-row {
      display: flex;
      align-items: baseline;
      text-decoration: none;
      color: #0f172a;
      font-family: ${researchFontFamily};
      font-size: 16pt; /* Exact 16pt */
      direction: rtl;
    }
    .toc-row.level-2 {
      padding-right: 18px;
      font-size: 15pt;
      color: #334155;
    }
    .entry-title {
      white-space: nowrap;
      font-weight: 600;
      text-align: right;
    }
    .entry-leader {
      flex: 1;
      border-bottom: 1.5px dotted #64748b;
      margin: 0 8px;
      height: 1px;
    }
    .entry-page {
      font-weight: bold;
      color: #000000 !important;
      text-align: left;
      min-width: 24px;
    }
    @media print {
      body {
        background-color: transparent !important;
      }
      .no-print {
        display: none !important;
      }
      .a4-page {
        margin: 0 !important;
        box-shadow: none !important;
        page-break-after: always !important;
        break-after: page !important;
      }
    }
  </style>
</head>
<body>
  ${isDirectPrint ? `
  <div class="no-print" style="position: sticky; top: 0; z-index: 9999; background: #042f2e; color: #ffffff; padding: 12px 24px; display: flex; align-items: center; justify-content: space-between; box-shadow: 0 4px 20px rgba(0,0,0,0.25); font-family: 'Cairo', sans-serif;" dir="rtl">
    <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap;">
      <button onclick="window.print()" style="background: #10b981; color: #ffffff; border: none; padding: 10px 22px; border-radius: 12px; font-weight: bold; font-size: 15px; cursor: pointer; display: flex; align-items: center; gap: 8px; box-shadow: 0 2px 8px rgba(16,185,129,0.4);">
        <span>🖨️ حفظ المستند كملف PDF / طباعة</span>
      </button>
      <span style="font-size: 13px; color: #ccfbf1;">
        💡 نصيحة: في نافذة الطباعة، اختر الوجهة <strong>"حفظ بتنسيق PDF" (Save as PDF)</strong> للحصول على ملف PDF عالي الجودة.
      </span>
    </div>
    <div style="display: flex; align-items: center; gap: 12px;">
      <button onclick="window.close()" style="background: rgba(255,255,255,0.12); color: #e2e8f0; border: 1px solid rgba(255,255,255,0.2); padding: 8px 16px; border-radius: 10px; font-size: 13px; cursor: pointer;">
        إغلاق
      </button>
    </div>
  </div>
  ` : ''}
  ${pagesHtml}
</body>
</html>`;
  }

  // ─── Shared Browser Instance Lifecycle Management ─────────────────────────
  static sharedBrowser = null;
  static browserLaunchPromise = null;
  static browserIdleTimer = null;
  static activePdfJobs = new Map(); // researchId -> Promise<Buffer>
  static BROWSER_IDLE_TIMEOUT_MS = 300000; // 5 minutes warm pool for instant exports

  static async getSharedBrowser() {
    // Reset idle shutdown timer
    if (this.browserIdleTimer) {
      clearTimeout(this.browserIdleTimer);
      this.browserIdleTimer = null;
    }

    if (this.sharedBrowser && this.sharedBrowser.isConnected()) {
      return this.sharedBrowser;
    }

    if (this.browserLaunchPromise) {
      return this.browserLaunchPromise;
    }

    const isLinux = process.platform === 'linux';
    const launchArgs = [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-default-apps',
      '--disable-sync',
      '--disable-translate',
      '--metrics-recording-only',
      '--mute-audio',
      '--no-first-run',
      '--safebrowsing-disable-auto-update',
      '--font-render-hinting=none',
      ...(isLinux ? ['--single-process', '--no-zygote'] : [])
    ];

    const executablePath = resolveBrowserExecutable(puppeteer);

    this.browserLaunchPromise = puppeteer
      .launch({
        headless: 'new',
        executablePath,
        args: launchArgs
      })
      .then((browser) => {
        this.sharedBrowser = browser;
        this.browserLaunchPromise = null;
        browser.on('disconnected', () => {
          this.sharedBrowser = null;
        });
        return browser;
      })
      .catch((err) => {
        this.browserLaunchPromise = null;
        throw err;
      });

    return this.browserLaunchPromise;
  }

  static warmUpBrowser() {
    this.getSharedBrowser()
      .then(() => this.scheduleBrowserIdleShutdown())
      .catch(() => {});
  }

  static scheduleBrowserIdleShutdown() {
    if (this.browserIdleTimer) clearTimeout(this.browserIdleTimer);
    this.browserIdleTimer = setTimeout(async () => {
      if (this.activePdfJobs.size === 0 && this.sharedBrowser) {
        try {
          await this.sharedBrowser.close();
        } catch (_) {}
        this.sharedBrowser = null;
      }
    }, this.BROWSER_IDLE_TIMEOUT_MS);
    if (typeof this.browserIdleTimer?.unref === 'function') {
      this.browserIdleTimer.unref();
    }
  }

  /**
   * Generates a PDF buffer from research data using Puppeteer.
   * Features:
   * 1. Ultra-fast serving from cache if content is unchanged (< 50ms).
   * 2. In-flight request deduplication for concurrent identical jobs.
   * 3. Reused browser singleton (rendering in ~200-500ms instead of 11s cold boot).
   * 4. Safe idle memory release for Namecheap Stellar shared hosting.
   */
  static async generatePDF(research, options = {}) {
    const pdfCacheService = require('./pdfCacheService');
    const researchId = String(research?._id || research?.id || 'temp');

    // 1. Instant Cache Hit Check
    if (!options.forceRegenerate) {
      const cached = pdfCacheService.getCachedPDF(research, options);
      if (cached) {
        return cached.getBuffer();
      }
    }

    // 2. In-Flight Deduplication: If this research is already generating, await the existing job
    if (this.activePdfJobs.has(researchId)) {
      return this.activePdfJobs.get(researchId);
    }

    // 3. Initiate Generation Promise
    const generationPromise = (async () => {
      const documentModel = options.documentModel || DocumentBuilder.buildDocument(research, options);
      const html = this.buildDocumentHTML(documentModel, { isDirectPrint: false });

      let browser = null;
      let page = null;

      try {
        browser = await this.getSharedBrowser();
        page = await browser.newPage();

        // Optimized viewport & CSS emulation
        await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 });

        // Load DOM fast with in-memory local fonts (zero external network wait)
        await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 7000 });

        await Promise.race([
          page.evaluate(() => (document.fonts ? document.fonts.ready : Promise.resolve())).catch(() => null),
          new Promise((resolve) => setTimeout(resolve, 250))
        ]);

        const pdfResult = await page.pdf({
          format: 'A4',
          printBackground: true,
          preferCSSPageSize: true
        });

        const buffer = Buffer.isBuffer(pdfResult) ? pdfResult : Buffer.from(pdfResult);

        // Save into cache for instant subsequent downloads
        pdfCacheService.saveCachedPDF(research, buffer);

        return buffer;
      } catch (err) {
        // If shared browser crashed or failed, reset it so next attempt launches clean
        if (browser && !browser.isConnected()) {
          this.sharedBrowser = null;
        }
        throw err;
      } finally {
        if (page) {
          try {
            await page.close();
          } catch (_) {}
        }
        this.scheduleBrowserIdleShutdown();
      }
    })();

    this.activePdfJobs.set(researchId, generationPromise);

    try {
      const result = await generationPromise;
      return result;
    } finally {
      this.activePdfJobs.delete(researchId);
    }
  }

  static async generatePdf(research, options = {}) {
    return this.generatePDF(research, options);
  }
}

module.exports = PDFGenerator;
