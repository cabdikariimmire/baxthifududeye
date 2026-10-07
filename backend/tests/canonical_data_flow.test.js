const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const DocumentBuilder = require('../src/services/document/documentBuilder');
const PDFGenerator = require('../src/services/pdf/pdfGenerator');
const Research = require('../src/models/Research');

describe('Canonical research data flow regressions', () => {
  test('Preview/PDF use the exact saved introduction text without injecting an opening', () => {
    const userText = 'TEST-INTRODUCTION-2026';
    const document = DocumentBuilder.buildDocument({
      introduction: { opening: 'UNREQUESTED-OPENING', text: userText },
      cover: {},
      topics: []
    });
    const html = PDFGenerator.buildDocumentHTML(document);

    assert.match(html, new RegExp(userText));
    assert.doesNotMatch(html, /UNREQUESTED-OPENING/);
  });

  test('A confirmed topic keeps its stable structure ID and exact body in the document model', () => {
    const userText = 'TEST-MATLAB-2026';
    const document = DocumentBuilder.buildDocument({
      structure: {
        tree: [{
          id: 'matlab-stable-1',
          type: 'matlab',
          title: 'عنوان محفوظ',
          children: []
        }]
      },
      topics: [{
        id: 'topic-row-1',
        topicId: 'matlab-stable-1',
        structureNodeId: 'matlab-stable-1',
        h1Title: 'المطلب الأول: عنوان محفوظ',
        rawContent: userText,
        blocks: [{ type: 'matlab', text: 'المطلب الأول: عنوان محفوظ' }, { type: 'paragraph', text: userText }],
        footnotes: []
      }]
    });

    const topicPages = document.pages.filter((page) => page.pageType === 'topic');
    assert.equal(topicPages.length, 1);
    assert.equal(topicPages[0].topicId, 'matlab-stable-1');
    assert.ok(topicPages[0].blocks.some((block) => block.text === userText));
  });

  test('Partial MySQL updates preserve nested data and invalidate derived page metadata', () => {
    const research = new Research({
      id: 'research-1',
      introduction: { text: 'A' },
      documentMetadata: { totalPages: 12 }
    });

    Research._applyUpdate(research, {
      $set: {
        introduction: { opening: '', text: 'B' },
        'documentMetadata.totalPages': null
      }
    });

    assert.equal(research.introduction.text, 'B');
    assert.equal(research.documentMetadata.totalPages, null);
  });
});
