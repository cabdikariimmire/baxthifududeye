const test = require('node:test');
const assert = require('node:assert/strict');

const DocumentBuilder = require('../src/services/document/documentBuilder');
const PaginationEngine = require('../src/services/document/paginationEngine');
const TOCBuilder = require('../src/services/toc/tocBuilder');
const PDFGenerator = require('../src/services/pdf/pdfGenerator');
const {
  ACADEMIC_LEVELS,
  detectAcademicLevel,
  getArabicMataleebCountPhrase
} = require('../src/services/document/academicHierarchy');

test('getArabicMataleebCountPhrase produces accurate Arabic wording without digits', () => {
  assert.equal(getArabicMataleebCountPhrase(1), 'وفيه مطلب واحد');
  assert.equal(getArabicMataleebCountPhrase(2), 'وفيه مطلبان');
  assert.equal(getArabicMataleebCountPhrase(3), 'وفيه ثلاثة مطالب');
  assert.equal(getArabicMataleebCountPhrase(4), 'وفيه أربعة مطالب');
  assert.equal(getArabicMataleebCountPhrase(5), 'وفيه خمسة مطالب');
});

test('Mabhath opening block (Mabhath + intro_phrase + first Matlab) stays together on Page 3', () => {
  const mockResearch = {
    title: 'بحث تجريبي في الفقه',
    type: 'بحوث ومقالات',
    studentName: 'الباحث التجريبي',
    university: 'جامعة الإمام محمد بن سعود الإسلامية',
    college: 'كلية الشريعة',
    department: 'قسم الفقه',
    academicYear: '١٤٤٦هـ',
    gregorianYear: '٢٠٢٥م',
    introduction: {
      text: 'الحمد لله رب العالمين والصلاة والسلام على نبينا محمد وعلى آله وصحبه أجمعين.\nأما بعد: فهذه مقدمة وخطة البحث المبارك.'
    },
    structure: {
      tree: [
        {
          id: 'mb-1',
          type: ACADEMIC_LEVELS.MABHATH,
          title: 'حكم الصلاة وشروطها',
          order: 1,
          children: [
            {
              id: 'mt-1-1',
              type: ACADEMIC_LEVELS.MATALAB,
              title: 'تعريف الصلاة وحكمها',
              order: 1,
              content: 'الصلاة في اللغة الدعاء، وفي الشرع عبادة ذات أقوال وأفعال مخصوصة مفتتحة بالتكبير ومختتمة بالتسليم.\nوحكم الصلاة واجبة بالكتاب والسنة والإجماع.',
              footnotes: [
                { id: 'fn-1', number: 1, text: 'انظر: لسان العرب لابن منظور.' }
              ]
            },
            {
              id: 'mt-1-2',
              type: ACADEMIC_LEVELS.MATALAB,
              title: 'شروط صحة الصلاة',
              order: 2,
              content: 'شروط الصلاة تسعة: الإسلام، والعقل، والتمييز، ورفع الحدث، وطهارة الخبث، وستر العورة، ودخول الوقت، واستقبال القبلة، والنية.',
              footnotes: [
                { id: 'fn-2', number: 2, text: 'انظر: كشاف القناع للبهوتي.' }
              ]
            },
            {
              id: 'mt-1-3',
              type: ACADEMIC_LEVELS.MATALAB,
              title: 'أركان الصلاة',
              order: 3,
              content: 'أركان الصلاة أربعة عشر ركناً لا تسقط عمداً ولا سهواً.',
              footnotes: [
                { id: 'fn-3', number: 3, text: 'انظر: الإنصاف للمرداوي.' }
              ]
            }
          ]
        }
      ]
    },
    conclusion: {
      title: 'الخاتمة',
      text: 'الحمد لله الذي بنعمته تتم الصالحات، وفي الختام نوجز أهم نتائج هذا البحث.',
      points: ['أهمية الصلاة ومكانتها في الإسلام.', 'ضرورة استيفاء شروط الصلاة وأركانها.']
    },
    references: [
      { book: 'لسان العرب', author: 'ابن منظور' },
      { book: 'كشاف القناع', author: 'البهوتي' },
      { book: 'الإنصاف', author: 'المرداوي' }
    ]
  };

  const doc = DocumentBuilder.buildDocument(mockResearch);
  assert.ok(doc.pages.length >= 4, `Total pages should be at least 4, got ${doc.pages.length}`);

  // Page 1: Cover
  assert.equal(doc.pages[0].pageType, 'cover');

  // Page 2: Introduction
  assert.equal(doc.pages[1].pageType, 'introduction');

  // Page 3: Topic / Mabhath 1
  const page3 = doc.pages[2];
  assert.equal(page3.pageType, 'topic');
  assert.ok(page3.blocks.length >= 3, 'Page 3 must contain at least Mabhath title, intro phrase, and first Matlab heading');

  // Verify opening block sequence on Page 3
  const b0 = page3.blocks[0];
  const b1 = page3.blocks[1];
  const b2 = page3.blocks[2];

  assert.equal(detectAcademicLevel(b0), ACADEMIC_LEVELS.MABHATH, 'Block 0 must be Mabhath');
  assert.match(b0.text, /المبحث الأول/);

  assert.ok(b1.type === 'intro_phrase' || /وفيه ثلاثة مطالب/.test(b1.text), 'Block 1 must be intro phrase "وفيه ثلاثة مطالب"');
  assert.match(b1.text, /وفيه ثلاثة مطالب/);

  assert.equal(detectAcademicLevel(b2), ACADEMIC_LEVELS.MATALAB, 'Block 2 must be the first Matlab heading');
  assert.match(b2.text, /المطلب الأول/);

  // Check TOC synchronization
  const tocMabhath = doc.toc.find(e => /المبحث الأول/.test(e.title));
  assert.ok(tocMabhath, 'TOC must contain Mabhath 1');
  assert.equal(tocMabhath.pageNumber, 3, 'Mabhath 1 in TOC must point to page 3');

  const tocMatlab1 = doc.toc.find(e => /المطلب الأول/.test(e.title));
  assert.ok(tocMatlab1, 'TOC must contain Matlab 1');
  assert.equal(tocMatlab1.pageNumber, 3, 'Matlab 1 in TOC must point to page 3');
});

