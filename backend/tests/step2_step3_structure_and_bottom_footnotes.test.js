const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const {
  parsePlanTextToSemanticTree,
  normalizeToSemanticTree
} = require('../src/services/document/academicHierarchy');
const PaginationEngine = require('../src/services/document/paginationEngine');
const PDFGenerator = require('../src/services/pdf/pdfGenerator');
const documentSpec = require('../src/services/document/documentSpec');

describe('Step 2 → Step 3 structure and page-local footnote regressions', () => {
  test('plan headings become a stable canonical hierarchy for Step 3', () => {
    const tree = parsePlanTextToSemanticTree([
      'المبحث الأول: الاختبار المحفوظ',
      'المطلب الأول: عنوان المطلب',
      'الفرع الأول: عنوان الفرع'
    ].join('\n'));

    const reloadedTree = normalizeToSemanticTree(JSON.parse(JSON.stringify(tree)));
    assert.equal(reloadedTree.length, 1);
    assert.equal(reloadedTree[0].title, 'الاختبار المحفوظ');
    assert.equal(reloadedTree[0].children[0].title, 'عنوان المطلب');
    assert.equal(reloadedTree[0].children[0].children[0].title, 'عنوان الفرع');
    assert.equal(reloadedTree[0].id, 'mabhath-1');
    assert.equal(reloadedTree[0].children[0].id, 'matlab-mabhath-1-1');
    assert.equal(reloadedTree[0].children[0].children[0].id, 'branch-matlab-mabhath-1-1-1');
  });

  test('a footnote remains on the page containing its marker across pagination', () => {
    const engine = new PaginationEngine({ ...documentSpec, useBrowserMeasurement: false });
    const pages = engine.paginateSection({
      sectionType: 'topic',
      topicId: 'matlab-1',
      blocks: [
        { type: 'matlab', text: 'المطلب الأول: اختبار' },
        { type: 'paragraph', text: `${'نص طويل لاختبار الترحيل '.repeat(120)} (1) ${'تابع النص '.repeat(120)}` }
      ],
      footnotes: [{ footnoteId: 'fn-1', number: 1, marker: '(1)', text: 'مرجع الاختبار' }],
      startPageNumber: 3
    }).pages;

    const markerPage = pages.find((page) => page.blocks.some((block) => block.text?.includes('(1)')));
    assert.ok(markerPage, 'The marker must remain in a rendered page block');
    assert.ok(markerPage.footnotes.some((fn) => fn.footnoteId === 'fn-1'));
    assert.ok(markerPage.debugFootnoteHeight > 0);
    assert.ok(markerPage.debugContentHeight + markerPage.debugFootnoteHeight <= engine.usableHeightPt);
    assert.ok(pages.filter((page) => page.footnotes.some((fn) => fn.footnoteId === 'fn-1')).length === 1);
  });

  test('Preview/PDF render a bottom, RTL footnote area from the page model', () => {
    const document = {
      fontFamily: 'default',
      title: 'اختبار',
      pages: [{
        pageNumber: 3,
        pageType: 'topic',
        title: 'المطلب الأول',
        blocks: [{ type: 'paragraph', text: 'نص الاختبار (1)' }],
        footnotes: [{ footnoteId: 'fn-1', number: 1, marker: '(1)', text: 'مرجع الاختبار' }]
      }],
      border: null
    };
    const html = PDFGenerator.buildDocumentHTML(document);
    assert.match(html, /\.topic-content\s*\{[^}]*flex:\s*1 1 auto/);
    assert.match(html, /\.footnotes-container\s*\{[^}]*margin-top:\s*auto/);
    assert.match(html, /class="footnote-separator"/);
    assert.match(html, /class="footnote-item"[^>]*>[\s\S]*مرجع الاختبار/);
    assert.match(html, /class="footnotes-container"/);
    assert.match(html, /direction:\s*rtl/);
  });
});
