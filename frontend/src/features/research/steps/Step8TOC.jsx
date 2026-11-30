import React, { useState, useEffect } from 'react';
import { ListOrdered, ArrowLeft, ArrowRight, RefreshCw, CheckCircle2, Navigation } from 'lucide-react';
import A4Page from '../../../components/common/A4Page';
import A4ScaleWrapper from '../../../components/common/A4ScaleWrapper';
import { paginateTOCContent } from '../../../utils/paginationHelper';
import api from '../../../services/api';

const Step8TOC = ({ research, onSave, onNext, onPrev, onNavigateToPage }) => {
  const [tocEntries, setTocEntries] = useState(research?.toc || []);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [totalPages, setTotalPages] = useState(() => research?.documentMetadata?.totalPages || 1);

  // Sync state if research props update with loaded TOC data
  useEffect(() => {
    if (Array.isArray(research?.toc) && research.toc.length > 0) {
      setTocEntries(research.toc);
    }
    if (research?.documentMetadata?.totalPages) {
      setTotalPages(research.documentMetadata.totalPages);
    }
  }, [research?.toc, research?.documentMetadata?.totalPages]);

  // Only auto-generate if TOC is completely absent
  useEffect(() => {
    if (!research?.toc || research.toc.length === 0) {
      handleGenerateTOC(false);
    }
  }, [research?._id]);

  const handleGenerateTOC = async (force = false) => {
    const researchId = research?._id || research?.id;
    if (!researchId || researchId === 'new' || researchId === 'draft') return;

    setGenerating(true);
    setError(null);
    try {
      const res = await api.post(`/researches/${researchId}/toc/generate${force ? '?force=true' : ''}`, { force });
      if (res.data?.success && res.data?.data) {
        if (res.data.data.toc) {
          setTocEntries(res.data.data.toc);
        }
        if (res.data.data.totalPages) {
          setTotalPages(res.data.data.totalPages);
        }
        if (res.data.data.research && onSave) {
          onSave(res.data.data.research);
        }
      }
    } catch (err) {
      console.warn('TOC generation notice:', err);
      if (err.response?.status === 429) {
        const retryAfter = err.response?.data?.retryAfter || err.response?.headers?.['retry-after'] || 60;
        setError(`تم تجاوز حد الطلبات المسموح. يرجى الانتظار ${retryAfter} ثانية قبل إعادة المحاولة.`);
      } else {
        setError(err.response?.data?.message || err.message || 'تعذر إعادة حساب الفهرس آلياً');
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleNext = () => {
    // Non-blocking save — 0ms instant transition
    if (onSave) {
      onSave({
        toc: tocEntries,
        currentStep: 8
      });
    }
    if (onNext) {
      onNext();
    }
  };


  const tocPageNumber = totalPages;

  const paginatedTOCPages = paginateTOCContent({
    entries: tocEntries,
    startPageNumber: tocPageNumber
  });

  return (
    <div className="space-y-8 w-full">
      {/* ═══════ EDITOR / FORM CONTROLS (TOP) ═══════ */}
      <div className="max-w-4xl mx-auto w-full space-y-6">
        <div className="studio-panel bg-white rounded-xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-row items-center justify-between gap-2 border-b border-slate-100 pb-3 flex-wrap">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="badge badge-success text-xs font-bold">
                  ترقيم دقيق محسوب آلياً
                </span>
                <span className="text-xs text-slate-400">إجمالي {totalPages} صفحات</span>
              </div>
              <h2 className="text-base sm:text-xl font-bold text-slate-900 font-cairo mt-1 flex items-center gap-1.5 sm:gap-2">
                <ListOrdered className="w-5 h-5 text-teal-700 shrink-0" />
                <span>٧. فهرس الموضوعات المحسوب</span>
              </h2>
            </div>

            <button
              type="button"
              onClick={() => handleGenerateTOC(true)}
              disabled={generating}
              className="btn btn-secondary text-xs px-3 py-2 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${generating ? 'animate-spin' : ''}`} />
              <span>إعادة حساب الترقيم</span>
            </button>
          </div>

          <p className="text-xs text-slate-500">
            تم بناء الفهرس بناءً على التموضع الفعلي للعناوين والمطالب في صفحات البحث النهائية دون أي تخمين لأرقام الصفحات. انقر على أي بند للانتقال السريع.
          </p>

          {error && (
            <div className="p-3 bg-amber-50 text-amber-800 text-xs rounded-lg border border-amber-200 font-amiri">
              {error}
            </div>
          )}


          <div className="toc-entries-grid grid grid-cols-2 gap-2 mt-4 max-h-96 overflow-y-auto pr-1">
            {tocEntries.map((entry, idx) => (
              <div
                key={idx}
                onClick={() => onNavigateToPage && onNavigateToPage(entry.pageNumber, entry.targetId)}
                className={`p-2.5 sm:p-3 rounded-lg border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 cursor-pointer transition-all flex items-center justify-between gap-1.5 min-w-0 ${
                  entry.level === 2 ? 'bg-slate-50 text-slate-700 text-xs' : 'bg-white font-semibold text-slate-900 text-xs sm:text-sm'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Navigation className="w-3.5 h-3.5 text-teal-700 flex-shrink-0" />
                  <span className="truncate">{entry.title}</span>
                </div>

                <div className="flex items-center shrink-0">
                  <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-100 text-slate-700 font-bold font-amiri text-xs sm:text-sm flex items-center justify-center">
                    {entry.pageNumberAr || entry.pageNumber}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="step-nav-row pt-4 border-t border-slate-200 grid grid-cols-2 sm:flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onPrev}
              className="btn btn-secondary text-xs sm:text-sm px-3 sm:px-5"
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span>السابق (المراجع)</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="btn btn-primary px-3 sm:px-8 py-2.5 sm:py-3 text-xs sm:text-base shadow-md shadow-teal-700/20 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>معاينة البحث كاملاً</span>
              <ArrowLeft className="w-4 sm:w-5 h-4 sm:h-5 shrink-0" />
            </button>
          </div>
        </div>
      </div>

      {/* ═══════ A4 DOCUMENT PREVIEW (BOTTOM) ═══════ */}
      <div className="w-full space-y-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between px-2">
          <span className="font-bold text-sm text-slate-700 font-cairo">
            معاينة صفحة فهرس الموضوعات (A4)
          </span>
          <span className="badge badge-primary text-xs">
            {paginatedTOCPages.length > 1 ? `${paginatedTOCPages.length} صفحات A4` : `صفحة ${tocPageNumber}`}
          </span>
        </div>

        <A4ScaleWrapper pageCount={paginatedTOCPages.length}>
          {paginatedTOCPages.map((pageItem, pIdx) => (
            <div key={pIdx} className="w-full flex flex-col items-center">
              {paginatedTOCPages.length > 1 && (
                <div className="text-xs font-bold text-slate-500 font-cairo mb-1.5 self-start px-2">
                  صفحة {pageItem.pageNumberAr || pageItem.pageNumber}
                </div>
              )}
              <A4Page
                page={pageItem}
                borderId={research?.borderId}
                fontFamily={research?.fontFamily}
                onTOCLinkClick={(pageNum, targetId) => onNavigateToPage && onNavigateToPage(pageNum, targetId)}
              />
            </div>
          ))}
        </A4ScaleWrapper>
      </div>
    </div>
  );
};

export default Step8TOC;
