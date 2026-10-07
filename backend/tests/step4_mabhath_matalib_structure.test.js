const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  ACADEMIC_LEVELS,
  normalizeToSemanticTree,
  buildTopicViewModels,
  flattenSemanticTreeToTopics,
  detectAcademicLevel
} = require('../src/services/document/academicHierarchy');

describe('Step 4 — Hierarchical Research Content Structure for Mabhath & Matalib', () => {
  it('1. Correctly separates Mabhath-level section from child Matlab sections in academic sequence', () => {
    const research = {
      title: 'العقود المالية المعاصرة',
      structure: {
        tree: [
          {
            id: 'mb-1',
            type: ACADEMIC_LEVELS.MABHATH,
            title: 'الإطار الفقهي للعقود المالية',
            order: 1,
            children: [
              {
                id: 'mt-1',
                type: ACADEMIC_LEVELS.MATALAB,
                title: 'تعريف العقد وأركانه',
                order: 1,
                children: []
              },
              {
                id: 'mt-2',
                type: ACADEMIC_LEVELS.MATALAB,
                title: 'شروط صحة العقد',
                order: 2,
                children: []
              }
            ]
          }
        ]
      },
      topics: []
    };

    const topics = buildTopicViewModels(research);

    // Expect 3 sequential sections:
    // 1: Mabhath 1 (Introductory & Overview content area)
    // 2: Matlab 1
    // 3: Matlab 2
    assert.equal(topics.length, 3, 'Must produce 3 distinct topics in sequential academic order');

    // Section 1: Mabhath
    const mabhathTopic = topics[0];
    assert.equal(mabhathTopic.nodeType, ACADEMIC_LEVELS.MABHATH);
    assert.equal(mabhathTopic.structureNodeId, 'mb-1');
    assert.match(mabhathTopic.h1Title, /المبحث الأول/);
    assert.equal(mabhathTopic.introPhrase, 'وفيه مطلبان');
    assert.equal(mabhathTopic.isFirstInMabhath, true);

    // Section 2: Matlab 1
    const matlab1 = topics[1];
    assert.equal(matlab1.nodeType, ACADEMIC_LEVELS.MATALAB);
    assert.equal(matlab1.structureNodeId, 'mt-1');
    assert.match(matlab1.h1Title, /المطلب الأول/);
    assert.equal(matlab1.mabhathId, 'mb-1');
    assert.equal(matlab1.isFirstInMabhath, false);

    // Section 3: Matlab 2
    const matlab2 = topics[2];
    assert.equal(matlab2.nodeType, ACADEMIC_LEVELS.MATALAB);
    assert.equal(matlab2.structureNodeId, 'mt-2');
    assert.match(matlab2.h1Title, /المطلب الثاني/);
    assert.equal(matlab2.mabhathId, 'mb-1');
  });

  it('2. Preserves distinct user content and footnotes for Mabhath vs Matlab without mixing', () => {
    const research = {
      title: 'أحكام المعاملات',
      structure: {
        tree: [
          {
            id: 'mb-1',
            type: ACADEMIC_LEVELS.MABHATH,
            title: 'المدخل التمهيدي',
            order: 1,
            children: [
              { id: 'mt-1', type: ACADEMIC_LEVELS.MATALAB, title: 'المسألة الأولى', order: 1 }
            ]
          }
        ]
      },
      topics: [
        {
          structureNodeId: 'mb-1',
          topicId: 'mb-1',
          nodeType: ACADEMIC_LEVELS.MABHATH,
          rawContent: 'هذا هو التمهيد العام الخاص بالمبحث الأول.',
          footnotes: [
            { footnoteId: 'fn-mb-1', number: 1, marker: '(1)', text: 'مرجع تمهيد المبحث' }
          ]
        },
        {
          structureNodeId: 'mt-1',
          topicId: 'mt-1',
          nodeType: ACADEMIC_LEVELS.MATALAB,
          rawContent: 'هذا هو المتن التفصيلي الخاص بالمطلب الأول.',
          footnotes: [
            { footnoteId: 'fn-mt-1', number: 1, marker: '(1)', text: 'مرجع تفصيلي للمطلب' }
          ]
        }
      ]
    };

    const topics = buildTopicViewModels(research);
    assert.equal(topics.length, 2);

    // Mabhath content and footnotes must remain strictly on the Mabhath node
    assert.equal(topics[0].rawContent, 'هذا هو التمهيد العام الخاص بالمبحث الأول.');
    assert.equal(topics[0].footnotes.length, 1);
    assert.equal(topics[0].footnotes[0].text, 'مرجع تمهيد المبحث');

    // Matlab content and footnotes must remain strictly on the Matlab node
    assert.equal(topics[1].rawContent, 'هذا هو المتن التفصيلي الخاص بالمطلب الأول.');
    assert.equal(topics[1].footnotes.length, 1);
    assert.equal(topics[1].footnotes[0].text, 'مرجع تفصيلي للمطلب');

    // Verify Matlab blocks do NOT contain Mabhath heading
    const matlabHeadingBlocks = topics[1].blocks.filter(b => detectAcademicLevel(b) === ACADEMIC_LEVELS.MABHATH);
    assert.equal(matlabHeadingBlocks.length, 0, 'Matlab blocks must NOT have the Mabhath heading embedded directly inside');
  });

  it('3. Multiple Mabahith flow in sequential order: Mabhath 1 -> Mataleeb -> Mabhath 2 -> Mataleeb', () => {
    const research = {
      structure: {
        tree: [
          {
            id: 'mb-1',
            type: ACADEMIC_LEVELS.MABHATH,
            title: 'المبحث الأول',
            children: [
              { id: 'mt-1', type: ACADEMIC_LEVELS.MATALAB, title: 'المطلب الأول' }
            ]
          },
          {
            id: 'mb-2',
            type: ACADEMIC_LEVELS.MABHATH,
            title: 'المبحث الثاني',
            children: [
              { id: 'mt-2', type: ACADEMIC_LEVELS.MATALAB, title: 'المطلب الأول من الثاني' }
            ]
          }
        ]
      }
    };

    const topics = buildTopicViewModels(research);
    assert.equal(topics.length, 4);

    assert.equal(topics[0].nodeType, ACADEMIC_LEVELS.MABHATH);
    assert.equal(topics[0].structureNodeId, 'mb-1');

    assert.equal(topics[1].nodeType, ACADEMIC_LEVELS.MATALAB);
    assert.equal(topics[1].structureNodeId, 'mt-1');

    assert.equal(topics[2].nodeType, ACADEMIC_LEVELS.MABHATH);
    assert.equal(topics[2].structureNodeId, 'mb-2');

    assert.equal(topics[3].nodeType, ACADEMIC_LEVELS.MATALAB);
    assert.equal(topics[3].structureNodeId, 'mt-2');
  });

  it('4. "وفيه مطلبان" is NOT hardcoded: Custom researcher wording is preserved and never overwritten', () => {
    const research = {
      structure: {
        tree: [
          {
            id: 'mb-1',
            type: ACADEMIC_LEVELS.MABHATH,
            title: 'المبحث الأول: القواعد العامة',
            introPhrase: 'وفيه أربعة مطالب فقهية ومسائل محررة',
            children: [
              { id: 'mt-1', type: ACADEMIC_LEVELS.MATALAB, title: 'المطلب الأول' },
              { id: 'mt-2', type: ACADEMIC_LEVELS.MATALAB, title: 'المطلب الثاني' }
            ]
          }
        ]
      },
      topics: [
        {
          structureNodeId: 'mb-1',
          introPhrase: 'وفيه أربعة مطالب فقهية ومسائل محررة',
          nodeType: ACADEMIC_LEVELS.MABHATH,
          rawContent: 'مقدمة المبحث المحررة.'
        }
      ]
    };

    const topics = buildTopicViewModels(research);
    const mabhathTopic = topics[0];

    // Must preserve the user's custom wording, NOT force "وفيه مطلبان"
    assert.equal(mabhathTopic.introPhrase, 'وفيه أربعة مطالب فقهية ومسائل محررة');

    // And verify the intro phrase block contains the researcher's exact wording
    const subBlock = mabhathTopic.blocks.find(b => b.type === 'intro_phrase' || b.type === 'subheading');
    assert.ok(subBlock, 'Intro phrase block must exist');
    assert.equal(subBlock.text, 'وفيه أربعة مطالب فقهية ومسائل محررة');
  });

  it('5. Variable number of Matlabs (e.g. 5 Matlabs under Mabhath) supported dynamically without fixed limits', () => {
    const research = {
      structure: {
        tree: [
          {
            id: 'mb-1',
            type: ACADEMIC_LEVELS.MABHATH,
            title: 'الأحكام الجزائية',
            children: [
              { id: 'mt-1', type: ACADEMIC_LEVELS.MATALAB, title: 'القتل العمد' },
              { id: 'mt-2', type: ACADEMIC_LEVELS.MATALAB, title: 'شبه العمد' },
              { id: 'mt-3', type: ACADEMIC_LEVELS.MATALAB, title: 'الخطأ المحض' },
              { id: 'mt-4', type: ACADEMIC_LEVELS.MATALAB, title: 'ما ألحق بالخطأ' },
              { id: 'mt-5', type: ACADEMIC_LEVELS.MATALAB, title: 'القتل بالتسبب' }
            ]
          }
        ]
      }
    };

    const topics = buildTopicViewModels(research);
    // 1 Mabhath + 5 Matlabs = 6 topics
    assert.equal(topics.length, 6, 'Must generate exactly 6 topics (1 Mabhath + 5 Matlabs)');
    assert.equal(topics[0].nodeType, ACADEMIC_LEVELS.MABHATH);
    assert.equal(topics[0].mataleebCount, 5);
    assert.equal(topics[0].introPhrase, 'وفيه خمسة مطالب');

    assert.equal(topics[1].h1Title, 'المطلب الأول: القتل العمد');
    assert.equal(topics[2].h1Title, 'المطلب الثاني: شبه العمد');
    assert.equal(topics[3].h1Title, 'المطلب الثالث: الخطأ المحض');
    assert.equal(topics[4].h1Title, 'المطلب الرابع: ما ألحق بالخطأ');
    assert.equal(topics[5].h1Title, 'المطلب الخامس: القتل بالتسبب');
  });

  it('6. Variable number of branches with dedicated branch content and footnotes', () => {
    const research = {
      structure: {
        tree: [
          {
            id: 'mt-1',
            type: ACADEMIC_LEVELS.MATALAB,
            title: 'أركان البيع',
            children: [
              { id: 'br-1', type: ACADEMIC_LEVELS.BRANCH, title: 'العاقدان' },
              { id: 'br-2', type: ACADEMIC_LEVELS.BRANCH, title: 'المعقود عليه' },
              { id: 'br-3', type: ACADEMIC_LEVELS.BRANCH, title: 'الصيغة' }
            ]
          }
        ]
      },
      topics: [
        {
          structureNodeId: 'mt-1',
          nodeType: ACADEMIC_LEVELS.MATALAB,
          rawContent: 'تمهيد المطلب العام',
          branches: [
            {
              id: 'br-1',
              title: 'الفرع الأول: العاقدان',
              rawContent: 'محتوى الفرع الأول',
              footnotes: [{ footnoteId: 'fn-b1', number: 1, marker: '(1)', text: 'مرجع الفرع 1' }]
            },
            {
              id: 'br-2',
              title: 'الفرع الثاني: المعقود عليه',
              rawContent: 'محتوى الفرع الثاني',
              footnotes: [{ footnoteId: 'fn-b2', number: 1, marker: '(1)', text: 'مرجع الفرع 2' }]
            },
            {
              id: 'br-3',
              title: 'الفرع الثالث: الصيغة',
              rawContent: 'محتوى الفرع الثالث',
              footnotes: [{ footnoteId: 'fn-b3', number: 1, marker: '(1)', text: 'مرجع الفرع 3' }]
            }
          ]
        }
      ]
    };

    const topics = buildTopicViewModels(research);
    assert.equal(topics.length, 1);
    const matlabTopic = topics[0];

    assert.equal(matlabTopic.branches.length, 3, 'Must retain all 3 branches');
    assert.equal(matlabTopic.branches[0].rawContent, 'محتوى الفرع الأول');
    assert.equal(matlabTopic.branches[0].footnotes.length, 1);
    assert.equal(matlabTopic.branches[0].footnotes[0].text, 'مرجع الفرع 1');

    assert.equal(matlabTopic.branches[1].rawContent, 'محتوى الفرع الثاني');
    assert.equal(matlabTopic.branches[2].rawContent, 'محتوى الفرع الثالث');
  });
});
