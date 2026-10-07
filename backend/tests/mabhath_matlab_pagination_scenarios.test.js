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

test('1. Mabhath with 2 Matalib: Matlab 1 attaches to Mabhath opening, Matlab 2 starts on fresh page without repeating Mabhath heading', () => {
  const research = {
    title: 'بحث في أصول الفقه',
    type: 'بحوث ومقالات',
    studentName: 'باحث ١',
    university: 'جامعة الإمام',
    academicYear: '١٤٤٦هـ',
    gregorianYear: '٢٠٢٥م',
    introduction: { text: 'مقدمة البحث وخطة العمل.' },
    structure: {
      tree: [
        {
          id: 'mb-1',
          type: ACADEMIC_LEVELS.MABHATH,
          title: 'الأدلة المتفق عليها',
          order: 1,
          children: [
            {
              id: 'mt-1-1',
              type: ACADEMIC_LEVELS.MATALAB,
              title: 'القرآن الكريم',
              order: 1,
              content: 'القرآن الكريم هو كلام الله تعالى المنزل على نبيه محمد صلى الله عليه وسلم المعجز بلفظه المتعبد بتلاوته المنقول إلينا بالتواتر.'
            },
            {
              id: 'mt-1-2',
              type: ACADEMIC_LEVELS.MATALAB,
              title: 'السنة النبوية',
              order: 2,
              content: 'السنة النبوية هي ما أثر عن النبي صلى الله عليه وسلم من قول أو فعل أو تقرير أو صفة خَلقية أو خُلقية.'
            }
          ]
        }
      ]
    },
    conclusion: { title: 'الخاتمة', text: 'تم بحمد الله.' }
  };

  const doc = DocumentBuilder.buildDocument(research);
  // Topic pages start on Page 3 (Page 1 = Cover, Page 2 = Intro)
  const page3 = doc.pages.find(p => p.pageNumber === 3);
  assert.ok(page3, 'Page 3 must exist');

  // Verify Page 3 has Mabhath, intro phrase, and first Matlab
  const p3Mabhath = page3.blocks.find(b => detectAcademicLevel(b) === ACADEMIC_LEVELS.MABHATH);
  assert.ok(p3Mabhath, 'Page 3 must contain Mabhath heading');
  assert.match(p3Mabhath.text, /المبحث الأول/);

  const p3Intro = page3.blocks.find(b => b.type === 'intro_phrase' || /وفيه مطلبان/.test(b.text));
  assert.ok(p3Intro, 'Page 3 must contain intro phrase "وفيه مطلبان"');

  const p3Matlab1 = page3.blocks.find(b => detectAcademicLevel(b) === ACADEMIC_LEVELS.MATALAB);
  assert.ok(p3Matlab1, 'Page 3 must contain Matlab 1');
  assert.match(p3Matlab1.text, /المطلب الأول/);

  // Verify Matlab 2 is NOT on Page 3
  const p3Matlab2 = page3.blocks.find(b => b.text && b.text.includes('المطلب الثاني'));
  assert.equal(p3Matlab2, undefined, 'Matlab 2 must NOT share Page 3 with Matlab 1');

  // Verify Matlab 2 starts on Page 4
  const page4 = doc.pages.find(p => p.pageNumber === 4);
  assert.ok(page4, 'Page 4 must exist');
  const p4Matlab2 = page4.blocks.find(b => detectAcademicLevel(b) === ACADEMIC_LEVELS.MATALAB);
  assert.ok(p4Matlab2, 'Page 4 must contain Matlab 2');
  assert.match(p4Matlab2.text, /المطلب الثاني/);

  // Verify Mabhath heading and intro phrase are NOT repeated on Page 4
  const p4Mabhath = page4.blocks.find(b => detectAcademicLevel(b) === ACADEMIC_LEVELS.MABHATH);
  assert.equal(p4Mabhath, undefined, 'Mabhath heading must NOT be repeated on Page 4');

  const p4Intro = page4.blocks.find(b => b.type === 'intro_phrase' || /وفيه مطلبان/.test(b.text));
  assert.equal(p4Intro, undefined, 'Intro phrase must NOT be repeated on Page 4');
});

