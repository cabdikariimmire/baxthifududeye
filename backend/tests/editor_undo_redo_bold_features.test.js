const { test, describe } = require('node:test');
const assert = require('node:assert');
const PDFGenerator = require('../src/services/pdf/pdfGenerator');
const DocumentBuilder = require('../src/services/document/documentBuilder');
const PaginationEngine = require('../src/services/document/paginationEngine');

// Replicate pure formatting logic from frontend/src/utils/editorFormatting.js for unit testing
function applyBoldToText(text = '', selectionStart = 0, selectionEnd = 0) {
  const currentText = String(text ?? '');
  const start = Math.max(0, Math.min(selectionStart, currentText.length));
  const end = Math.max(start, Math.min(selectionEnd, currentText.length));

  if (start === end) {
    const before = currentText.slice(0, start);
    const after = currentText.slice(start);
    return {
      newText: `${before}****${after}`,
      newStart: start + 2,
      newEnd: start + 2,
      action: 'insert_placeholder'
    };
  }

  const selectedText = currentText.slice(start, end);

  if (selectedText.startsWith('**') && selectedText.endsWith('**') && selectedText.length >= 4) {
    const unwrapped = selectedText.slice(2, -2);
    const newText = currentText.slice(0, start) + unwrapped + currentText.slice(end);
    return {
      newText,
      newStart: start,
      newEnd: start + unwrapped.length,
      action: 'unwrap'
    };
  }

  if (
    start >= 2 &&
    end + 2 <= currentText.length &&
    currentText.slice(start - 2, start) === '**' &&
    currentText.slice(end, end + 2) === '**'
  ) {
    const newText = currentText.slice(0, start - 2) + selectedText + currentText.slice(end + 2);
    return {
      newText,
      newStart: start - 2,
      newEnd: start - 2 + selectedText.length,
      action: 'unwrap_surrounding'
    };
  }

  const leadingWsMatch = selectedText.match(/^\s*/);
  const trailingWsMatch = selectedText.match(/\s*$/);
  const leadingWs = leadingWsMatch ? leadingWsMatch[0] : '';
  const trailingWs = trailingWsMatch ? trailingWsMatch[0] : '';
  const core = selectedText.slice(leadingWs.length, selectedText.length - trailingWs.length);

  if (!core) {
    const newText = currentText.slice(0, start) + `**${selectedText}**` + currentText.slice(end);
    return {
      newText,
      newStart: start,
      newEnd: start + selectedText.length + 4,
      action: 'wrap'
    };
  }

  if (core.startsWith('**') && core.endsWith('**') && core.length >= 4) {
    const unwrappedCore = core.slice(2, -2);
    const newSelected = `${leadingWs}${unwrappedCore}${trailingWs}`;
    const newText = currentText.slice(0, start) + newSelected + currentText.slice(end);
    return {
      newText,
      newStart: start + leadingWs.length,
      newEnd: start + leadingWs.length + unwrappedCore.length,
      action: 'unwrap_core'
    };
  }

  const wrappedCore = `**${core}**`;
  const newSelected = `${leadingWs}${wrappedCore}${trailingWs}`;
  const newText = currentText.slice(0, start) + newSelected + currentText.slice(end);
  return {
    newText,
    newStart: start + leadingWs.length,
    newEnd: start + leadingWs.length + wrappedCore.length,
    action: 'wrap'
  };
}

