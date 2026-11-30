import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, ArrowLeft, ArrowRight, BookOpen, RefreshCw, Wand2 } from 'lucide-react';
import A4Page from '../../../components/common/A4Page';
import A4ScaleWrapper from '../../../components/common/A4ScaleWrapper';
import EditorToolbar from '../../../components/common/EditorToolbar';
import useEditorHistory from '../../../hooks/useEditorHistory';
import { paginateIntroductionContent } from '../../../utils/paginationHelper';
import { parsePlanTextToSemanticTree } from '../../../utils/academicHierarchy';
import api from '../../../services/api';

const Step2Introduction = ({
  research,
  onSave,
  onNext,
  onPrev,
  onRegisterShamelaHandler,
  onOpenShamela
}) => {
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const researchTitle = research?.cover?.title || research?.title || '';

  // Seamlessly initialize continuous text from existing user data or local cache
  const getInitialContent = () => {
    const rawText = research?.introduction?.text || '';
    const rawOpening = research?.introduction?.opening || '';
    if (rawText || rawOpening) return rawText || rawOpening;
    try {
      const researchId = research?._id || research?.id || 'draft';
      const cached = localStorage.getItem(`rese_intro_${researchId}`);
      if (cached) return cached;
    } catch (e) {}
    return '';
  };

  const textareaRef = useRef(null);
  const [content, setContent] = useState(getInitialContent);
  const latestContentRef = useRef(content);
  latestContentRef.current = content;

  const handleEditorValueChange = (val) => {
    setContent(val);
    latestContentRef.current = val;
    try {
      const researchId = research?._id || research?.id || 'draft';
      localStorage.setItem(`rese_intro_${researchId}`, val);
    } catch (e) {}
  };

  const {
    canUndo,
    canRedo,
    undo,
    redo,
    handleBold,
    handleContentChange,
    handleKeyDown,
    resetHistory
  } = useEditorHistory({
    initialValue: content,
    onValueChange: handleEditorValueChange,
    textareaRef,
    sectionKey: 'step2_introduction'
  });
  const autosaveTimerRef = useRef(null);
  const initialContentRef = useRef(true);
  const isDirtyRef = useRef(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  const charCount = content.length;

  // Sync content whenever research prop updates from parent
  useEffect(() => {
    if (research?.introduction?.text && !content && !isDirtyRef.current) {
      setContent(research.introduction.text);
      latestContentRef.current = research.introduction.text;
      resetHistory(research.introduction.text, 'step2_introduction');
    }
  }, [research?.introduction?.text]);

  // Auto-save debounced
  useEffect(() => {
    if (initialContentRef.current) {
      initialContentRef.current = false;
      return undefined;
    }
    isDirtyRef.current = true;
    clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      onSaveRef.current?.({
        introduction: { opening: '', text: content }
      });
      isDirtyRef.current = false;
    }, 400);
    return () => clearTimeout(autosaveTimerRef.current);
  }, [content]);

  // Flush on unmount so stepping back or to preview never drops intro text
  useEffect(() => {
    return () => {
      clearTimeout(autosaveTimerRef.current);
      if (isDirtyRef.current || latestContentRef.current) {
        isDirtyRef.current = false;
        onSaveRef.current?.({
          introduction: { opening: '', text: latestContentRef.current }
        });
      }
    };
  }, []);

  // Handle direct insertion from Shamela AI Assistant into Introduction
  const handleShamelaInsert = (payload) => {
    const textToInsert = (payload.content || '').trim();
    if (!textToInsert) return;

    let footnoteExtra = '';
    if (payload.footnote || payload.source) {
      const cite =
        (payload.footnote || '').trim() ||
        (payload.source ? `${payload.source.bookName || ''}${payload.source.author ? ` - ${payload.source.author}` : ''}` : '');
      if (cite) footnoteExtra = `\n[توثيق: ${cite}]`;
    }

    const fullInsert = `${textToInsert}${footnoteExtra}`;
    const current = latestContentRef.current || '';
    const updatedContent = current.trim() ? `${current}\n\n${fullInsert}` : fullInsert;

    handleEditorValueChange(updatedContent);
    resetHistory(updatedContent, 'step2_introduction');

    // Trigger immediate auto-save
    clearTimeout(autosaveTimerRef.current);
    isDirtyRef.current = false;
    onSaveRef.current?.({
      introduction: { opening: '', text: updatedContent }
    });
  };

  // Register Shamela step handler for live context & direct insertion
  useEffect(() => {
    if (onRegisterShamelaHandler) {
      return onRegisterShamelaHandler({
        getContext: () => ({
          currentMabhath: 'المقدمة وخطة البحث',
          currentMatlab: 'المقدمة',
          currentContent: latestContentRef.current || ''
        }),
        onInsertDirectly: handleShamelaInsert
      });
    }
  }, [onRegisterShamelaHandler]);

  const saveIntroductionNow = async () => {
    clearTimeout(autosaveTimerRef.current);
    isDirtyRef.current = false;
    await onSaveRef.current?.({
      introduction: { opening: '', text: content }
    });
  };

  const handleGenerateAIIntro = async () => {
    const researchId = research?._id || research?.id;
    if (!researchId) return;
    setGenerating(true);
    setError(null);

    try {
      const res = await api.post(
        `/researches/${researchId}/introduction/generate`,
        {
          title: researchTitle,
          structure: research.structure,
          mataleeb: research.structure?.detectedMataleeb,
          topics: research.topics
        },
        { timeout: 120000 }
      );

      if (res.data?.success && res.data.data?.introduction?.fullText) {
        const fullText = res.data.data.introduction.fullText;
        setContent(fullText);
        resetHistory(fullText, 'step2_introduction');
      }
    } catch (err) {
      console.error('AI Generation error:', err);
      const status = err.response?.status;
      const retryAfter = err.response?.data?.retryAfter;
      const errCode = err.response?.data?.error;
      if (status === 429) {
        if (errCode === 'OPERATION_IN_PROGRESS') {
          setError('عملية الذكاء الاصطناعي قيد التنفيذ بالفعل. يرجى الانتظار حتى تكتمل.');
        } else {
          const waitMsg = retryAfter ? ` المحاولة بعد ${retryAfter} ثانية.` : ' المحاولة بعد قليل.';
          setError(`تم تجاوز حد طلبات الذكاء الاصطناعي. يرجى${waitMsg}`);
        }
      } else {
        setError(err.response?.data?.message || 'حدث خطأ أثناء الصياغة الآلية للمقدمة، يمكنك تعديل النص يدوياً');
      }
    } finally {
      setGenerating(false);
    }
  };


  const handleAnalyzeAndNext = (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (!content.trim() || content.length < 10) {
      setError('يرجى كتابة نص المقدمة وخطة البحث قبل المتابعة');
      return;
    }

    setError(null);

    const targetId = research?._id || research?.id;
    // 1. Instantly parse semantic structure directly from text using client-side engine (takes < 1ms)
    const localTree = parsePlanTextToSemanticTree(content);

    const defaultTree = [
      { id: 'matlab-1', type: 'matlab', title: 'المطلب الأول: تمهيد وتعريف', parentId: null, order: 1, children: [] },
      { id: 'matlab-2', type: 'matlab', title: 'المطلب الثاني: الأحكام والمسائل الرئيسية', parentId: null, order: 2, children: [] },
      { id: 'matlab-3', type: 'matlab', title: 'المطلب الثالث: المقاصد والآثار', parentId: null, order: 3, children: [] }
    ];

    const activeTree = (localTree && localTree.length > 0) ? localTree : defaultTree;

    // 2. Prepare payload to save introduction text and extracted structure
    const savePayload = {
      introduction: {
        opening: '',
        text: content.trim()
      },
      structure: {
        tree: activeTree,
        detectedMataleeb: activeTree,
        confirmed: false
      },
      currentStep: 3
    };

    // 3. Immediately update in-memory state and trigger non-blocking server persistence
    if (onSave) {
      onSave(savePayload);
    }

    // 4. Instantly switch to Step 3 without ANY waiting (0ms)!
    if (onNext) onNext();

    // 5. In background, inform server to record/enrich structure if online
    if (targetId && targetId !== 'new' && targetId !== 'draft') {
      api.post(
        `/researches/${targetId}/introduction/analyze`,
        { text: content.trim() },
        { timeout: 8000 }
      ).then((res) => {
        if (res.data?.success && res.data.data?.research && onSave) {
          onSave(res.data.data.research);
        }
      }).catch((err) => {
        console.warn('[Introduction] Background analysis sync notice:', err?.message);
      });
    }
  };

  // Live A4 Paginated Pages representation
  const paginatedIntroPages = paginateIntroductionContent({
    title: 'المقدمة وخطة البحث',
    content,
    startPageNumber: 2
  });

  return (
    <div className="space-y-8 w-full">
      {/* ═══════ EDITOR / FORM CONTROLS (TOP) ═══════ */}
      <div className="max-w-4xl mx-auto w-full space-y-6">
        <div className="studio-panel bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/90 shadow-sm space-y-5">
          <div className="flex flex-row items-center justify-between gap-2 border-b border-slate-100 pb-3 flex-wrap">
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-bold text-slate-900 font-cairo flex items-center gap-1.5 sm:gap-2">
                <BookOpen className="w-5 h-5 text-teal-700 shrink-0" />
                <span>٢. المقدمة وخطة البحث</span>
              </h2>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 font-cairo shrink-0">
              <span>الكلمات: <b className="text-teal-800">{wordCount}</b></span>
              <span>|</span>
              <span>الحروف: <b className="text-teal-800">{charCount}</b></span>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-200">
              {error}
            </div>
          )}

          <form onSubmit={handleAnalyzeAndNext} className="space-y-4">
            {/* ONE SINGLE CONTENT CONTAINER */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-3">
                  <EditorToolbar
                    canUndo={canUndo}
                    canRedo={canRedo}
                    onUndo={undo}
                    onRedo={redo}
                    onBold={handleBold}
                  />
                  <span className="text-xs text-slate-500 font-cairo hidden sm:inline">
                    16pt Amiri • تباعد أسطر 1.5
                  </span>
                </div>

                {onOpenShamela && (
                  <button
                    type="button"
                    onClick={onOpenShamela}
                    className="btn btn-secondary text-xs py-1.5 px-3 rounded-xl border border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 flex items-center gap-1.5 font-cairo shadow-xs transition-all cursor-pointer"
                    title="استعن بالمكتبة الشاملة لصياغة المقدمة وتأصيل الخطة"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
                    <span>جلب وتعبئة من الشاملة 📚</span>
                  </button>
                )}
              </div>

              <textarea
                id="intro-content-editor"
                ref={textareaRef}
                rows={16}
                value={content}
                onChange={(e) => handleContentChange(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full p-3 sm:p-4 rounded-xl border border-slate-300 focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20 bg-slate-50/40 focus:bg-white font-amiri text-[16pt] leading-[1.5] text-slate-900 resize-y outline-none transition-all"
                style={{ lineHeight: '1.5' }}
                placeholder="اكتب نص المقدمة وخطة البحث المتصل هنا..."
                dir="rtl"
                required
              />
            </div>

            {analyzing && (
              <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl flex items-center gap-3 text-teal-900 animate-pulse">
                <Sparkles className="w-6 h-6 text-teal-700 animate-spin shrink-0" />
                <div>
                  <div className="font-bold text-sm font-cairo">
                    جاري تحليل المقدمة واكتشاف المطالب بواسطة الذكاء الاصطناعي...
                  </div>
                  <div className="text-xs sm:text-sm text-teal-700 font-cairo">
                    يتم استخراج المطالب الرئيسية والفروع وبناء الهيكلية الأكاديمية
                  </div>
                </div>
              </div>
            )}

            <div className="step-nav-row pt-4 border-t border-slate-200 grid grid-cols-2 sm:flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={async () => {
                  await saveIntroductionNow();
                  onPrev?.();
                }}
                className="btn btn-secondary text-xs sm:text-sm font-semibold px-3 sm:px-5"
              >
                <ArrowRight className="w-4 h-4 shrink-0" />
                <span>السابق (الغلاف)</span>
              </button>

              <button
                type="submit"
                disabled={analyzing}
                className="btn btn-primary px-3 sm:px-8 py-2.5 sm:py-3 text-xs sm:text-base font-bold shadow-md shadow-teal-700/20 flex items-center justify-center gap-1.5 sm:gap-2"
              >
                <Sparkles className="w-4 sm:w-5 h-4 sm:h-5 text-amber-300 shrink-0" />
                <span>{analyzing ? 'جاري التحليل...' : 'تحليل المقدمة والهيكلية'}</span>
                <ArrowLeft className="w-4 sm:w-5 h-4 sm:h-5 shrink-0" />
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* ═══════ A4 DOCUMENT PREVIEW (BOTTOM) ═══════ */}
      <div className="w-full space-y-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between px-2">
          <span className="font-bold text-sm text-slate-700 font-cairo">
            المعاينة الحية للمقدمة (A4 - 16pt Amiri)
          </span>
          <span className="badge badge-success text-xs font-bold">
            {paginatedIntroPages.length > 1 ? `${paginatedIntroPages.length} صفحات A4` : 'صفحة ٢'}
          </span>
        </div>

        <A4ScaleWrapper pageCount={paginatedIntroPages.length}>
          {paginatedIntroPages.map((pageItem, pIdx) => (
            <div key={pIdx} className="w-full flex flex-col items-center">
              {paginatedIntroPages.length > 1 && (
                <div className="text-xs font-bold text-slate-500 font-cairo mb-1.5 self-start px-2">
                  صفحة {pageItem.pageNumberAr || pageItem.pageNumber}
                </div>
              )}
              <A4Page
                page={pageItem}
                borderId={research?.borderId}
                fontFamily={research?.fontFamily}
              />
            </div>
          ))}
        </A4ScaleWrapper>
      </div>
    </div>
  );
};

export default Step2Introduction;
