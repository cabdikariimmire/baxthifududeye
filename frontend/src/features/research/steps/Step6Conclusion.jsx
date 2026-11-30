import React, { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, ArrowLeft, ArrowRight, Award, BookOpen } from 'lucide-react';
import A4Page from '../../../components/common/A4Page';
import A4ScaleWrapper from '../../../components/common/A4ScaleWrapper';
import { paginateConclusionContent } from '../../../utils/paginationHelper';

const Step6Conclusion = ({
  research,
  onSave,
  onNext,
  onPrev,
  onRegisterShamelaHandler,
  onOpenShamela
}) => {
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const researchId = research?._id || research?.id || 'draft';
  const getCachedConclusion = () => {
    try {
      const stored = localStorage.getItem(`rese_conclusion_${researchId}`);
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return null;
  };

  const cached = getCachedConclusion();

  const [title, setTitle] = useState(
    research?.conclusion?.title || cached?.title || 'الخاتمة'
  );
  const [introText, setIntroText] = useState(
    research?.conclusion?.opening ||
      research?.conclusion?.text ||
      cached?.opening ||
      cached?.text ||
      ''
  );
  const [points, setPoints] = useState(
    Array.isArray(research?.conclusion?.points)
      ? research.conclusion.points
      : (Array.isArray(cached?.points) ? cached.points : [])
  );

  const isDirtyRef = useRef(false);
  const autosaveTimerRef = useRef(null);
  const initialMountRef = useRef(true);
  const latestDataRef = useRef({ title, introText, points });
  latestDataRef.current = { title, introText, points };

  // Persist locally
  const syncLocalStorage = (t, it, pts) => {
    try {
      localStorage.setItem(
        `rese_conclusion_${researchId}`,
        JSON.stringify({ title: t, opening: it, text: it, points: pts })
      );
    } catch (e) {}
  };

  // Sync state if research prop updates from parent with non-empty conclusion
  useEffect(() => {
    if (research?.conclusion && !isDirtyRef.current) {
      if (research.conclusion.title) setTitle(research.conclusion.title);
      const incomingText = research.conclusion.opening || research.conclusion.text;
      if (incomingText && !introText) setIntroText(incomingText);
      if (Array.isArray(research.conclusion.points) && research.conclusion.points.length > 0 && points.length === 0) {
        setPoints(research.conclusion.points);
      }
    }
  }, [research?.conclusion]);

  // Debounced auto-save (400ms)
  useEffect(() => {
    if (initialMountRef.current) {
      initialMountRef.current = false;
      return undefined;
    }
    isDirtyRef.current = true;
    syncLocalStorage(title, introText, points);
    clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      const validPoints = points.filter((p) => p && p.trim() !== '');
      onSaveRef.current?.({
        conclusion: {
          title: title.trim() || 'الخاتمة',
          opening: introText.trim(),
          text: introText.trim(),
          points: validPoints
        }
      });
      isDirtyRef.current = false;
    }, 400);
    return () => clearTimeout(autosaveTimerRef.current);
  }, [title, introText, points]);

  // Flush on unmount so stepping back or using Stepper never drops conclusion data
  useEffect(() => {
    return () => {
      clearTimeout(autosaveTimerRef.current);
      if (isDirtyRef.current) {
        isDirtyRef.current = false;
        const cur = latestDataRef.current;
        const validPoints = cur.points.filter((p) => p && p.trim() !== '');
        onSaveRef.current?.({
          conclusion: {
            title: cur.title.trim() || 'الخاتمة',
            opening: cur.introText.trim(),
            text: cur.introText.trim(),
            points: validPoints
          }
        });
      }
    };
  }, []);

  // Handle direct insertion from Shamela AI Assistant into Conclusion / Recommendations
  const handleShamelaInsert = (payload) => {
    const text = (payload.content || '').trim();
    if (!text && !payload.keyPoints?.length) return;

    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const pointLines = lines.filter((l) => /^[-•*]|\d+[-.)]/.test(l));
    const narrativeLines = lines.filter((l) => !/^[-•*]|\d+[-.)]/.test(l));

    let updatedIntro = latestDataRef.current.introText;
    let updatedPoints = [...latestDataRef.current.points];

    if (narrativeLines.length > 0) {
      const narrativeBlock = narrativeLines.join('\n\n');
      updatedIntro = updatedIntro.trim() ? `${updatedIntro}\n\n${narrativeBlock}` : narrativeBlock;
      setIntroText(updatedIntro);
    } else if (text && pointLines.length === 0) {
      updatedIntro = updatedIntro.trim() ? `${updatedIntro}\n\n${text}` : text;
      setIntroText(updatedIntro);
    }

    const incomingPoints = [];
    if (pointLines.length > 0) {
      pointLines.forEach((p) => {
        const clean = p.replace(/^[-•*]\s*|\d+[-.)]\s*/, '').trim();
        if (clean) incomingPoints.push(clean);
      });
    }
    if (Array.isArray(payload.keyPoints) && payload.keyPoints.length > 0) {
      payload.keyPoints.forEach((kp) => {
        if (kp && typeof kp === 'string' && !incomingPoints.includes(kp.trim())) {
          incomingPoints.push(kp.trim());
        }
      });
    }

    if (incomingPoints.length > 0) {
      updatedPoints = [...updatedPoints.filter(Boolean), ...incomingPoints];
      setPoints(updatedPoints);
    }

    isDirtyRef.current = false;
    clearTimeout(autosaveTimerRef.current);
    syncLocalStorage(title, updatedIntro, updatedPoints);

    // Immediate auto-save
    onSaveRef.current?.({
      conclusion: {
        title: title.trim() || 'الخاتمة',
        opening: updatedIntro.trim(),
        text: updatedIntro.trim(),
        points: updatedPoints.filter(Boolean)
      }
    });
  };

  useEffect(() => {
    if (onRegisterShamelaHandler) {
      return onRegisterShamelaHandler({
        getContext: () => ({
          currentMabhath: 'الخاتمة والنتائج والتوصيات',
          currentMatlab: 'الخاتمة',
          currentContent: latestDataRef.current.introText || ''
        }),
        onInsertDirectly: handleShamelaInsert
      });
    }
  }, [onRegisterShamelaHandler, title]);

  const handlePointChange = (idx, val) => {
    isDirtyRef.current = true;
    const updated = [...points];
    updated[idx] = val;
    setPoints(updated);
  };

  const handleAddPoint = () => {
    isDirtyRef.current = true;
    setPoints([...points, '']);
  };

  const handleDeletePoint = (idx) => {
    isDirtyRef.current = true;
    setPoints(points.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    clearTimeout(autosaveTimerRef.current);
    isDirtyRef.current = false;
    const validPoints = points.filter((p) => p && p.trim() !== '');
    const conclusionData = {
      title: title.trim() || 'الخاتمة',
      opening: introText.trim(),
      text: introText.trim(),
      points: validPoints
    };
    syncLocalStorage(title, introText, validPoints);

    // Non-blocking save — 0ms instant progression
    onSaveRef.current?.({
      conclusion: conclusionData,
      currentStep: 6
    });

    if (onNext) onNext();
  };

  const conclusionStartPageNumber = (research?.topics?.length || 3) + 3;
  const paginatedConclusionPages = paginateConclusionContent({
    title: title.trim() || 'الخاتمة',
    opening: introText.trim(),
    points: points.filter((p) => p && p.trim() !== ''),
    startPageNumber: conclusionStartPageNumber
  });

  return (
    <div className="space-y-8 w-full">
      {/* ═══════ EDITOR / FORM CONTROLS (TOP) ═══════ */}
      <div className="max-w-4xl mx-auto w-full space-y-6">
        <form onSubmit={handleSubmit} className="studio-panel bg-white rounded-xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-cairo flex items-center gap-2">
              <Award className="w-5 h-5 text-teal-700 shrink-0" />
              <span>٥. خاتمة البحث وأهم النتائج</span>
            </h2>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
              {onOpenShamela && (
                <button
                  type="button"
                  onClick={onOpenShamela}
                  className="btn btn-secondary text-xs px-2.5 sm:px-4 border border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 flex items-center justify-center gap-1.5 font-cairo shadow-xs transition-all cursor-pointer min-w-0"
                  title="استعن بالمكتبة الشاملة لصياغة نتائج وتوصيات البحث"
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>من الشاملة 📚</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleAddPoint}
                className="btn btn-secondary text-xs px-2.5 sm:px-4 flex items-center justify-center gap-1 font-cairo min-w-0"
              >
                <Plus className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                <span>إضافة نتيجة</span>
              </button>
            </div>
          </div>

          {/* Unnumbered Introductory Paragraph */}
          <div>
            <label className="form-label font-bold text-slate-800 mb-1 block">
              فقرة افتتاح الخاتمة (تصدير تمهيدي)
            </label>
            <textarea
              rows={2}
              value={introText}
              onChange={(e) => setIntroText(e.target.value)}
              className="textarea-field font-amiri text-base leading-[1.5] bg-white text-slate-800"
              style={{ lineHeight: '1.5' }}
              placeholder="اكتب التصدير التمهيدي للخاتمة (مثال: في ختام هذا البحث الذي تناولنا فيه...)"
            />
          </div>

          {/* 3. Structurally Numbered Results List */}
          <div>
            <label className="form-label font-bold text-slate-800">
              نتائج وتوصيات البحث (قائمة مرقمة تلقائياً)
            </label>
            <div className="space-y-3 mt-2">
              {points.length === 0 ? (
                <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center">
                  <p className="text-xs text-slate-500 font-amiri">لا توجد نتائج مسجلة حتى الآن. انقر على &quot;إضافة نتيجة جديدة&quot; لإضافة أول نتيجة.</p>
                  <button
                    type="button"
                    onClick={handleAddPoint}
                    className="btn btn-secondary text-xs mt-2"
                  >
                    <Plus className="w-3.5 h-3.5 text-teal-700" />
                    <span>إضافة نتيجة أولى</span>
                  </button>
                </div>
              ) : (
                points.map((pt, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200"
                  >
                    <div className="w-7 h-7 rounded-lg bg-teal-700 text-white flex items-center justify-center font-bold text-sm font-cairo flex-shrink-0 mt-2">
                      .{idx + 1}
                    </div>

                    <div className="flex-1">
                      <textarea
                        rows={3}
                        value={pt}
                        onChange={(e) => handlePointChange(idx, e.target.value)}
                        className="textarea-field font-amiri text-base leading-[1.5] bg-white text-slate-800"
                        style={{ lineHeight: '1.5' }}
                        placeholder={`نتيجة البحث رقم ${idx + 1}...`}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeletePoint(idx)}
                      className="p-2 text-slate-400 hover:text-red-600 rounded-lg transition-colors mt-2"
                      title="حذف هذه النتيجة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="step-nav-row pt-4 border-t border-slate-200 grid grid-cols-2 sm:flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onPrev}
              className="btn btn-secondary text-xs sm:text-sm px-3 sm:px-5"
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span>السابق (المطالب)</span>
            </button>

            <button
              type="submit"
              className="btn btn-primary px-3 sm:px-8 py-2.5 sm:py-3 text-xs sm:text-base shadow-md shadow-teal-700/20 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>حفظ ومتابعة للمراجع</span>
              <ArrowLeft className="w-4 sm:w-5 h-4 sm:h-5 shrink-0" />
            </button>
          </div>
        </form>
      </div>

      {/* ═══════ A4 DOCUMENT PREVIEW (BOTTOM) ═══════ */}
      <div className="w-full space-y-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between px-2">
          <span className="font-bold text-sm text-slate-700 font-cairo">
            معاينة صفحة الخاتمة (A4)
          </span>
          <span className="badge badge-primary text-xs">
            {paginatedConclusionPages.length > 1 ? `${paginatedConclusionPages.length} صفحات A4` : `صفحة ${conclusionStartPageNumber}`}
          </span>
        </div>

        <A4ScaleWrapper pageCount={paginatedConclusionPages.length}>
          {paginatedConclusionPages.map((pageItem, pIdx) => (
            <div key={pIdx} className="w-full flex flex-col items-center">
              {paginatedConclusionPages.length > 1 && (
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

export default Step6Conclusion;