test('2. Mabhath with 3 Matalib: Every Matlab starts on its own page, Mabhath heading appears only once', () => {
  const research = {
    title: 'بحث في أركان الإيمان',
    type: 'بحوث ومقالات',
    studentName: 'باحث ٢',
    university: 'جامعة الإمام',
    academicYear: '١٤٤٦هـ',
    gregorianYear: '٢٠٢٥م',
    introduction: { text: 'مقدمة البحث.' },
    structure: {
      tree: [
        {
          id: 'mb-1',
          type: ACADEMIC_LEVELS.MABHATH,
          title: 'الإيمان بالله وملائكته وكتبه',
          order: 1,
          children: [
            { id: 'mt-1-1', type: ACADEMIC_LEVELS.MATALAB, title: 'الإيمان بالله تعالى', order: 1, content: 'محتوى المطلب الأول.' },
            { id: 'mt-1-2', type: ACADEMIC_LEVELS.MATALAB, title: 'الإيمان بالملائكة', order: 2, content: 'محتوى المطلب الثاني.' },
            { id: 'mt-1-3', type: ACADEMIC_LEVELS.MATALAB, title: 'الإيمان بالكتب السماوية', order: 3, content: 'محتوى المطلب الثالث.' }
          ]
        }
      ]
    },
    conclusion: { title: 'الخاتمة', text: 'تم بحمد الله.' }
  };

  const doc = DocumentBuilder.buildDocument(research);
  const page3 = doc.pages.find(p => p.pageNumber === 3);
  const page4 = doc.pages.find(p => p.pageNumber === 4);
  const page5 = doc.pages.find(p => p.pageNumber === 5);

  assert.ok(page3, 'Page 3 must exist');
  assert.ok(page4, 'Page 4 must exist');
  assert.ok(page5, 'Page 5 must exist');

  // Page 3 has Mabhath 1 and Matlab 1
  assert.ok(page3.blocks.some(b => b.text && b.text.includes('المبحث الأول')));
  assert.ok(page3.blocks.some(b => b.text && b.text.includes('وفيه ثلاثة مطالب')));
  assert.ok(page3.blocks.some(b => b.text && b.text.includes('المطلب الأول')));
  assert.equal(page3.blocks.some(b => b.text && b.text.includes('المطلب الثاني')), false);

  // Page 4 has Matlab 2 only (no Mabhath repeated)
  assert.ok(page4.blocks.some(b => b.text && b.text.includes('المطلب الثاني')));
  assert.equal(page4.blocks.some(b => b.text && b.text.includes('المبحث الأول')), false);
  assert.equal(page4.blocks.some(b => b.text && b.text.includes('المطلب الثالث')), false);

  // Page 5 has Matlab 3 only (no Mabhath repeated)
  assert.ok(page5.blocks.some(b => b.text && b.text.includes('المطلب الثالث')));
  assert.equal(page5.blocks.some(b => b.text && b.text.includes('المبحث الأول')), false);
});

