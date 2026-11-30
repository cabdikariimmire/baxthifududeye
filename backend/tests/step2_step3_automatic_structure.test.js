ndconst { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const {
  parsePlanTextToSemanticTree,
  normalizeToSemanticTree
} = require('../src/services/document/academicHierarchy');

describe('Automatic Step 2 → Step 3 academic structure', () => {
  test('extracts explicit Mabhath/Matlab headings with exact titles', () => {
    const tree = parsePlanTextToSemanticTree([
      'المقدمة: تمهيد عام',
      'المبحث الأول: تعريف الصلاة وأهميتها',
      'المطلب الأول: تعريف الصلاة لغة واصطلاحاً',
      'المطلب الثاني: أهمية الصلاة',
      'المبحث الثاني: أحكام الصلاة',
      'المطلب الأول: شروط الصلاة',
      'المطلب الثاني: أركان الصلاة'
    ].join('\n'));

    assert.deepEqual(tree.map((node) => node.title), [
      'المبحث الأول: تعريف الصلاة وأهميتها',
      'المبحث الثاني: أحكام الصلاة'
    ]);
    assert.deepEqual(tree[0].children.map((node) => node.title), [
      'المطلب الأول: تعريف الصلاة لغة واصطلاحاً',
      'المطلب الثاني: أهمية الصلاة'
    ]);
  });

  test('recognizes Markdown-style headings written in the Step 2 editor', () => {
    const tree = parsePlanTextToSemanticTree([
      '## خطة البحث',
      '### المبحث الأول: مفهوم الصلاة ومكانتها',
      '- **المطلب الأول:** تعريف الصلاة لغة واصطلاحاً',
      '- **المطلب الثاني:** أهمية الصلاة'
    ].join('\n'));

    assert.equal(tree.length, 1);
    assert.equal(tree[0].title, 'المبحث الأول: مفهوم الصلاة ومكانتها');
    assert.deepEqual(tree[0].children.map((node) => node.title), [
      'المطلب الأول: تعريف الصلاة لغة واصطلاحاً',
      'المطلب الثاني: أهمية الصلاة'
    ]);
  });

  test('supports three Mabhaths and different numbers of Matlabs dynamically', () => {
    const tree = parsePlanTextToSemanticTree([
      'المبحث الأول: الأول',
      'المطلب الأول: أ',
      'المبحث الثاني: الثاني',
      'المطلب الأول: ب',
      'المطلب الثاني: ج',
      'المبحث الثالث: الثالث',
      'المطلب الأول: د',
      'المطلب الثاني: هـ',
      'المطلب الثالث: و'
    ].join('\n'));

    assert.equal(tree.length, 3);
    assert.deepEqual(tree.map((node) => node.children.length), [1, 2, 3]);
  });

  test('builds Mabhath → Matlab → Branch hierarchy in source order', () => {
    const tree = parsePlanTextToSemanticTree([
      'المبحث الأول: المفاهيم',
      'المطلب الأول: التعريف',
      'الفرع الأول: لغة',
      'الفرع الثاني: اصطلاحاً',
      'المطلب الثاني: الحكم'
    ].join('\n'));

    const matlab = tree[0].children[0];
    assert.equal(matlab.parentId, tree[0].id);
    assert.deepEqual(matlab.children.map((node) => node.title), [
      'الفرع الأول: لغة',
      'الفرع الثاني: اصطلاحاً'
    ]);
    assert.equal(matlab.children[0].parentId, matlab.id);
  });

  test('does not turn وفيه ثلاثة مطالب or orphan lines into fake nodes', () => {
    const tree = parsePlanTextToSemanticTree([
      'المبحث الأول: الصلاة',
      'وفيه ثلاثة مطالب',
      'الفرع الأول: orphan before a Matlab',
      'المطلب الأول: الوضوء'
    ].join('\n'));

    assert.equal(tree.length, 1);
    assert.equal(tree[0].children.length, 1);
    assert.equal(tree[0].children[0].title, 'المطلب الأول: الوضوء');
    assert.equal(tree[0].children[0].children.length, 0);
  });

  test('parser output wins over an empty AI result', () => {
    const parsed = parsePlanTextToSemanticTree('المبحث الأول: بنية محفوظة\nالمطلب الأول: عنوان محفوظ');
    const aiTree = [];
    const canonical = parsed.length > 0 ? parsed : normalizeToSemanticTree(aiTree, { preserveTitles: true });

    assert.equal(canonical[0].title, 'المبحث الأول: بنية محفوظة');
    assert.equal(canonical[0].children[0].title, 'المطلب الأول: عنوان محفوظ');
  });

  test('canonical structure survives leave/return and reload with stable IDs', () => {
    const original = parsePlanTextToSemanticTree([
      'المبحث الأول: بنية محفوظة',
      'المطلب الأول: عنوان محفوظ',
      'الفرع الأول: فرع محفوظ'
    ].join('\n'));
    const reloaded = normalizeToSemanticTree(JSON.parse(JSON.stringify(original)), { preserveTitles: true });
    const reopened = normalizeToSemanticTree(JSON.parse(JSON.stringify(reloaded)), { preserveTitles: true });

    assert.deepEqual(reopened, original);
    assert.equal(reopened[0].id, 'mabhath-1');
    assert.equal(reopened[0].children[0].id, 'matlab-mabhath-1-1');
    assert.equal(reopened[0].children[0].children[0].id, 'branch-matlab-mabhath-1-1-1');
  });
});
