import React, { useState, useEffect } from 'react';
import { Eye, ChevronRight, ChevronLeft, Download, Printer, ArrowLeft, ArrowRight, Layers, ZoomIn, ZoomOut } from 'lucide-react';
import A4Page from '../../../components/common/A4Page';
import A4ScaleWrapper from '../../../components/common/A4ScaleWrapper';
import FontSelector from '../../../components/common/FontSelector';
import api from '../../../services/api';

const Step9Preview = ({ research, onSave, onNext, onPrev, targetPageNumber }) => {
  const [documentModel, setDocumentModel] = useState(null);
  const [currentPageIndex, setCurrentPageIndex] = useState(targetPageNumber ? targetPageNumber - 1 : 0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const researchId = research?._id || research?.id;

  const fetchPreview = async () => {
    if (!researchId || researchId === 'new') return;

    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/researches/${researchId}/preview`);
      if (res.data?.success && res.data?.data?.document) {
        setDocumentModel(res.data.data.document);
      } else {
        throw new Error('فشل تحميل نموذج المعاينة');
      }
    } catch (err) {
      console.error('Fetch preview error:', err);
      setError(err.response?.data?.message || err.message || 'تعذر تحميل معاينة صفحات البحث');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPreview();
  }, [researchId]);

  useEffect(() => {
    if (targetPageNumber && targetPageNumber > 0) {
      setCurrentPageIndex(targetPageNumber - 1);
    }
  }, [targetPageNumber]);

  const handleFontChange = async (newFont) => {
    if (!researchId) return;
    try {
      await api.patch(`/researches/${researchId}`, { fontFamily: newFont });
      if (onSave) onSave({ fontFamily: newFont });
      await fetchPreview();
    } catch (err) {
      console.error('Error changing font in preview:', err);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="animate-spin w-10 h-10 border-4 border-teal-700 border-t-transparent rounded-full mx-auto mb-4"></div>
        <div className="font-bold text-slate-700 font-cairo">جاري تجهيز وتنسيق صفحات البحث الكاملة...</div>
      </div>
    );
  }

  if (error || !documentModel) {
    return (
      <div className="max-w-md mx-auto py-20 px-4 text-center">
        <div className="bg-white rounded-2xl p-8 border border-red-200 shadow-sm flex flex-col items-center gap-4">
          <h2 className="text-xl font-bold text-slate-900 font-cairo">تعذر تحميل المعاينة الكاملة</h2>
          <p className="text-xs text-slate-500 font-amiri leading-relaxed">{error || 'لم يتم العثور على صفحات المعاينة'}</p>
          <div className="flex items-center gap-3 w-full pt-2">
            <button
              onClick={fetchPreview}
              className="btn btn-primary flex-1 text-xs py-2.5 flex items-center justify-center gap-2"
            >
              إعادة المحاولة
            </button>
            {onPrev && (
              <button
                onClick={onPrev}
                className="btn btn-secondary flex-1 text-xs py-2.5 flex items-center justify-center gap-2"
              >
                العودة للفهرس
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }


  const pages = documentModel.pages || [];
  const activePage = pages[currentPageIndex] || pages[0];

  const handleTOCJump = (pageNumber, targetId) => {
    const targetIdx = pages.findIndex((p) => p.pageNumber === pageNumber);
    if (targetIdx !== -1) {
      setCurrentPageIndex(targetIdx);
    }
    if (targetId) {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }
    const pageEl = document.getElementById(`preview-page-${pageNumber}`) || document.getElementById(`page-${pageNumber}`);
    if (pageEl) {
      pageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-3">
      {/* Unified Compact Action & Font Settings Bar */}
      <div className="studio-panel bg-white dark:bg-slate-900 rounded-2xl p-3 sm:p-3.5 border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* Right side: Title & Pages Count */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-[#0F8F83] dark:text-teal-400 flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-cairo flex items-center gap-2">
              <span>٨. معاينة البحث كاملاً بدقة الطباعة A4</span>
              <span className="text-[11px] font-bold text-teal-800 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200/60 dark:border-teal-800 px-2 py-0.5 rounded-full">
                {pages.length} صفحات
              </span>
            </h2>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 hidden md:block">
              معاينة صفحات المستند وتدفق الفقرات قبل التصدير النهائي
            </p>
          </div>
        </div>

        {/* Center / Left: Font Selector & Export Action Button */}
        <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
          <div className="w-full sm:w-52 min-w-0">
            <FontSelector
              value={documentModel?.fontFamily || research?.fontFamily || 'default'}
              onChange={handleFontChange}
              showDescription={false}
              showLabel={false}
              compact={true}
            />
          </div>

          <button
            onClick={onNext}
            className="btn btn-primary text-xs sm:text-sm px-3 sm:px-4 py-2 rounded-xl shadow-sm flex items-center justify-center gap-1.5 cursor-pointer min-w-0"
          >
            <span>المتابعة للتصدير</span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>

      {/* Main Reader View with Sticky Sidebar Thumbnails and Full Vertically Stacked A4 Sheets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Thumbnails Sidebar (lg: 3 cols) - Sticky on desktop, 2-3 col grid on mobile */}
        <div
          className="lg:col-span-3 bg-white rounded-xl p-3 sm:p-4 border border-slate-200 shadow-sm max-h-[800px] overflow-y-auto space-y-2.5 sticky top-[140px]"
          style={{ top: 'calc(var(--navbar-height, 75px) + 64px)' }}
        >
          <div className="font-bold text-xs text-slate-500 font-cairo uppercase mb-1 flex items-center justify-between">
            <span>فهرس صفحات البحث</span>
            <span className="badge badge-primary text-xs">{pages.length} صفحات</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-2">
            {pages.map((p, idx) => {
              const pNum = p.pageNumber || idx + 1;
              return (
                <div
                  key={idx}
                  onClick={() => handleTOCJump(pNum)}
                  className={`p-2.5 sm:p-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between gap-1.5 min-w-0 ${
                    currentPageIndex === idx
                      ? 'border-teal-700 bg-teal-50 shadow-sm font-bold text-teal-900 text-xs'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs'
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate min-w-0">
                    <span className="w-5 h-5 rounded bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                      {p.pageNumberAr || pNum}
                    </span>
                    <span className="truncate">{p.title}</span>
                  </div>
                  <span className="hidden lg:inline text-xs text-slate-400 font-mono uppercase shrink-0">{p.pageType}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Multi-Page Continuous A4 Document Preview (lg: 9 cols) */}
        <div className="lg:col-span-9 w-full">
          <A4ScaleWrapper pageCount={pages.length} className="flex flex-col items-center space-y-8">
            {pages.map((pageItem, pIdx) => {
              const pageNum = pageItem.pageNumber || pIdx + 1;
              return (
                <div
                  key={pIdx}
                  id={`preview-page-${pageNum}`}
                  className="w-full flex flex-col items-center scroll-mt-6"
                >
                  <div className="w-[210mm] max-w-full flex items-center justify-between px-2 mb-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-700 font-cairo">
                      <span className="bg-white/90 px-2.5 py-1 rounded shadow-sm text-teal-900 border border-slate-200">
                        صفحة {pageItem.pageNumberAr || pageNum}
                      </span>
                      <span className="text-slate-600 font-bold truncate max-w-md">
                        {pageItem.title}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-slate-500 uppercase bg-slate-200/90 px-2 py-0.5 rounded border border-slate-300">
                      {pageItem.pageType}
                    </span>
                  </div>

                  <div className="w-full flex justify-center overflow-x-auto">
                    <A4Page
                      page={pageItem}
                      borderSvg={documentModel.border?.svgPattern}
                      borderId={research?.borderId}
                      fontFamily={documentModel.fontFamily || research?.fontFamily}
                      onTOCLinkClick={handleTOCJump}
                    />
                  </div>
                </div>
              );
            })}
          </A4ScaleWrapper>
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="studio-panel step-nav-row bg-white rounded-xl p-3 sm:p-4 border border-slate-200 shadow-sm grid grid-cols-2 sm:flex items-center justify-between gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onPrev}
          className="btn btn-secondary text-xs sm:text-sm px-3 sm:px-5"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>السابق (الفهرس)</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="btn btn-primary px-3 sm:px-8 py-2.5 sm:py-3 text-xs sm:text-base shadow-md shadow-teal-700/20 flex items-center justify-center gap-1.5"
        >
          <span>الانتقال لتصدير PDF</span>
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
        </button>
      </div>
    </div>
  );
};

export default Step9Preview;