test('Mabhath opening block moves to next page when space at bottom of page is insufficient', () => {
  const engine = new PaginationEngine();

  // Create blocks for Matlab 1 that occupy almost the full page (~500pt out of 560pt)
  const paragraphText = 'هذا نص فقهي طويل ومفصل لشرح المسائل الفقهية المتعلقة بالصلاة وأحكامها وشروطها وأركانها وما يتصل بها من أحكام الطهارة والوضوء والغسل، مع بيان الأدلة من الكتاب والسنة وأقوال أهل العلم المعتبرين في المذاهب الفقهية الأربعة.';
  
  const blocks = [
    { type: 'mabhath', text: 'المبحث الأول: أحكام الطهارة' },
    { type: 'intro_phrase', text: 'وفيه مطلبان' },
    { type: 'matlab', text: 'المطلب الأول: تعريف الطهارة' },
    { type: 'paragraph', text: paragraphText },
    { type: 'paragraph', text: paragraphText },
    { type: 'paragraph', text: paragraphText },
    { type: 'paragraph', text: paragraphText },
    { type: 'paragraph', text: paragraphText },
    { type: 'paragraph', text: paragraphText },
    { type: 'paragraph', text: paragraphText },
    // Now Mabhath 2 starts when there is only a tiny sliver of space left on the page
    { type: 'mabhath', text: 'المبحث الثاني: أحكام الصلاة' },
    { type: 'intro_phrase', text: 'وفيه مطلبان' },
    { type: 'matlab', text: 'المطلب الأول: شروط الصلاة' },
    { type: 'paragraph', text: 'شروط الصلاة متقدمة عليها ولا تصح إلا بها.' }
  ];

  const result = engine.paginateSection({
    sectionType: 'topic',
    blocks,
    footnotes: [],
    startPageNumber: 3
  });

  // Verify that Mabhath 2 was NOT left alone at the bottom of the first page
  const pageWithMabhath2 = result.pages.find(p => p.blocks.some(b => b.text && b.text.includes('المبحث الثاني')));
  assert.ok(pageWithMabhath2, 'Must have a page containing Mabhath 2');

  // Verify the entire opening block for Mabhath 2 is together on that page
  const mb2Index = pageWithMabhath2.blocks.findIndex(b => b.text && b.text.includes('المبحث الثاني'));
  assert.ok(mb2Index >= 0);

  const mb2Block = pageWithMabhath2.blocks[mb2Index];
  const introBlock = pageWithMabhath2.blocks[mb2Index + 1];
  const firstMatlabBlock = pageWithMabhath2.blocks[mb2Index + 2];

  assert.ok(introBlock && (introBlock.type === 'intro_phrase' || /وفيه مطلبان/.test(introBlock.text)),
    'Intro phrase must immediately follow Mabhath 2 on the same page');
  assert.ok(firstMatlabBlock && detectAcademicLevel(firstMatlabBlock) === ACADEMIC_LEVELS.MATALAB,
    'First Matlab must immediately follow intro phrase on the same page');

  // Verify Mabhath 2 was NOT placed alone at the end of the previous page
  const previousPage = result.pages.find(p => p.pageNumber === pageWithMabhath2.pageNumber - 1);
  if (previousPage) {
    const hasMb2OnPrev = previousPage.blocks.some(b => b.text && b.text.includes('المبحث الثاني'));
    assert.equal(hasMb2OnPrev, false, 'Previous page must NOT contain Mabhath 2 orphaned at bottom');
  }
});

