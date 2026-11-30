import React, { useState, useEffect } from 'react';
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
  Heart,
  Sparkles,
  Smartphone,
  X,
  Check,
  SlidersHorizontal,
  ArrowDown
} from 'lucide-react';
import { Link } from 'react-router-dom';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import api from '../../../services/api';

const Step10Export = ({ research, onPrev }) => {
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState('');
  const [isCached, setIsCached] = useState(false);
  const [error, setError] = useState(null);
  const [showExportOptions, setShowExportOptions] = useState(false);

  // SoomarPay Support State
  const [supportConfig, setSupportConfig] = useState({
    enabled: true,
    amount: 2.00,
    currency: 'USD',
    allowCustomAmount: true,
    title: 'ادعم استمرار وتطوير المنصة',
    description: 'مساهمتك الرمزية تساعدنا في تغطية تكاليف الخوادم وتطوير أدوات البحث الأكاديمي لخدمة طلاب العلم.'
  });
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState(2.00);
  const [customAmount, setCustomAmount] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('EVC');
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const [paymentSuccess, setPaymentSuccess] = useState(null);

  // Fetch support configuration
  useEffect(() => {
    api.get('/payments/config')
      .then((res) => {
        if (res.data?.data) {
          const cfg = res.data.data;
          setSupportConfig(cfg);
          if (cfg.amount) {
            setSelectedAmount(Number(cfg.amount));
          }
        }
      })
      .catch(() => {
        // Fallback default is already set
      });
  }, []);

  // Background Cache Check & Warm-Up on mount
  useEffect(() => {
    if (research?._id && research._id !== 'new') {
      api.get(`/researches/${research._id}/pdf/status`)
        .then((res) => {
          if (res.data?.data?.isCached) {
            setIsCached(true);
          } else {
            api.post(`/researches/${research._id}/pdf`, {}, { timeout: 30000 })
              .then(() => setIsCached(true))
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

      for (let i = 0; i < pageElements.length; i++) {
        setDownloadProgress(`جاري معالجة وتصدير الصفحة (${i + 1} من ${pageElements.length})...`);
        const pageEl = pageElements[i];

        // Small yield so browser UI thread stays completely responsive and smooth
        await new Promise((r) => setTimeout(r, 10));

        const canvas = await html2canvas(pageEl, {
          scale: 1.5,
          useCORS: true,
          allowTaint: true,
          logging: false,
          backgroundColor: '#ffffff'
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.92);
        if (i > 0) {
          pdf.addPage('a4', 'portrait');
        }
        pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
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

  // Direct PDF Download Handler — Downloads .pdf directly to disk without opening any page
  const handleDownloadPDF = async () => {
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
        timeout: 8000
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

  // Handle SoomarPay support submission
  const handleProcessPayment = async (e) => {
    e.preventDefault();
    setPaymentError(null);

    const finalAmount = customAmount ? parseFloat(customAmount) : selectedAmount;
    if (!finalAmount || finalAmount <= 0) {
      setPaymentError('يرجى تحديد مبلغ دعم صحيح');
      return;
    }

    if (!customerPhone || customerPhone.trim().length < 7) {
      setPaymentError('يرجى إدخال رقم الهاتف للدفع عبر المحفظة');
      return;
    }

    setPaying(true);
    try {
      const res = await api.post('/payments/support', {
        researchId: research?._id,
        amount: finalAmount,
        customerPhone: customerPhone.trim(),
        paymentMethod
      });

      if (res.data?.success) {
        setPaymentSuccess(res.data.data?.payment || { amount: finalAmount, reference: 'PAY-SUCCESS' });
      } else {
        setPaymentError(res.data?.message || 'تعذر إتمام الدفع');
      }
    } catch (err) {
      setPaymentError(err.response?.data?.message || err.message || 'فشلت معالجة الدفع، يرجى التحقق من الرقم');
    } finally {
      setPaying(false);
    }
  };

  // Open Direct Print View in a Separate Independent Tab
  const handleOpenPrintView = () => {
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

          {/* Bottom Section: ONLY Download & Options Buttons Centered in Middle - Prominent & Enlarged */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-2 sm:pt-3">
            {/* Primary Download PDF - Enlarged & High-Contrast */}
            <button
              onClick={handleDownloadPDF}
              disabled={downloadingPDF}
              className="inline-flex items-center gap-2.5 px-6 sm:px-8 py-3.5 sm:py-4 rounded-2xl bg-[#0B756C] hover:bg-[#085E57] active:scale-[0.98] text-white font-black text-sm sm:text-base shadow-lg shadow-teal-900/20 transition-all cursor-pointer disabled:opacity-75 shrink-0"
            >
              {downloadingPDF ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Download className="w-5 h-5 stroke-[2.5]" />
              )}
              <span className="tracking-wide">
                {downloadingPDF ? (downloadProgress || 'جاري التنزيل...') : 'تحميل PDF مباشر'}
              </span>
            </button>

            {/* Instant High-Speed Direct Print / Save as PDF */}
            <button
              onClick={handleOpenPrintView}
              className="inline-flex items-center gap-2.5 px-5 sm:px-7 py-3.5 sm:py-4 rounded-2xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 active:scale-[0.98] text-emerald-800 dark:text-emerald-200 font-bold text-sm sm:text-base border border-emerald-300 dark:border-emerald-700 shadow-xs transition-all cursor-pointer shrink-0"
              title="حفظ فوري بدون انتظار عبر متصفحك بدقة عالية"
            >
              <Printer className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 dark:text-emerald-400 stroke-[2.5]" />
              <span>طباعة وحفظ فوري ⚡</span>
            </button>

            {/* Secondary Export Options - Enlarged */}
            <button
              onClick={() => setShowExportOptions(true)}
              className="inline-flex items-center gap-2.5 px-5 sm:px-7 py-3.5 sm:py-4 rounded-2xl bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 active:scale-[0.98] text-slate-700 dark:text-slate-200 font-bold text-sm sm:text-base border border-slate-300 dark:border-slate-600 shadow-xs hover:border-slate-400 transition-all cursor-pointer shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4 sm:w-5 sm:h-5 text-slate-600 dark:text-slate-400 stroke-[2]" />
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

      {/* Clean Navigation Links Bar */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onPrev}
          className="btn btn-secondary text-xs sm:text-sm px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 cursor-pointer shadow-2xs"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة للمعاينة والتعديل</span>
        </button>

        <div className="flex items-center gap-3">
          <Link
            to="/dashboard"
            className="btn btn-secondary text-xs sm:text-sm px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 shadow-2xs"
          >
            <LayoutDashboard className="w-4 h-4 text-slate-500" />
            <span>لوحة بحوثي</span>
          </Link>

          <Link
            to="/research/new"
            className="btn btn-primary text-xs sm:text-sm px-4 py-2.5 rounded-xl flex items-center gap-2 shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            <span>بدء بحث جديد</span>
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
                    خيارات إضافية لمعاينة وطباعة ودعم البحث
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

              {/* Option 2: Support Platform */}
              <button
                onClick={() => {
                  setShowExportOptions(false);
                  setIsSupportModalOpen(true);
                }}
                className="w-full p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 hover:border-amber-400 bg-gradient-to-r from-amber-50/60 to-orange-50/40 dark:from-amber-950/20 dark:to-orange-950/10 text-right transition-all flex items-center justify-between group cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Heart className="w-5 h-5 fill-amber-500" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-300 flex items-center gap-1.5">
                      <span>ادعم المنصة والمطور</span>
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      مساهمة رمزية اختيارية عبر EVC Plus • ZAAD • Sahal
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-400 group-hover:text-amber-600 transform rotate-180" />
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

      {/* SoomarPay Support Modal */}
      {isSupportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade">
          <div
            className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 sm:p-8 space-y-5 text-right relative overflow-hidden"
            dir="rtl"
          >
            {/* Close button */}
            <button
              onClick={() => {
                if (!paying) {
                  setIsSupportModalOpen(false);
                  setPaymentError(null);
                }
              }}
              className="absolute top-5 left-5 p-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {paymentSuccess ? (
              /* Success State */
              <div className="py-6 text-center space-y-5 animate-scale">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                  <Check className="w-8 h-8 stroke-[3]" />
                </div>
                
                <div className="space-y-1">
                  <h3 className="text-xl font-black text-slate-900">
                    تمت معالجة الدعم بنجاح!
                  </h3>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto">
                    نشكرك من القلب على مساهمتك الكريمة لدعم المنصة والمطور.
                  </p>
                </div>

                {/* Receipt Box */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs text-right space-y-2">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                    <span className="text-slate-500 font-bold">المبلغ المدفوع:</span>
                    <span className="font-mono font-black text-emerald-600 text-sm">
                      ${Number(paymentSuccess.amount || selectedAmount).toFixed(2)} USD
                    </span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                    <span className="text-slate-500 font-bold">طريقة الدفع:</span>
                    <span className="font-bold text-teal-800">{paymentMethod}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                    <span className="text-slate-500 font-bold">رقم الهاتف:</span>
                    <span className="font-mono text-slate-700" dir="ltr">{customerPhone}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500 font-bold">رقم العملية (Reference):</span>
                    <span className="font-mono font-bold text-slate-800">{paymentSuccess.reference || 'PAY-SUCCESS'}</span>
                  </div>
                </div>

                {/* Sandbox Note */}
                <div className="p-2.5 bg-blue-50 border border-blue-200 text-blue-800 rounded-xl text-[11px] font-bold text-center">
                  ℹ️ وضع الاختبار التجريبي (Sandbox): تم تسجيل ومحاكاة الدعم بنجاح في Soomar Pay بدون خصم رصيد حقيقي.
                </div>

                {/* Download PDF Button */}
                <button
                  type="button"
                  onClick={() => {
                    setIsSupportModalOpen(false);
                    setPaymentSuccess(null);
                    handleDownloadPDF();
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-98"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل ملف الـ PDF الآن</span>
                </button>
              </div>
            ) : (
              /* Payment Form */
              <form onSubmit={handleProcessPayment} className="space-y-5">
                {/* Header */}
                <div className="space-y-1.5 pl-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold">
                    <Heart className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    <span>دعم رمزي للمنصة والمطور</span>
                  </div>
                  <h3 className="text-xl font-black text-slate-900 font-cairo">
                    {supportConfig.title || 'ادعم استمرار وتطوير المنصة'}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {supportConfig.description || 'مساهمتك الرمزية تساعدنا في تغطية تكاليف الخوادم وتطوير أدوات البحث الأكاديمي لخدمة طلاب العلم.'}
                  </p>
                </div>

                {/* Amount Selection */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    حدد مبلغ الدعم (USD):
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 5, 10].map((amt) => {
                      const isSelected = !customAmount && selectedAmount === amt;
                      return (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            setSelectedAmount(amt);
                            setCustomAmount('');
                          }}
                          className={`py-2 px-3 rounded-xl text-sm font-black border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-500/25'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          ${amt}
                        </button>
                      );
                    })}
                  </div>

                  {supportConfig.allowCustomAmount && (
                    <div className="pt-1">
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        placeholder="أو اكتب مبلغاً آخر (مثال: 3)"
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value)}
                        className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                  )}
                </div>

                {/* Payment Method Selector */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    طريقة الدفع (المحفظة الصومالية):
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'EVC', name: 'EVC Plus', network: 'Hormuud' },
                      { id: 'ZAAD', name: 'ZAAD', network: 'Telesom' },
                      { id: 'SAHAL', name: 'SAHAL', network: 'Golis' },
                      { id: 'EDAHAB', name: 'eDahab', network: 'Somtel' }
                    ].map((m) => {
                      const isSelected = paymentMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPaymentMethod(m.id)}
                          className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-teal-50 border-teal-600 text-teal-900 ring-2 ring-teal-500/30'
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
                          }`}
                        >
                          <span className="block font-black text-xs">{m.name}</span>
                          <span className="block text-[10px] text-slate-400">{m.network}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Phone Number Input */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">
                    رقم الهاتف المسجل في {paymentMethod}:
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                      <Smartphone className="w-4 h-4 text-teal-700" />
                    </div>
                    <input
                      type="tel"
                      required
                      placeholder="61XXXXXXX أو 63XXXXXXX"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full pr-10 pl-16 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600 font-mono text-left"
                      dir="ltr"
                    />
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-xs text-slate-400 font-bold">
                      +252
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    ستصلك رسالة USSD عبر هاتفك لإدخال الرقم السري وتأكيد الدفع فوراً.
                  </p>
                </div>

                {paymentError && (
                  <div className="p-3 bg-red-50 text-red-800 rounded-xl border border-red-200 text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{paymentError}</span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="space-y-2 pt-2">
                  <button
                    type="submit"
                    disabled={paying}
                    className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-600 hover:to-rose-600 text-white font-black text-sm shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-98 disabled:opacity-60"
                  >
                    {paying ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>جاري المعالجة عبر Soomar Pay...</span>
                      </>
                    ) : (
                      <>
                        <Heart className="w-4 h-4 fill-white text-white" />
                        <span>تأكيد الدعم (${customAmount || selectedAmount}) وتنزيل PDF</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsSupportModalOpen(false);
                      handleDownloadPDF();
                    }}
                    className="w-full py-2.5 text-xs text-slate-500 hover:text-slate-800 font-bold transition-colors cursor-pointer"
                  >
                    أو تخطي والتحميل مجاناً 100% بدون أي دفع
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Step10Export;
