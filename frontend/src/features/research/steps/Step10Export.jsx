import React, { useState, useEffect, useRef } from 'react';
import {
  Download,
  Printer,
  CheckCircle,
  FileText,
  LayoutDashboard,
  PlusCircle,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  Loader2,
  Zap,
  X,
  SlidersHorizontal,
  ArrowDown
} from 'lucide-react';
import { Link } from 'react-router-dom';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import api from '../../../services/api';
import PdfPaymentModal from '../../../components/payment/PdfPaymentModal';

const Step10Export = ({ research, onPrev }) => {
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState('');
  const [isCached, setIsCached] = useState(false);
  const [error, setError] = useState(null);
  const [showExportOptions, setShowExportOptions] = useState(false);

  const [paymentAccess, setPaymentAccess] = useState(null);
  // Set once the student has chosen "free" or paid, so the window is not shown again.
  const paymentChosenRef = useRef(false);

  // Background Cache Check & Lightweight Server Warm-Up on mount (never downloads blob twice)
  useEffect(() => {
    if (research?._id && research._id !== 'new' && research._id !== 'draft') {
      api.get(`/researches/${research._id}/pdf/status`)
        .then((res) => {
          if (res.data?.data?.isCached) {
            setIsCached(true);
          } else {
            api.post(`/researches/${research._id}/pdf/prepare`, {}, { timeout: 30000 })
              .then((prepRes) => {
                if (prepRes.data?.data?.isCached) setIsCached(true);
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }
  }, [research?._id]);

  // Client-Side PDF Generator Fallback — Runs directly in browser if server Chromium is restricted
  const generateClientPDF = async (cleanTitle) => {
    setDownloadingPDF(true);
    setDownloadProgress('جاري تحضير صفحات المستند بدقة عالية...');
    let iframe = null;

    try {
      // 1. Fetch clean printable HTML from backend
      const res = await api.get(`/researches/${research._id}/pdf/html?standalone=1`, {
        responseType: 'text',
        timeout: 30000
      });
      const htmlContent = res.data;
      if (!htmlContent || typeof htmlContent !== 'string') {
        throw new Error('لم يتم استلام محتوى المستند من الخادم');
      }

      // 2. Create off-screen container for high-fidelity rendering
      iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.top = '-99999px';
      iframe.style.left = '-99999px';
      iframe.style.width = '210mm';
      iframe.style.height = '297mm';
      iframe.style.border = 'none';
      iframe.style.visibility = 'hidden';
      document.body.appendChild(iframe);

      const iframeDoc = iframe.contentWindow.document;
      iframeDoc.open();
      iframeDoc.write(htmlContent);
      iframeDoc.close();

      // 3. Wait for fonts and styling to settle
      setDownloadProgress('جاري تحميل خطوط البحث والتنسيق الأكاديمي...');
      if (iframeDoc.fonts?.ready) {
        await Promise.race([
          iframeDoc.fonts.ready,
          new Promise((r) => setTimeout(r, 600))
        ]);
      } else {
        await new Promise((r) => setTimeout(r, 300));
      }

      const pageElements = iframeDoc.querySelectorAll('.a4-page');
      if (!pageElements || pageElements.length === 0) {
        throw new Error('لم يتم العثور على صفحات المستند');
      }

      // 4. Initialize A4 jsPDF document
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const BATCH_SIZE = 3;
      const renderedImages = new Array(pageElements.length);

      for (let start = 0; start < pageElements.length; start += BATCH_SIZE) {
        const end = Math.min(start + BATCH_SIZE, pageElements.length);
        setDownloadProgress(`جاري معالجة وتصدير الصفحات (${end} من ${pageElements.length})...`);
        await new Promise((r) => setTimeout(r, 0));

        const batchPromises = [];
        for (let idx = start; idx < end; idx++) {
          batchPromises.push(
            html2canvas(pageElements[idx], {
              scale: 1.25,
              useCORS: true,
              allowTaint: true,
              logging: false,
              backgroundColor: '#ffffff'
            }).then((canvas) => {
              renderedImages[idx] = canvas.toDataURL('image/jpeg', 0.85);
            })
          );
        }
        await Promise.all(batchPromises);
      }

      for (let i = 0; i < renderedImages.length; i++) {
        if (i > 0) {
          pdf.addPage('a4', 'portrait');
        }
        pdf.addImage(renderedImages[i], 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
      }

      // 5. Clean up iframe
      if (iframe && iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
        iframe = null;
      }

      // 6. Direct save to disk!
      pdf.save(`${cleanTitle}.pdf`);

      setIsCached(true);
      setDownloadProgress('تم تنزيل ملف PDF بنجاح!');
      setTimeout(() => setDownloadProgress(''), 3500);
      return true;
    } catch (clientErr) {
      console.error('[Client PDF Generation Error]:', clientErr);
      setError('تعذر إنشاء ملف PDF تلقائياً. يمكنك استخدام زر "معاينة الطباعة المباشرة" لحفظ المستند.');
      return false;
    } finally {
      if (iframe && iframe.parentNode) {
        try { iframe.parentNode.removeChild(iframe); } catch (_) {}
      }
      setDownloadingPDF(false);
    }
  };

  // Opens the payment window so the student can pay or download free.
  const ensurePdfAccess = async () => {
    if (paymentChosenRef.current) return true;
    try {
      const res = await api.get(`/payments/pdf/${research._id}`);
      if (!res.data.data.offer) return true;
      setPaymentAccess(res.data.data);
      return false;
    } catch (_) {
      // The server still refuses unpaid exports, so a failed check is not a bypass.
      return true;
    }
  };

  // Direct PDF Download Handler — Downloads .pdf directly to disk without opening any page
  const handleDownloadPDF = async () => {
    if (!(await ensurePdfAccess())) return;
    setDownloadingPDF(true);
    setDownloadProgress(isCached ? 'جاري تنزيل ملف الـ PDF المجهز...' : 'جاري تحضير وتنزيل ملف PDF عالي الجودة...');
    setError(null);

    const cleanTitle = (research.title || research.cover?.title || 'بحث_أكاديمي').replace(/\s+/g, '_');

    const downloadBlob = (blobData) => {
      const blob = new Blob([blobData], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', `${cleanTitle}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);

      setIsCached(true);
      setDownloadProgress('تم تنزيل ملف PDF بنجاح!');
      setTimeout(() => setDownloadProgress(''), 3500);
    };

    try {
      const response = await api.post(`/researches/${research._id}/pdf`, {}, {
        responseType: 'blob',
        timeout: 30000
      });

      const contentType = response.headers?.['content-type'] || response.data?.type || '';
      const isPdf = response.data && (
        contentType.includes('application/pdf') ||
        (response.data instanceof Blob && response.data.type === 'application/pdf') ||
        (response.data instanceof Blob && !response.data.type.includes('json') && response.data.size > 1000)
      );

      if (isPdf) {
        downloadBlob(response.data);
        setDownloadingPDF(false);
        return;
      }

      // Check if server returned JSON indicating useClientGenerator
      if (response.data instanceof Blob && response.data.type.includes('json')) {
        const text = await response.data.text();
        try {
          const json = JSON.parse(text);
          if (json.useClientGenerator) {
            await generateClientPDF(cleanTitle);
            return;
          }
        } catch (_) {}
      }

      // Fallback directly to client PDF generation
      await generateClientPDF(cleanTitle);
      return;
    } catch (err) {
      console.warn('[Server PDF Download notice, switching seamlessly to client generator]:', err.message);
      // Seamless automatic fallback to client-side PDF generation — no red error!
      await generateClientPDF(cleanTitle);
    }
  };

  // Open Direct Print View in a Separate Independent Tab
  const handleOpenPrintView = async () => {
    if (!(await ensurePdfAccess())) return;
    try {
      const token = localStorage.getItem('token');
      const url = `/api/researches/${research._id}/pdf/html${token ? `?token=${token}` : ''}`;
      window.open(url, '_blank');
    } catch (_) {
      window.open(`/api/researches/${research._id}/pdf/html`, '_blank');
    }
  };

  const totalPages = Number(research?.documentMetadata?.totalPages) || null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade font-cairo" dir="rtl">
      {/* Modern Export Hero Card */}
      <div className="studio-panel relative overflow-hidden rounded-[32px] border border-[#C6EFE7] dark:border-teal-900/60 bg-white dark:bg-[#0B1528] shadow-md shadow-teal-950/5 transition-all">
        {/* Organic Soft Mint Wave Flowing from the Right */}
        <div className="absolute inset-y-0 right-0 w-[55%] pointer-events-none select-none overflow-hidden">
          <svg viewBox="0 0 500 340" className="w-full h-full object-cover" preserveAspectRatio="none">
            <defs>
              <linearGradient id="mintWaveGrad" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#C9F4EC" stopOpacity="0" />
                <stop offset="25%" stopColor="#A6ECE0" stopOpacity="0.45" />
                <stop offset="65%" stopColor="#71DDCB" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#48CFB9" stopOpacity="0.95" />
              </linearGradient>
              <linearGradient id="mintWaveSoft" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#80E2D2" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#3DBFA9" stopOpacity="0.55" />
              </linearGradient>
            </defs>
            {/* Secondary soft wave */}
            <path d="M 180 0 C 80 80 120 220 30 340 L 500 340 L 500 0 Z" fill="url(#mintWaveSoft)" />
            {/* Main wave */}
            <path d="M 230 0 C 130 90 160 210 90 340 L 500 340 L 500 0 Z" fill="url(#mintWaveGrad)" />
          </svg>
        </div>

        {/* Card Content Container */}
        <div className="relative z-10 p-5 sm:p-8 md:p-10 space-y-4 sm:space-y-5">
          {/* Top Section: Text on Right, Book Graphic on Left */}
          <div className="flex flex-row items-center justify-between gap-3 sm:gap-6">
            {/* Right: Regular Text (Badge, Heading, Subtitle) */}
            <div className="flex-1 space-y-1.5 sm:space-y-3 text-right min-w-0">
              <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1 rounded-lg bg-[#EBF8F5] dark:bg-teal-950/70 border border-[#BDEEE3] dark:border-teal-800 text-[#0E7F73] dark:text-teal-300 text-[10px] sm:text-xs font-bold shadow-2xs">
                <FileText className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#0F8F83] dark:text-teal-400" />
                <span>تصدير البحث</span>
                {isCached && (
                  <span className="me-1 px-1.5 py-0.2 bg-emerald-500 text-white rounded-full text-[9px] sm:text-[10px]">
                    جاهز
                  </span>
                )}
              </div>

              <h1 className="text-base sm:text-2xl md:text-3xl font-black text-[#0F2238] dark:text-white tracking-tight leading-snug">
                تصدير بحثك الأكاديمي
              </h1>

              <p className="text-xs sm:text-sm md:text-base text-slate-500 dark:text-slate-400 font-normal leading-relaxed">
                احصل علي نسخة PDF منظمة وجاهزة للطباعة.
              </p>
            </div>

            {/* Left: 3D PDF Document Book Graphic in Left Corner */}
            <div className="shrink-0 w-28 sm:w-36 md:w-44 lg:w-48 flex items-center justify-center select-none py-1">
              <svg viewBox="0 0 250 280" className="w-full h-auto drop-shadow-md sm:drop-shadow-lg" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <filter id="docShadow" x="-20%" y="-10%" width="140%" height="130%">
                    <feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#0F172A" floodOpacity="0.12" />
                  </filter>
                  <filter id="btnShadow" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#10B981" floodOpacity="0.35" />
                  </filter>
                  <linearGradient id="backCardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#48D1BD" />
                    <stop offset="100%" stopColor="#1E9E8C" />
                  </linearGradient>
                </defs>

                {/* 1. Tilted mint/teal background card */}
                <rect
                  x="35"
                  y="28"
                  width="160"
                  height="215"
                  rx="22"
                  fill="url(#backCardGrad)"
                  transform="rotate(-7 115 135)"
                  opacity="0.95"
                />

                {/* 2. Front White Document Sheet with realistic folded dog-ear corner */}
                <g filter="url(#docShadow)">
                  <path
                    d="M 45 22 L 150 22 L 195 67 L 195 230 A 20 20 0 0 1 175 250 L 45 250 A 20 20 0 0 1 25 230 L 25 42 A 20 20 0 0 1 45 22 Z"
                    fill="#FFFFFF"
                  />
                  <path
                    d="M 150 22 L 150 55 A 12 12 0 0 0 162 67 L 195 67 Z"
                    fill="#E8F2F5"
                    stroke="#CBD5E1"
                    strokeWidth="0.5"
                  />
                  <path
                    d="M 150 67 L 195 67"
                    stroke="#94A3B8"
                    strokeWidth="1"
                    opacity="0.25"
                  />
                </g>

                {/* 3. Red "PDF" Badge */}
                <rect x="42" y="44" width="50" height="24" rx="6" fill="#FF3B30" />
                <text
                  x="67"
                  y="60"
                  fill="#FFFFFF"
                  fontSize="12"
                  fontWeight="900"
                  fontFamily="system-ui, -apple-system, sans-serif"
                  textAnchor="middle"
                  letterSpacing="0.5"
                >
                  PDF
                </text>

                {/* 4. Decorative Skeleton bar above text */}
                <rect x="45" y="82" width="60" height="5" rx="2.5" fill="#E2E8F0" />

                {/* 5. "مساعد البحث" Title inside document - Enriched and Bolder */}
                <text
                  x="110"
                  y="122"
                  fill="#0F2742"
                  fontSize="21"
                  fontWeight="900"
                  fontFamily="'Cairo', -apple-system, sans-serif"
                  textAnchor="middle"
                >
                  مساعد البحث
                </text>

                {/* 6. Decorative Skeleton bars below text */}
                <rect x="45" y="144" width="120" height="5" rx="2.5" fill="#EDF2F7" />
                <rect x="45" y="160" width="85" height="5" rx="2.5" fill="#EDF2F7" />

                {/* 7. Floating Emerald Circular Download Badge - Enlarged */}
                <g filter="url(#btnShadow)">
                  <circle cx="180" cy="235" r="26" fill="#10B981" stroke="#FFFFFF" strokeWidth="4" />
                  <path
                    d="M 180 222 L 180 243 M 172 235 L 180 244 L 188 235"
                    stroke="#FFFFFF"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="171"
                    y1="248"
                    x2="189"
                    y2="248"
                    stroke="#FFFFFF"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </g>
              </svg>
            </div>
          </div>

          {/* Bottom Section: Side-by-side Download & Print on mobile, centered row on desktop */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-2.5 sm:gap-4 pt-2 sm:pt-3">
            {/* Primary Download PDF - Enlarged & High-Contrast */}
            <button
              onClick={handleDownloadPDF}
              disabled={downloadingPDF}
              className="inline-flex items-center justify-center gap-2 px-3 sm:px-8 py-3 sm:py-4 rounded-2xl bg-[#0B756C] hover:bg-[#085E57] active:scale-[0.98] text-white font-black text-xs sm:text-base shadow-lg shadow-teal-900/20 transition-all cursor-pointer disabled:opacity-75 min-w-0"
            >
              {downloadingPDF ? (
                <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin shrink-0" />
              ) : (
                <Download className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.5] shrink-0" />
              )}
              <span className="tracking-wide truncate">
                {downloadingPDF ? (downloadProgress || 'جاري التنزيل...') : 'تحميل PDF مباشر'}
              </span>
            </button>

            {/* Instant High-Speed Direct Print / Save as PDF */}
            <button
              onClick={handleOpenPrintView}
              className="inline-flex items-center justify-center gap-2 px-3 sm:px-7 py-3 sm:py-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 active:scale-[0.98] text-emerald-800 dark:text-emerald-200 font-bold text-xs sm:text-base border border-emerald-300 dark:border-emerald-700 shadow-xs transition-all cursor-pointer min-w-0"
              title="حفظ فوري بدون انتظار عبر متصفحك بدقة عالية"
            >
              <Printer className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400 stroke-[2.5] shrink-0" />
              <span className="truncate">طباعة فورية ⚡</span>
            </button>

            {/* Secondary Export Options */}
            <button
              onClick={() => setShowExportOptions(true)}
              className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 px-4 sm:px-7 py-2.5 sm:py-4 rounded-2xl bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 active:scale-[0.98] text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-base border border-slate-300 dark:border-slate-600 shadow-xs hover:border-slate-400 transition-all cursor-pointer min-w-0"
            >
              <SlidersHorizontal className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600 dark:text-slate-400 stroke-[2] shrink-0" />
              <span>خيارات إضافية</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300 rounded-2xl border border-red-200 dark:border-red-900 text-sm font-bold flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Clean Navigation Links Bar — All 3 side-by-side on mobile */}
      <div className="pt-2 grid grid-cols-3 sm:flex sm:flex-wrap items-center justify-between gap-2 sm:gap-4">
        <button
          type="button"
          onClick={onPrev}
          className="btn btn-secondary text-[11px] sm:text-sm px-2 sm:px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs min-w-0"
        >
          <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">المعاينة</span>
        </button>

        <div className="contents sm:flex sm:items-center sm:gap-3">
          <Link
            to="/dashboard"
            className="btn btn-secondary text-[11px] sm:text-sm px-2 sm:px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center gap-1.5 shadow-2xs min-w-0"
          >
            <LayoutDashboard className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 shrink-0" />
            <span className="truncate">لوحة بحوثي</span>
          </Link>

          <Link
            to="/research/new"
            className="btn btn-primary text-[11px] sm:text-sm px-2 sm:px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-sm min-w-0"
          >
            <PlusCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">بحث جديد</span>
          </Link>
        </div>
      </div>

      {/* Export Options Modal */}
      {showExportOptions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade">
          <div
            className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 max-w-lg w-full p-6 sm:p-7 space-y-5 text-right relative overflow-hidden"
            dir="rtl"
          >
            {/* Header & Close Button */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-[#0F8F83] dark:text-teal-400 flex items-center justify-center">
                  <SlidersHorizontal className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white text-base">
                    خيارات التصدير والطباعة
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    خيارات إضافية لمعاينة وطباعة البحث
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowExportOptions(false)}
                className="p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Options List */}
            <div className="space-y-3">
              {/* Option 1: Direct Print Preview */}
              <button
                onClick={() => {
                  setShowExportOptions(false);
                  handleOpenPrintView();
                }}
                className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-700/80 hover:border-teal-400 dark:hover:border-teal-600 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-teal-50/30 dark:hover:bg-teal-950/20 text-right transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900/40 text-teal-800 dark:text-teal-300 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Printer className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-300">
                      معاينة الطباعة المباشرة (A4 Print)
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      فتح المستند في تبويب منفصل لطباعته مباشرة عبر الطابعة
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 transform rotate-180" />
              </button>

            </div>

            {/* Research Metadata Card in Modal */}
            <div className="pt-2">
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2.5 text-xs">
                <div className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-teal-600" />
                  <span>معلومات البحث المنجز:</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                  <div>
                    <span className="text-slate-400 block">العنوان:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">
                      {research?.title || research?.cover?.title || 'بحث أكاديمي'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">الباحث:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">
                      {research?.cover?.studentName || 'غير محدد'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">الجامعة:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">
                      {research?.cover?.university || 'جامعة معتمدة'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">الصفحات والمصادر:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200 block">
                      {totalPages ? `${totalPages} صفحات` : 'A4'} • {research?.references?.length || 0} مراجع
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {paymentAccess && (
        <PdfPaymentModal
          researchId={research._id}
          access={paymentAccess}
          onClose={() => setPaymentAccess(null)}
          onDownload={() => {
            paymentChosenRef.current = true;
            setPaymentAccess(null);
            handleDownloadPDF();
          }}
        />
      )}
    </div>
  );
};

export default Step10Export;