test('Multiple Mabahith with 1, 2, 3, and 4 Matalib all paginate cleanly and synchronize with TOC and PDF', () => {
  const multiMabahithResearch = {
    title: 'بحث جامع في العبادات',
    type: 'بحوث ومقالات',
    studentName: 'طالب العلم',
    university: 'جامعة الإمام',
    academicYear: '١٤٤٦هـ',
    gregorianYear: '٢٠٢٥م',
    introduction: {
      text: 'الحمد لله رب العالمين، خطة البحث تشتمل على أربعة مباحث.'
    },
    structure: {
      tree: [
        {
          id: 'mb-1',
          type: ACADEMIC_LEVELS.MABHATH,
          title: 'الطهارة',
          order: 1,
          children: [
            { id: 'mt-1-1', type: ACADEMIC_LEVELS.MATALAB, title: 'المياه وأقسامها', order: 1, content: 'الماء طهور وطاهر ونجس.' }
          ]
        },
        {
          id: 'mb-2',
          type: ACADEMIC_LEVELS.MABHATH,
          title: 'الصلاة',
          order: 2,
          children: [
            { id: 'mt-2-1', type: ACADEMIC_LEVELS.MATALAB, title: 'أوقات الصلاة', order: 1, content: 'أوقات الصلوات الخمس معلومة.' },
            { id: 'mt-2-2', type: ACADEMIC_LEVELS.MATALAB, title: 'شروط الصلاة', order: 2, content: 'شروط الصلاة متقدمة عليها.' }
          ]
        },
        {
          id: 'mb-3',
          type: ACADEMIC_LEVELS.MABHATH,
          title: 'الزكاة',
          order: 3,
          children: [
            { id: 'mt-3-1', type: ACADEMIC_LEVELS.MATALAB, title: 'حكم الزكاة', order: 1, content: 'الزكاة ركن من أركان الإسلام.' },
            { id: 'mt-3-2', type: ACADEMIC_LEVELS.MATALAB, title: 'شروط وجوبها', order: 2, content: 'من شروطها ملك النصاب وحولان الحول.' },
            { id: 'mt-3-3', type: ACADEMIC_LEVELS.MATALAB, title: 'أهل الزكاة', order: 3, content: 'مصارف الزكاة ثمانية.' }
          ]
        },
        {
          id: 'mb-4',
          type: ACADEMIC_LEVELS.MABHATH,
          title: 'الصيام',
          order: 4,
          children: [
            { id: 'mt-4-1', type: ACADEMIC_LEVELS.MATALAB, title: 'تعريف الصيام', order: 1, content: 'الإمساك عن المفطرات بنية.' },
            { id: 'mt-4-2', type: ACADEMIC_LEVELS.MATALAB, title: 'شروط وجوب الصيام', order: 2, content: 'الإسلام والبلوغ والعقل والقدرة.' },
            { id: 'mt-4-3', type: ACADEMIC_LEVELS.MATALAB, title: 'مفسدات الصيام', order: 3, content: 'الأكل والشرب عمداً وغيرهما.' },
            { id: 'mt-4-4', type: ACADEMIC_LEVELS.MATALAB, title: 'سنن الصيام وآدابه', order: 4, content: 'تعجيل الفطر وتأخير السحور.' }
          ]
        }
      ]
    },
    conclusion: {
      title: 'الخاتمة',
      text: 'الحمد لله، تم البحث بحمد الله وفضله.'
    }
  };

  const doc = DocumentBuilder.buildDocument(multiMabahithResearch);

  // Check that every Mabhath has its opening block intact
  const mabahithNumbers = ['الأول', 'الثاني', 'الثالث', 'الرابع'];
  const expectedIntroPhrases = ['مطلب واحد', 'مطلبان', 'ثلاثة مطالب', 'أربعة مطالب'];

  mabahithNumbers.forEach((ord, idx) => {
    const pageWithMb = doc.pages.find(p => p.blocks && p.blocks.some(b => b.text && b.text.includes(`المبحث ${ord}`)));
    assert.ok(pageWithMb, `Must find page for المبحث ${ord}`);

    const mbIndex = pageWithMb.blocks.findIndex(b => b.text && b.text.includes(`المبحث ${ord}`));
    const introBlock = pageWithMb.blocks[mbIndex + 1];
    const firstMatlabBlock = pageWithMb.blocks[mbIndex + 2];

    assert.ok(introBlock, `Intro block must exist for المبحث ${ord}`);
    assert.match(introBlock.text, new RegExp(expectedIntroPhrases[idx]), `Intro phrase for المبحث ${ord} must match ${expectedIntroPhrases[idx]}`);
    assert.ok(firstMatlabBlock && detectAcademicLevel(firstMatlabBlock) === ACADEMIC_LEVELS.MATALAB,
      `First Matlab must be present with المبحث ${ord} on the same page`);
  });

  // Verify TOC has accurate page numbers matching page locations
  doc.toc.forEach(entry => {
    const matchingPage = doc.pages.find(p => p.pageNumber === entry.pageNumber);
    assert.ok(matchingPage, `TOC entry ${entry.title} has pageNumber ${entry.pageNumber} which must exist`);
  });

  // Verify PDF generator HTML contains all Mabhaths and Mataleeb
  const html = PDFGenerator.buildDocumentHTML(doc);
  assert.ok(html.includes('المبحث الأول'), 'PDF HTML must include المبحث الأول');
  assert.ok(html.includes('المبحث الثاني'), 'PDF HTML must include المبحث الثاني');
  assert.ok(html.includes('المبحث الثالث'), 'PDF HTML must include المبحث الثالث');
  assert.ok(html.includes('المبحث الرابع'), 'PDF HTML must include المبحث الرابع');
});