test('3. Mabhath with 4+ Matalib: Each Matlab has its own distinct page', () => {
  const research = {
    title: 'بحث فقهي موسع',
    type: 'بحوث ومقالات',
    studentName: 'باحث ٣',
    university: 'جامعة الإمام',
    academicYear: '١٤٤٦هـ',
    gregorianYear: '٢٠٢٥م',
    introduction: { text: 'مقدمة البحث.' },
    structure: {
      tree: [
        {
          id: 'mb-1',
          type: ACADEMIC_LEVELS.MABHATH,
          title: 'أحكام البيوع',
          order: 1,
          children: [
            { id: 'mt-1-1', type: ACADEMIC_LEVELS.MATALAB, title: 'تعريف البيع', order: 1, content: 'محتوى المطلب الأول.' },
            { id: 'mt-1-2', type: ACADEMIC_LEVELS.MATALAB, title: 'شروط البيع', order: 2, content: 'محتوى المطلب الثاني.' },
            { id: 'mt-1-3', type: ACADEMIC_LEVELS.MATALAB, title: 'أركان البيع', order: 3, content: 'محتوى المطلب الثالث.' },
            { id: 'mt-1-4', type: ACADEMIC_LEVELS.MATALAB, title: 'خيارات البيع', order: 4, content: 'محتوى المطلب الرابع.' }
          ]
        }
      ]
    },
    conclusion: { title: 'الخاتمة', text: 'تم بحمد الله.' }
  };

  const doc = DocumentBuilder.buildDocument(research);
  const p3 = doc.pages.find(p => p.pageNumber === 3);
  const p4 = doc.pages.find(p => p.pageNumber === 4);
  const p5 = doc.pages.find(p => p.pageNumber === 5);
  const p6 = doc.pages.find(p => p.pageNumber === 6);

  assert.ok(p3 && p4 && p5 && p6, 'Pages 3, 4, 5, 6 must all exist');

  assert.ok(p3.blocks.some(b => b.text && b.text.includes('المطلب الأول')));
  assert.ok(p4.blocks.some(b => b.text && b.text.includes('المطلب الثاني')));
  assert.ok(p5.blocks.some(b => b.text && b.text.includes('المطلب الثالث')));
  assert.ok(p6.blocks.some(b => b.text && b.text.includes('المطلب الرابع')));

  // Ensure no Mabhath title is repeated on pages 4, 5, 6
  [p4, p5, p6].forEach((p, idx) => {
    assert.equal(p.blocks.some(b => detectAcademicLevel(b) === ACADEMIC_LEVELS.MABHATH), false, `Page ${idx + 4} must NOT repeat Mabhath`);
  });
});

test('4. Matlab containing multiple branches: Branches continue naturally inside the parent Matlab page', () => {
  const research = {
    title: 'بحث في الفروع الفقهية',
    type: 'بحوث ومقالات',
    studentName: 'باحث ٤',
    university: 'جامعة الإمام',
    academicYear: '١٤٤٦هـ',
    gregorianYear: '٢٠٢٥م',
    introduction: { text: 'مقدمة البحث.' },
    structure: {
      tree: [
        {
          id: 'mb-1',
          type: ACADEMIC_LEVELS.MABHATH,
          title: 'أحكام النكاح',
          order: 1,
          children: [
            {
              id: 'mt-1-1',
              type: ACADEMIC_LEVELS.MATALAB,
              title: 'شروط النكاح وأركانه',
              order: 1,
              content: 'تمهيد في شروط النكاح.',
              branches: [
                { id: 'br-1-1-1', type: ACADEMIC_LEVELS.BRANCH, title: 'الفرع الأول: الرضا والقبول', order: 1, content: 'تفصيل في الرضا.' },
                { id: 'br-1-1-2', type: ACADEMIC_LEVELS.BRANCH, title: 'الفرع الثاني: الولي والشهود', order: 2, content: 'تفصيل في الشهود.' }
              ]
            },
            {
              id: 'mt-1-2',
              type: ACADEMIC_LEVELS.MATALAB,
              title: 'حقوق الزوجين',
              order: 2,
              content: 'محتوى المطلب الثاني.'
            }
          ]
        }
      ]
    },
    conclusion: { title: 'الخاتمة', text: 'تم بحمد الله.' }
  };

  const doc = DocumentBuilder.buildDocument(research);
  const p3 = doc.pages.find(p => p.pageNumber === 3);
  assert.ok(p3, 'Page 3 must exist');

  // Verify both branches are on Page 3 (or follow naturally inside Matlab 1)
  assert.ok(p3.blocks.some(b => b.text && b.text.includes('المطلب الأول')));
  assert.ok(p3.blocks.some(b => b.text && b.text.includes('الفرع الأول')));
  assert.ok(p3.blocks.some(b => b.text && b.text.includes('الفرع الثاني')));

  // Matlab 2 starts on a new page (Page 4)
  const p4 = doc.pages.find(p => p.pageNumber === 4);
  assert.ok(p4, 'Page 4 must exist');
  assert.ok(p4.blocks.some(b => b.text && b.text.includes('المطلب الثاني')));
});