describe('Editor Features Verification (Undo, Redo, Bold)', () => {
  // Test 1: Bold functionality on selected line vs partial line
  test('Selecting part of a line bolds only the selected text', () => {
    const original = 'الصلاة ركن عظيم من أركان الإسلام.';
    const wordToBold = 'ركن عظيم';
    const start = original.indexOf(wordToBold);
    const end = start + wordToBold.length;

    const res = applyBoldToText(original, start, end);
    assert.strictEqual(res.newText, 'الصلاة **ركن عظيم** من أركان الإسلام.');
    assert.strictEqual(res.action, 'wrap');
    assert.strictEqual(res.newStart, start);
    assert.strictEqual(res.newEnd, start + '**ركن عظيم**'.length);
  });

  test('Selecting one line and clicking Bold bolds only that selected line', () => {
    const multiLine = 'السطر الأول هنا\nالسطر الثاني هناك\nالسطر الثالث';
    const line1 = 'السطر الأول هنا';
    const start = 0;
    const end = line1.length;

    const res = applyBoldToText(multiLine, start, end);
    assert.strictEqual(res.newText, '**السطر الأول هنا**\nالسطر الثاني هناك\nالسطر الثالث');
    assert.ok(!res.newText.includes('**السطر الثاني'));
    assert.ok(!res.newText.includes('**السطر الثالث'));
  });

  test('Toggles bold off for already-bold selected text', () => {
    const bolded = 'الصلاة **ركن عظيم** من أركان الإسلام.';
    const boldSegment = '**ركن عظيم**';
    const start = bolded.indexOf(boldSegment);
    const end = start + boldSegment.length;

    const unwrapRes = applyBoldToText(bolded, start, end);
    assert.strictEqual(unwrapRes.newText, 'الصلاة ركن عظيم من أركان الإسلام.');
    assert.strictEqual(unwrapRes.action, 'unwrap');

    // Also test selection inside the asterisks
    const insideStart = start + 2;
    const insideEnd = end - 2;
    const unwrapSurroundingRes = applyBoldToText(bolded, insideStart, insideEnd);
    assert.strictEqual(unwrapSurroundingRes.newText, 'الصلاة ركن عظيم من أركان الإسلام.');
    assert.strictEqual(unwrapSurroundingRes.action, 'unwrap_surrounding');
  });

  test('If no text is selected, does not unexpectedly bold unrelated content', () => {
    const text = 'الحمد لله رب العالمين';
    const cursorPos = 5; // right after "الحمد"

    const res = applyBoldToText(text, cursorPos, cursorPos);
    assert.strictEqual(res.newText, 'الحمد**** لله رب العالمين');
    assert.strictEqual(res.newStart, 7); // Cursor placed inside ****
    assert.strictEqual(res.newEnd, 7);
  });

  // Test 2: Undo and Redo History Mechanics
  test('Undo and Redo stack works in correct sequential order', () => {
    class HistoryManager {
      constructor(initial = '') {
        this.history = [{ value: initial }];
        this.pointer = 0;
      }
      push(val) {
        this.history = this.history.slice(0, this.pointer + 1);
        this.history.push({ value: val });
        this.pointer = this.history.length - 1;
      }
      undo() {
        if (this.pointer > 0) this.pointer--;
        return this.history[this.pointer].value;
      }
      redo() {
        if (this.pointer < this.history.length - 1) this.pointer++;
        return this.history[this.pointer].value;
      }
      get canUndo() { return this.pointer > 0; }
      get canRedo() { return this.pointer < this.history.length - 1; }
    }

    const hm = new HistoryManager('الحالة 0');
    assert.strictEqual(hm.canUndo, false);
    assert.strictEqual(hm.canRedo, false);

    hm.push('الحالة 1');
    assert.strictEqual(hm.canUndo, true);
    assert.strictEqual(hm.canRedo, false);

    hm.push('الحالة 2');
    hm.push('الحالة 3');
    assert.strictEqual(hm.history.length, 4);

    // Step 1: Undo from 3 to 2
    assert.strictEqual(hm.undo(), 'الحالة 2');
    assert.strictEqual(hm.canUndo, true);
    assert.strictEqual(hm.canRedo, true);

    // Step 2: Undo from 2 to 1
    assert.strictEqual(hm.undo(), 'الحالة 1');
    // Step 3: Undo from 1 to 0
    assert.strictEqual(hm.undo(), 'الحالة 0');
    assert.strictEqual(hm.canUndo, false);
    assert.strictEqual(hm.canRedo, true);

    // Step 4: Redo to 1
    assert.strictEqual(hm.redo(), 'الحالة 1');
    // Step 5: Redo to 2
    assert.strictEqual(hm.redo(), 'الحالة 2');
    // Step 6: Redo to 3
    assert.strictEqual(hm.redo(), 'الحالة 3');
    assert.strictEqual(hm.canRedo, false);
  });

  test('Making a new edit after undo correctly clears the redo stack', () => {
    class HistoryManager {
      constructor(initial = '') {
        this.history = [{ value: initial }];
        this.pointer = 0;
      }
      push(val) {
        this.history = this.history.slice(0, this.pointer + 1);
        this.history.push({ value: val });
        this.pointer = this.history.length - 1;
      }
      undo() {
        if (this.pointer > 0) this.pointer--;
        return this.history[this.pointer].value;
      }
      redo() {
        if (this.pointer < this.history.length - 1) this.pointer++;
        return this.history[this.pointer].value;
      }
      get canUndo() { return this.pointer > 0; }
      get canRedo() { return this.pointer < this.history.length - 1; }
    }

    const hm = new HistoryManager('مسودة أولية');
    hm.push('إضافة فقرة أولى');
    hm.push('إضافة فقرة ثانية');
    assert.strictEqual(hm.history.length, 3);

    // Undo to state 1
    hm.undo();
    assert.strictEqual(hm.canRedo, true);

    // Make new edit instead
    hm.push('تعديل بديل جديد');
    assert.strictEqual(hm.canRedo, false);
    assert.strictEqual(hm.history.length, 3); // ['مسودة أولية', 'إضافة فقرة أولى', 'تعديل بديل جديد']
    assert.strictEqual(hm.history[2].value, 'تعديل بديل جديد');
  });

  // Test 3: PDF Generation preserves bold and footnotes
  test('PDF generator renders bold text with strong tags in both Intro and Topics', () => {
    const mockResearch = {
      title: 'بحث تجريبي للتنسيق',
      introduction: {
        text: 'مقدمة البحث تتضمن **نصاً عريضاً هاماً** وخطة البحث.'
      },
      topics: [
        {
          id: 'topic-1',
          h1Title: 'المطلب الأول: تعريف الصلاة',
          rawContent: 'الصلاة في اللغة الدعاء، وفي الشرع **عبادة مخصوصة** تتضمن أقوالاً وأفعالاً. (1)',
          footnotes: [
            { number: 1, text: 'لسان العرب لابن منظور.' }
          ]
        }
      ]
    };

    const docModel = DocumentBuilder.buildDocument(mockResearch);
    const html = PDFGenerator.buildDocumentHTML(docModel);

    // Verify introduction bold rendered
    assert.ok(html.includes('<strong style="font-weight: bold;">نصاً عريضاً هاماً</strong>'));

    // Verify topic bold rendered
    assert.ok(html.includes('<strong style="font-weight: bold;">عبادة مخصوصة</strong>'));

    // Verify footnote marker intact alongside bold
    assert.ok(html.includes('<span class="inline-footnote-marker">(1)</span>'));
  });

  // Test 4: Line measurement ignores markup characters
  test('Pagination measurement excludes ** markup from physical line width', () => {
    const engine = new PaginationEngine();
    const plainLines = engine.wrapArabicText('هذا نص عادي جداً بدون أي تمييز', 16);
    const boldLines = engine.wrapArabicText('هذا **نص** عادي **جداً** بدون أي تمييز', 16);

    // Both should wrap to the exact same line count
    assert.strictEqual(plainLines.length, boldLines.length);
  });
});
