const { test, describe } = require('node:test');
const assert = require('node:assert');
const { calculateAcademicYears, getHijriYear } = require('../src/utils/academicYear');
const DocumentBuilder = require('../src/services/document/documentBuilder');
const PDFGenerator = require('../src/services/pdf/pdfGenerator');
const Research = require('../src/models/Research');

describe('Focused Fixes Verification', () => {
  describe('1 & 2. Cover defaults & Dynamic Academic Years', () => {
    test('Gregorian academic year boundaries at September 1', () => {
      // August 2026 -> 2025–2026
      const aug2026 = calculateAcademicYears(new Date(2026, 7, 15));
      assert.strictEqual(aug2026.gregorianYear, '2025–2026');
      assert.strictEqual(aug2026.startGregorian, 2025);
      assert.strictEqual(aug2026.endGregorian, 2026);

      // September 1, 2026 -> 2026–2027
      const sep1_2026 = calculateAcademicYears(new Date(2026, 8, 1));
      assert.strictEqual(sep1_2026.gregorianYear, '2026–2027');
      assert.strictEqual(sep1_2026.startGregorian, 2026);
      assert.strictEqual(sep1_2026.endGregorian, 2027);

      // August 2027 -> 2026–2027
      const aug2027 = calculateAcademicYears(new Date(2027, 7, 20));
      assert.strictEqual(aug2027.gregorianYear, '2026–2027');
      assert.strictEqual(aug2027.startGregorian, 2026);
      assert.strictEqual(aug2027.endGregorian, 2027);

      // September 1, 2027 -> 2027–2028
      const sep1_2027 = calculateAcademicYears(new Date(2027, 8, 1));
      assert.strictEqual(sep1_2027.gregorianYear, '2027–2028');
      assert.strictEqual(sep1_2027.startGregorian, 2027);
      assert.strictEqual(sep1_2027.endGregorian, 2028);
    });

    test('Hijri academic year converts dynamically without hardcoded year', () => {
      const sep1_2026 = calculateAcademicYears(new Date(2026, 8, 1));
      assert.ok(sep1_2026.academicYear.includes('1448–1449هـ'));

      const aug2026 = calculateAcademicYears(new Date(2026, 7, 15));
      assert.ok(aug2026.academicYear.includes('1447–1448هـ'));
    });

    test('Research model default cover fields are prefilled with Somali republic, Hormuud university, Sharia college', () => {
      const dummy = new Research({ userId: '507f191e810c19729de860ea' });
      assert.strictEqual(dummy.cover.country, 'جمهورية الصومال');
      assert.strictEqual(dummy.cover.university, 'جامعة هرمود');
      assert.strictEqual(dummy.cover.college, 'كلية الشريعة والقيادة');
    });
  });

  describe('3. References numbering must be black (#000000)', () => {
    test('PDFGenerator styles .ref-num with solid black #000000', async () => {
      const sampleResearch = {
        title: 'بحث تجريبي',
        fontFamily: 'default',
        cover: {
          country: 'جمهورية الصومال',
          university: 'جامعة هرمود',
          college: 'كلية الشريعة والقيادة'
        },
        references: [
          { order: 1, book: 'صحيح البخاري', displayText: 'صحيح البخاري' },
          { order: 2, book: 'صحيح مسلم', displayText: 'صحيح مسلم' }
        ],
        topics: []
      };

      const docModel = DocumentBuilder.buildDocument(sampleResearch);
      const html = PDFGenerator.buildDocumentHTML(docModel);

      // Verify .ref-num CSS color is solid black
      assert.ok(html.includes('.ref-num'), 'Should include .ref-num CSS rule');
      assert.ok(html.includes('color: #000000 !important;'), 'ref-num must be solid black');
      assert.match(html, /\.ref-num\s*\{[^}]*color:\s*#000000/);
    });
  });

  describe('4. Footnote marker size and styling', () => {
    test('PDF HTML styles inline-footnote-marker matching surrounding paragraph text (16pt baseline)', async () => {
      const docModel = DocumentBuilder.buildDocument({
        title: 'بحث الفقه',
        fontFamily: 'default',
        cover: { country: 'جمهورية الصومال', university: 'جامعة هرمود', college: 'كلية الشريعة والقيادة' }
      });
      const html = PDFGenerator.buildDocumentHTML(docModel);

      assert.ok(html.includes('.inline-footnote-marker'), 'HTML must include .inline-footnote-marker rule');
      assert.ok(html.includes('font-size: 16pt !important;'), 'Marker font-size must be 16pt');
      assert.ok(html.includes('vertical-align: baseline !important;'), 'Marker vertical-align must be baseline');
      assert.ok(html.includes('line-height: inherit !important;'), 'Marker line-height must be inherit');
      assert.ok(html.includes('color: #000000 !important;'), 'Marker must be solid black');
    });
  });

  describe('5. Step 4 Empty research content verification', () => {
    test('New research topics start with empty rawContent and empty footnotes', () => {
      const r = new Research({
        userId: '507f191e810c19729de860ea',
        title: 'بحث التفسير',
        topics: [
          {
            topicId: 'topic-1',
            order: 1,
            h1Title: 'المطلب الأول: تمهيد في أصول التفسير',
            rawContent: '',
            blocks: [{ type: 'h1', text: 'المطلب الأول: تمهيد في أصول التفسير' }],
            footnotes: []
          }
        ]
      });

      assert.strictEqual(r.topics[0].rawContent, '');
      assert.strictEqual(r.topics[0].footnotes.length, 0);
      assert.strictEqual(r.topics[0].blocks.length, 1);
      assert.strictEqual(r.topics[0].blocks[0].type, 'h1');
    });

    test('Topic pages in DocumentBuilder without user content contain only headings and no paragraphs or footnotes', () => {
      const r = {
        title: 'بحث الفقه المعاصر',
        topics: [
          {
            topicId: 'topic-1',
            order: 1,
            h1Title: 'المطلب الأول: تعريف المعاملات المالية',
            rawContent: '',
            blocks: [{ type: 'h1', text: 'المطلب الأول: تعريف المعاملات المالية' }],
            footnotes: []
          }
        ]
      };

      const docModel = DocumentBuilder.buildDocument(r);
      const topicPages = docModel.pages.filter((p) => p.pageType === 'topic');
      assert.strictEqual(topicPages.length, 1);

      const page = topicPages[0];
      // Footnotes must be empty
      assert.strictEqual((page.footnotes || []).length, 0);

      // Paragraphs must be empty
      const paragraphBlocks = (page.blocks || []).filter((b) => b.type === 'paragraph');
      assert.strictEqual(paragraphBlocks.length, 0, 'No paragraphs should exist in an empty topic');

      // The HTML generated must not contain sample text or footnotes container
      const html = PDFGenerator.buildDocumentHTML(docModel);
      assert.ok(!html.includes('افتعال من العكوف'), 'No sample text should appear in generated PDF HTML');
      assert.ok(!html.includes('المصباح المنير في غريب الشرح الكبير'), 'No sample footnotes should appear');
      assert.ok(!html.includes('<div class="footnotes-container">'), 'Empty footnotes container should not be rendered');
    });

    test('Existing user-written content and footnotes are preserved and not cleared', () => {
      const genuineUserContent = 'هذا نص كتبه الباحث بنفسه في مشروعه الخاص.';
      const genuineFootnote = 'ابن كثير، تفسير القرآن العظيم، دار طيبة، ج1، ص 100.';
      const r = {
        title: 'بحث أصيل',
        topics: [
          {
            topicId: 'topic-1',
            order: 1,
            h1Title: 'المطلب الأول: النص الأصيل',
            rawContent: genuineUserContent,
            blocks: [
              { type: 'h1', text: 'المطلب الأول: النص الأصيل' },
              { type: 'paragraph', text: genuineUserContent }
            ],
            footnotes: [
              { footnoteId: 'fn-1', number: 1, marker: '(1)', text: genuineFootnote }
            ]
          }
        ]
      };

      const docModel = DocumentBuilder.buildDocument(r);
      const topicPages = docModel.pages.filter((p) => p.pageType === 'topic');
      assert.strictEqual(topicPages.length, 1);

      const page = topicPages[0];
      assert.strictEqual(page.footnotes.length, 1);
      assert.strictEqual(page.footnotes[0].text, genuineFootnote);

      const html = PDFGenerator.buildDocumentHTML(docModel);
      assert.ok(html.includes(genuineUserContent), 'User written content must be present in HTML');
      assert.ok(html.includes(genuineFootnote), 'User footnote must be present in HTML');
    });
  });
});