test('5. Multi-page Matlab: Content spans multiple pages naturally, then next Matlab forces a new page', () => {
  const longParagraph = 'هذا نص مطول جداً يتحدث بتفصيل علمي وأكاديمي مسهب عن المسائل الفقهية والأدلة الواردة فيها، مع مناقشة آراء المذاهب الفقهية المعتمدة وتفنيد الاعتراضات وبيان الراجح منها بالأدلة القاطعة والبراهين الساطعة، لبيان الحكم الشرعي الدقيق في المسألة وتوضيح معالم الاستدلال الفقهي الرصين.'.repeat(6);

  const research = {
    title: 'بحث فقهي مطول',
    type: 'بحوث ومقالات',
    studentName: 'باحث ٥',
    university: 'جامعة الإمام',
    academicYear: '١٤٤٦هـ',
    gregorianYear: '٢٠٢٥م',
    introduction: { text: 'مقدمة البحث.' },
    structure: {
      tree: [
        {
          id: 'mb-1',
          type: ACADEMIC_LEVELS.MABHATH,
          title: 'كتاب الطهارة',
          order: 1,
          children: [
            {
              id: 'mt-1-1',
              type: ACADEMIC_LEVELS.MATALAB,
              title: 'أحكام المياه الموسعة',
              order: 1,
              content: `${longParagraph}\n\n${longParagraph}\n\n${longParagraph}`
            },
            {
              id: 'mt-1-2',
              type: ACADEMIC_LEVELS.MATALAB,
              title: 'أحكام الآنية',
              order: 2,
              content: 'الآنية طاهرة في الأصل ويجوز استعمالها إلا ما ورد النهي عنه.'
            }
          ]
        }
      ]
    },
    conclusion: { title: 'الخاتمة', text: 'تم بحمد الله.' }
  };

  const doc = DocumentBuilder.buildDocument(research);
  
  // Matlab 1 starts on Page 3
  const p3 = doc.pages.find(p => p.pageNumber === 3);
  assert.ok(p3, 'Page 3 must exist');
  assert.ok(p3.blocks.some(b => b.text && b.text.includes('المطلب الأول')));

  // Because content is very long, Matlab 1 spans across multiple pages (e.g. Page 3 and Page 4)
  const pageWithMatlab2 = doc.pages.find(p => p.blocks && p.blocks.some(b => b.text && b.text.includes('المطلب الثاني')));
  assert.ok(pageWithMatlab2, 'Must find page with Matlab 2');
  assert.ok(pageWithMatlab2.pageNumber > 3, `Matlab 2 pageNumber (${pageWithMatlab2.pageNumber}) must be after Page 3`);

  // Verify Matlab 2 starts at the top of its page and doesn't share its page with Matlab 1's trailing content
  const firstHeadingOnMatlab2Page = pageWithMatlab2.blocks.find(b => detectAcademicLevel(b) === ACADEMIC_LEVELS.MATALAB);
  assert.ok(firstHeadingOnMatlab2Page, 'Matlab 2 heading must be on its own page');
  assert.match(firstHeadingOnMatlab2Page.text, /المطلب الثاني/);

  // Check TOC accurately links Matlab 1 and Matlab 2
  const toc1 = doc.toc.find(e => e.title.includes('المطلب الأول'));
  const toc2 = doc.toc.find(e => e.title.includes('المطلب الثاني'));
  assert.ok(toc1 && toc2, 'Both Matalib must be in TOC');
  assert.equal(toc1.pageNumber, 3, 'Matlab 1 in TOC must be page 3');
  assert.equal(toc2.pageNumber, pageWithMatlab2.pageNumber, 'Matlab 2 in TOC must match its page');
});
