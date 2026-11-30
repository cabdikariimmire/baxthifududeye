import React from 'react';
import BorderFrame from './BorderFrame';
import {
  detectAcademicLevel,
  hasMabhathLevel,
  getHighestAcademicLevel,
  formatAcademicHeadingTitle,
  resolveAcademicHeadingStyle,
  ACADEMIC_LEVELS
} from '../../utils/academicHierarchy';
import CoverCanvasEditor from '../cover/CoverCanvasEditor';
import { getFontConfig } from '../../utils/researchFonts';
import { renderInlineFormatting } from '../../utils/editorFormatting';

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const toArabicIndicDigits = (num) => {
  if (num === null || num === undefined) return '';
  return String(num).replace(/\d/g, (d) => ARABIC_INDIC_DIGITS[parseInt(d, 10)]);
};

const A4Page = ({ page, borderSvg, borderId = 'none', onTOCLinkClick, fontFamily }) => {
  if (!page) return null;

  const fontConfig = getFontConfig(fontFamily || page?.fontFamily || page?.data?.fontFamily || 'default');
  const researchFontFamily = fontConfig.cssValue;

  const renderContent = () => {
    switch (page.pageType) {
      case 'cover': {
        const d = page.data || {};
        return (
          <CoverCanvasEditor
            coverLayout={d.coverLayout}
            onLayoutChange={page.onLayoutChange}
            coverData={d}
            selectedElementId={page.selectedElementId}
            onSelectElement={page.onSelectElement}
            isInteractive={page.isEditable || false}
          />
        );
      }

      case 'introduction': {
        const d = page.data || {};
        const isContinuation = page.isContinuation;

        let blocks = [];
        if (page.blocks && page.blocks.length > 0) {
          // If page.blocks contains h1, skip it here since the main h1 is rendered in the header container
          blocks = page.blocks.filter((b) => b.type !== 'h1');
        } else if (d.paragraphs && d.paragraphs.length > 0) {
          blocks = d.paragraphs.map((p) => {
            const clean = p.replace(/^#{1,6}\s*/, '').trim();
            const isMdHeading = /^#{1,6}\s+/.test(p);
            const isMatlab = /^(المطلب|مطلب)(\s+|[:：\-–—.]\s*)/.test(clean);
            const isBranch = /^(الفرع|فرع)(\s+|[:：\-–—.]\s*)/.test(clean);
            if (isMdHeading || isMatlab) return { type: 'h2', text: clean };
            if (isBranch) return { type: 'h3', text: clean };
            return { type: 'paragraph', text: clean };
          });
        } else {
          let rawContent = d.content || d.text || '';
          if (d.opening && !rawContent.includes('الحمد لله رب العالمين')) {
            rawContent = `${d.opening}\n\n${rawContent}`;
          }
          const rawLines = rawContent.split('\n').map((p) => p.trim()).filter(Boolean);
          blocks = rawLines.map((line) => {
            const clean = line.replace(/^#{1,6}\s*/, '').trim();
            const isMdHeading = /^#{1,6}\s+/.test(line);
            const isMatlab = /^(المطلب|مطلب)(\s+|[:：\-–—.]\s*)/.test(clean);
            const isBranch = /^(الفرع|فرع)(\s+|[:：\-–—.]\s*)/.test(clean);
            if (isMdHeading || isMatlab) return { type: 'h2', text: clean };
            if (isBranch) return { type: 'h3', text: clean };
            return { type: 'paragraph', text: clean };
          });
        }

        return (
          <div className="flex flex-col h-full min-h-0" dir="rtl" style={{ direction: 'rtl', textAlign: 'right', fontFamily: researchFontFamily }}>
            {!isContinuation ? (
              <h1
                className="main-heading page-h1-heading"
                dir="rtl"
                style={{
                  direction: 'rtl',
                  textAlign: 'center',
                  fontFamily: researchFontFamily,
                  fontSize: '18pt',
                  fontWeight: 'bold',
                  marginTop: '0',
                  marginBottom: '8pt',
                  color: '#0f172a'
                }}
              >
                {page.title || 'المقدمة وخطة البحث'}
              </h1>
            ) : (
              <div
                className="text-xs font-bold text-slate-400 mb-2 font-cairo text-right"
                dir="rtl"
                style={{ direction: 'rtl', textAlign: 'right' }}
              >
                {page.title || 'المقدمة وخطة البحث (تابع)'}
              </div>
            )}
            <div className="flex flex-col" dir="rtl" style={{ direction: 'rtl', textAlign: 'right' }}>
              {blocks.map((block, idx) => {
                const cleanText = (block.text || '').replace(/^#{1,6}\s*/, '').trim();
                if (!cleanText) return null;

                if (block.type === 'h2' || block.type === 'matlab') {
                  return (
                    <h2
                      key={idx}
                      className="sub-heading page-h2-subheading"
                      dir="rtl"
                      style={{
                        fontSize: '17pt',
                        fontWeight: 'bold',
                        textAlign: 'right',
                        fontFamily: researchFontFamily,
                        color: '#0f172a',
                        marginTop: '2pt',
                        marginBottom: '8pt',
                        direction: 'rtl'
                      }}
                    >
                      {renderInlineFormatting(cleanText)}
                    </h2>
                  );
                }

                if (block.type === 'h3' || block.type === 'branch') {
                  return (
                    <h3
                      key={idx}
                      className="topic-h3"
                      dir="rtl"
                      style={{
                        fontSize: '16pt',
                        fontWeight: 'bold',
                        textAlign: 'right',
                        fontFamily: researchFontFamily,
                        color: '#0f172a',
                        marginTop: '8pt',
                        marginBottom: '6pt',
                        direction: 'rtl'
                      }}
                    >
                      {renderInlineFormatting(cleanText)}
                    </h3>
                  );
                }

                if (block.type === 'spacer') {
                  return (
                    <div
                      key={idx}
                      className="spacer-line"
                      aria-hidden="true"
                      style={{
                        height: '24pt',
                        width: '100%',
                        pointerEvents: 'none'
                      }}
                    />
                  );
                }

                return (
                  <p
                    key={idx}
                    className="page-body-p research-body"
                    dir="rtl"
                    style={{
                      fontFamily: researchFontFamily,
                      fontSize: '16pt',
                      lineHeight: '1.5',
                      textAlign: 'justify',
                      color: '#0f172a',
                      marginTop: '0',
                      marginBottom: '6pt',
                      direction: 'rtl'
                    }}
                  >
                    {renderInlineFormatting(cleanText)}
                  </p>
                );
              })}
            </div>
          </div>
        );
      }

      case 'topic': {
        const renderFormattedTopicText = (text) => {
          if (!text) return null;
          const lines = text.split('\n');

          return lines.map((line, lIdx) => {
            const re = /(\(\d+\)|\([\u0660-\u0669]+\))([.،,؛;]?)/g;
            if (!line.match(re)) {
              return (
                <React.Fragment key={lIdx}>
                  <span>{renderInlineFormatting(line)}</span>
                  {lIdx < lines.length - 1 && <br />}
                </React.Fragment>
              );
            }

            const segments = [];
            let lastIndex = 0;
            let match;

            while ((match = re.exec(line)) !== null) {
              const fullMarker = match[0];
              const textBefore = line.substring(lastIndex, match.index);
              segments.push({
                textBefore,
                marker: fullMarker
              });
              lastIndex = re.lastIndex;
            }

            const trailingText = line.substring(lastIndex).trimStart();
            if (trailingText) {
              segments.push({
                textBefore: trailingText,
                marker: null
              });
            }

            return (
              <React.Fragment key={lIdx}>
                {segments.map((seg, sIdx) => (
                  <React.Fragment key={sIdx}>
                    {seg.textBefore && <span>{renderInlineFormatting(seg.textBefore)}</span>}
                    {seg.marker && (
                      <span
                        className="inline-footnote-marker"
                        dir="rtl"
                        style={{
                          color: '#000000',
                          fontWeight: 'normal',
                          fontFamily: researchFontFamily,
                          fontSize: '16pt',
                          margin: '0 2px',
                          display: 'inline-block',
                          lineHeight: 'inherit',
                          verticalAlign: 'baseline',
                          whiteSpace: 'nowrap',
                          direction: 'rtl',
                          unicodeBidi: 'isolate'
                        }}
                      >
                        {toArabicIndicDigits(seg.marker)}
                      </span>
                    )}
                  </React.Fragment>
                ))}
                {lIdx < lines.length - 1 && <br />}
              </React.Fragment>
            );
          });
        };

        // Dynamically determine if המبحث exists and highest academic level
        const hasMabhath = page.hasMabhath !== undefined
          ? page.hasMabhath
          : (!!page.mabhathTitle || !!page.mabhathId || hasMabhathLevel(page.blocks, page.researchContext || page.data));
        const highestLevel = hasMabhath ? ACADEMIC_LEVELS.MABHATH : ACADEMIC_LEVELS.MATALAB;

        // Extract normalized elements from blocks, handling embedded branches/mataleeb/mabahith within paragraphs
        const normalizedElements = [];
        (page.blocks || []).forEach((block) => {
          if (!block) return;
          if (block.type === 'spacer') {
            normalizedElements.push({ type: 'spacer' });
            return;
          }
          if (!block.text) return;
          const textTrim = block.text.trim();
          if (!textTrim) return;

          const level = detectAcademicLevel(block);

          if ((level === ACADEMIC_LEVELS.MABHATH || level === ACADEMIC_LEVELS.MATALAB || level === ACADEMIC_LEVELS.BRANCH) && !textTrim.includes('\n')) {
            normalizedElements.push({ type: level, text: textTrim, structureNodeId: block.structureNodeId, blockId: block.blockId });
            return;
          }

          if (block.type === 'intro_phrase' || ((block.type === 'subheading' || block.type === 'h2') && /^(وفيه|وفيهما)/i.test(textTrim))) {
            normalizedElements.push({ type: 'intro_phrase', text: textTrim });
            return;
          }

          if (block.type === 'quote') {
            normalizedElements.push({ type: 'quote', text: block.text });
            return;
          }

          // Inspect paragraph for embedded academic heading lines
          const lines = block.text.split('\n');
          let currentParagraphLines = [];

          const flushParagraph = () => {
            if (currentParagraphLines.length > 0) {
              const pText = currentParagraphLines.join('\n').trim();
              if (pText) {
                normalizedElements.push({ type: 'paragraph', text: pText });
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
              normalizedElements.push({ type: lineLevel, text: lineTrim, structureNodeId: block.structureNodeId, blockId: block.blockId });
            } else {
              currentParagraphLines.push(line);
            }
          });

          flushParagraph();
        });

        return (
          <div className="flex flex-col h-full min-h-0" dir="rtl" style={{ direction: 'rtl', textAlign: 'right', fontFamily: researchFontFamily }}>
            <div
              className="flex-1 min-h-0"
              dir="rtl"
              style={{
                direction: 'rtl',
                textAlign: 'right',
                minHeight: 0,
                paddingBottom: (page.footnotes && page.footnotes.length > 0) ? '12pt' : '0'
              }}
            >
              {normalizedElements.map((el, idx) => {
                const elLevel = detectAcademicLevel(el);
                const displayTitle = el.text;
                const styleConfig = resolveAcademicHeadingStyle(el, highestLevel);

                // 1. MAIN TOPIC (Highest level present -> 18pt Bold Centered)
                if (styleConfig.isMainHeading) {
                  return (
                    <h1
                      key={idx}
                      id={el.structureNodeId || el.blockId || undefined}
                      className="main-heading page-h1-heading mb-2"
                      dir="rtl"
                      style={{
                        fontSize: '18pt',
                        fontWeight: 'bold',
                        textAlign: 'center',
                        fontFamily: researchFontFamily,
                        color: '#0f172a',
                        direction: 'rtl',
                        display: 'block',
                        width: '100%',
                        marginLeft: 'auto',
                        marginRight: 'auto',
                        marginTop: '0',
                        marginBottom: '8pt'
                      }}
                    >
                      {displayTitle}
                    </h1>
                  );
                }

                // 2. SUBORDINATE / CHILD TOPICS (Subordinate levels -> 17pt Bold Right-Aligned)
                if (styleConfig.isSubHeading) {
                  return (
                    <h2
                      key={idx}
                      id={el.structureNodeId || el.blockId || undefined}
                      className="sub-heading page-h2-subheading mt-3 mb-1.5"
                      dir="rtl"
                      style={{
                        fontSize: '17pt',
                        fontWeight: 'bold',
                        textAlign: 'right',
                        fontFamily: researchFontFamily,
                        color: '#0f172a',
                        direction: 'rtl',
                        display: 'block',
                        width: '100%',
                        marginTop: '2pt',
                        marginBottom: '8pt'
                      }}
                    >
                      {displayTitle}
                    </h2>
                  );
                }

                // Intro Phrase ("وفيه مطلبان" / "وفيه ثلاثة مطالب"): 16pt Normal Weight Right-Aligned
                if (el.type === 'intro_phrase') {
                  return (
                    <div
                      key={idx}
                      className="mabhath-intro-phrase"
                      dir="rtl"
                      style={{
                        fontSize: '16pt',
                        fontWeight: 'normal',
                        textAlign: 'right',
                        fontFamily: researchFontFamily,
                        color: '#0f172a',
                        direction: 'rtl',
                        display: 'block',
                        width: '100%',
                        marginTop: '4pt',
                        marginBottom: '8pt',
                        lineHeight: '1.5'
                      }}
                    >
                      {el.text}
                    </div>
                  );
                }

                if (el.type === 'quote') {
                  return (
                    <blockquote
                      key={idx}
                      className="border-r-4 border-teal-800 bg-amber-50/50 p-2 pr-4 my-2 italic leading-[1.5]"
                      dir="rtl"
                      style={{
                        fontSize: '16pt',
                        lineHeight: '1.5',
                        fontFamily: researchFontFamily,
                        direction: 'rtl',
                        textAlign: 'right'
                      }}
                    >
                      {renderFormattedTopicText(el.text)}
                    </blockquote>
                  );
                }

                if (el.type === 'spacer') {
                  return (
                    <div
                      key={idx}
                      className="spacer-line"
                      aria-hidden="true"
                      style={{
                        height: '24pt',
                        width: '100%',
                        pointerEvents: 'none'
                      }}
                    />
                  );
                }

                // 3. Normal Body Text: 16pt Normal Weight
                return (
                  <p
                    key={idx}
                    className="page-body-p mb-2"
                    dir="rtl"
                    style={{
                      fontSize: '16pt',
                      fontWeight: 'normal',
                      textAlign: 'justify',
                      fontFamily: researchFontFamily,
                      color: '#0f172a',
                      lineHeight: '1.5',
                      direction: 'rtl',
                      marginTop: '0',
                      marginBottom: '6pt'
                    }}
                  >
                    {renderFormattedTopicText(el.text)}
                  </p>
                );
              })}
            </div>

            {/* Page-Based Footnotes Section with Short Separator */}
            {page.footnotes && page.footnotes.length > 0 && (
              <div className="page-footnotes-container mt-3 pt-1" dir="rtl" style={{ direction: 'rtl', textAlign: 'right', width: '100%', alignSelf: 'flex-start', marginTop: 'auto', flexShrink: 0, position: 'relative' }}>
                <div className="page-footnotes-separator" style={{ marginRight: 0, marginLeft: 'auto', display: 'block' }}></div>
                <div className="flex flex-col gap-1 w-full" dir="rtl" style={{ direction: 'rtl', textAlign: 'right', width: '100%', alignSelf: 'flex-start' }}>
                  {page.footnotes.map((fn, idx) => (
                    <div
                      key={idx}
                      className="page-footnote-item"
                      dir="rtl"
                      style={{
                        fontSize: '12pt',
                        fontFamily: researchFontFamily,
                        color: '#1e293b',
                        lineHeight: '1.35',
                        textAlign: 'right',
                        direction: 'rtl',
                        width: '100%',
                        alignSelf: 'flex-start'
                      }}
                    >
                      <span
                        className="font-bold ml-1.5"
                        dir="rtl"
                        style={{ color: '#000000', fontWeight: 'bold', direction: 'rtl', unicodeBidi: 'isolate' }}
                      >
                        {toArabicIndicDigits(fn.marker || `(${fn.numberAr || fn.number})`)}
                      </span>
                      <span dir="rtl" style={{ direction: 'rtl', textAlign: 'right' }}>{fn.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      }

      case 'conclusion': {
        const d = page.data || {};
        const openingParagraph =
          d.opening ||
          d.text ||
          '';
        const isContinuation = page.isContinuation;

        let points = d.points || [];
        if (page.blocks && page.blocks.length > 0) {
          const pointBlocks = page.blocks.filter((b) => b.type === 'paragraph');
          if (pointBlocks.length > 0 && isContinuation) {
            points = pointBlocks.map((b) => b.text.replace(/^\.\d+\s*/, ''));
          }
        }

        return (
          <div className="flex flex-col h-full" dir="rtl" style={{ direction: 'rtl', textAlign: 'right', fontFamily: researchFontFamily }}>
            {!isContinuation ? (
              <h1 className="page-h1-heading mb-4 text-slate-900" dir="rtl" style={{ direction: 'rtl', textAlign: 'center', fontFamily: researchFontFamily }}>
                {page.title || d.title || 'الخاتمة'}
              </h1>
            ) : (
              <div className="text-xs font-bold text-slate-400 mb-2 font-cairo text-right" dir="rtl" style={{ direction: 'rtl', textAlign: 'right' }}>
                {page.title || 'الخاتمة'}
              </div>
            )}

            {/* Unnumbered Introductory Paragraph (16pt Amiri, exact normal paragraph style) */}
            {!isContinuation && openingParagraph && (
              <p className="page-body-p mb-3 text-slate-900" dir="rtl" style={{ direction: 'rtl', textAlign: 'justify', lineHeight: '1.5', fontSize: '16pt', fontFamily: researchFontFamily }}>
                {openingParagraph}
              </p>
            )}

            {/* Structurally Numbered Results List (16pt Amiri) */}
            <div className="flex flex-col gap-2.5 mt-1" dir="rtl" style={{ direction: 'rtl', textAlign: 'right' }}>
              {points.map((pt, idx) => (
                <div key={idx} className="page-body-p flex gap-2 items-start text-slate-900" dir="rtl" style={{ direction: 'rtl', textAlign: 'right', lineHeight: '1.5', fontSize: '16pt', fontFamily: researchFontFamily }}>
                  <span className="font-bold text-black flex-shrink-0" dir="rtl" style={{ direction: 'rtl', color: '#000000', lineHeight: '1.5' }}>
                    {toArabicIndicDigits(idx + 1)}.
                  </span>
                  <span className="flex-1 text-right" dir="rtl" style={{ direction: 'rtl', textAlign: 'right', lineHeight: '1.5' }}>
                    {pt}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'references': {
        const d = page.data || {};
        const isContinuation = page.isContinuation;
        return (
          <div className="flex flex-col h-full" dir="rtl" style={{ direction: 'rtl', textAlign: 'right', fontFamily: researchFontFamily }}>
            {!isContinuation ? (
              <h1 className="main-heading page-h1-heading mb-4 text-slate-900" dir="rtl" style={{ direction: 'rtl', textAlign: 'center', fontFamily: researchFontFamily }}>
                {page.title || 'المصادر والمراجع'}
              </h1>
            ) : (
              <div className="text-xs font-bold text-slate-400 mb-2 font-cairo text-right" dir="rtl" style={{ direction: 'rtl', textAlign: 'right' }}>
                {page.title || 'المصادر والمراجع'}
              </div>
            )}
            <div className="flex flex-col gap-2 mt-2" dir="rtl" style={{ direction: 'rtl', textAlign: 'right' }}>
              {(d.references || page.references || []).map((ref, idx) => (
                <div
                  key={idx}
                  className="page-body-p flex gap-2 items-baseline text-right"
                  dir="rtl"
                  style={{ direction: 'rtl', textAlign: 'right', lineHeight: '1.5', fontSize: '16pt', fontFamily: researchFontFamily }}
                >
                  <span
                    className="font-bold flex-shrink-0"
                    dir="rtl"
                    style={{ direction: 'rtl', minWidth: '24px', textAlign: 'right', color: '#000000', lineHeight: '1.5' }}
                  >
                    {ref.orderAr || ref.order}.
                  </span>
                  <span
                    className="flex-1 text-right"
                    dir="rtl"
                    style={{ direction: 'rtl', textAlign: 'right', lineHeight: '1.5' }}
                  >
                    {ref.displayText || ref.book}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'toc': {
        const d = page.data || {};
        const isContinuation = page.isContinuation;
        return (
          <div className="flex flex-col h-full" dir="rtl" style={{ direction: 'rtl', fontFamily: researchFontFamily }}>
            {!isContinuation ? (
              <h1 className="main-heading page-h1-heading mb-4 text-slate-900" dir="rtl" style={{ direction: 'rtl', textAlign: 'center', fontFamily: researchFontFamily }}>
                {page.title || 'فهرس الموضوعات'}
              </h1>
            ) : (
              <div className="text-xs font-bold text-slate-400 mb-2 font-cairo text-right" dir="rtl" style={{ direction: 'rtl', textAlign: 'right' }}>
                {page.title || 'فهرس الموضوعات'}
              </div>
            )}
            <div className="toc-container-preview" dir="rtl" style={{ direction: 'rtl', width: '100%' }}>
              <div
                className="flex justify-between items-center bg-slate-100 border border-slate-300 px-4 py-1.5 font-bold text-[16pt] mb-3 text-teal-900"
                dir="rtl"
                style={{ direction: 'rtl' }}
              >
                <span className="text-right" style={{ textAlign: 'right' }}>الموضوع</span>
                <span className="text-left" style={{ textAlign: 'left' }}>الصفحة</span>
              </div>
              <div className="flex flex-col gap-2" dir="rtl" style={{ direction: 'rtl' }}>
                {(d.entries || []).map((entry, idx) => (
                  <div
                    key={idx}
                    onClick={() => onTOCLinkClick && onTOCLinkClick(entry.pageNumber, entry.targetId)}
                    className={`toc-row-preview cursor-pointer hover:text-teal-700 transition-colors ${entry.level === 2 ? 'pr-6 text-[15pt] text-slate-700' : 'font-bold text-[16pt]'}`}
                    dir="rtl"
                    style={{ direction: 'rtl', width: '100%', display: 'flex', alignItems: 'baseline' }}
                  >
                    <span className="text-right whitespace-nowrap" dir="rtl" style={{ textAlign: 'right' }}>
                      {entry.title}
                    </span>
                    <span className="toc-leader-dots"></span>
                    <span
                      className="font-bold font-amiri text-black text-left"
                      dir="ltr"
                      style={{ textAlign: 'left', minWidth: '24px' }}
                    >
                      {entry.pageNumberAr || entry.pageNumber}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      }

      default:
        return <div className="page-body-p" dir="rtl" style={{ direction: 'rtl', textAlign: 'right' }}>{page.title}</div>;
    }
  };

  const isCover = page.pageType === 'cover';

  return (
    <div className="a4-sheet" id={page.anchorId} dir="rtl" style={{ direction: 'rtl', ...(!isCover && { fontFamily: researchFontFamily, '--research-font': researchFontFamily }) }}>
      <BorderFrame borderSvg={borderSvg} borderId={borderId} />
      {isCover ? (
        <>
          <div className="a4-cover-layer" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 2 }}>
            {renderContent()}
          </div>
          <div
            className="a4-footer-layer"
            dir="rtl"
            style={{
              direction: 'rtl',
              fontFamily: researchFontFamily,
              '--research-font': researchFontFamily,
              zIndex: 3
            }}
          >
            <span>{page.pageNumberAr || page.pageNumber || '١'}</span>
          </div>
        </>
      ) : (
        <>
          <div className="a4-content-layer" dir="rtl" style={{ direction: 'rtl', textAlign: 'right' }}>
            {renderContent()}
          </div>
          <div
            className="a4-footer-layer"
            dir="rtl"
            style={{
              direction: 'rtl',
              fontFamily: researchFontFamily,
              '--research-font': researchFontFamily
            }}
          >
            <span>{page.pageNumberAr || page.pageNumber}</span>
          </div>
        </>
      )}
    </div>
  );
};

export default A4Page;
