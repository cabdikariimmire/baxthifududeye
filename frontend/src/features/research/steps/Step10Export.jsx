import React, { useState } from 'react';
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
  Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../../services/api';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

const Step10Export = ({ research, onPrev }) => {
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState('');
  const [error, setError] = useState(null);

  // Direct PDF Download Handler — Downloads an authentic .pdf file directly to disk
  const handleDownloadPDF = async () => {
    setDownloadingPDF(true);
    setDownloadProgress('جاري تحضير صفحات البحث...');
    setError(null);

    let iframe = null;
    try {
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (typeof window !== 'undefined' && window.innerWidth < 768);
      const renderScale = isMobile ? 0.95 : 1.25;
      const jpegQuality = isMobile ? 0.70 : 0.85;
      const BATCH_SIZE = isMobile ? 3 : 2;

      // 1. Fetch the authentic, styled A4 document HTML via authenticated session
      const htmlRes = await api.get(`/researches/${research._id}/pdf/html`);
      const html = htmlRes.data;

      if (!html || typeof html !== 'string') {
        throw new Error('تعذر جلب محتوى البحث من الخادم');
      }

      // 2. Create an isolated GPU-composited sandbox iframe (avoid off-screen coordinate penalties)
      iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.left = '0';
      iframe.style.top = '0';
      iframe.style.width = '794px';
      iframe.style.height = '1123px';
      iframe.style.border = '0';
      iframe.style.opacity = '0.001';
      iframe.style.pointerEvents = 'none';
      iframe.style.zIndex = '-9999';
      document.body.appendChild(iframe);
      iframe.srcdoc = html;

      // 3. Wait for iframe DOM and web fonts to fully render
      await new Promise((resolve) => {
        iframe.onload = () => {
          const doc = iframe.contentDocument || iframe.contentWindow?.document;
          if (doc && doc.fonts && doc.fonts.ready) {
            doc.fonts.ready.then(() => setTimeout(resolve, 80)).catch(() => setTimeout(resolve, 150));
          } else {
            setTimeout(resolve, 200);
          }
        };
      });

      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc) {
        throw new Error('فشل تهيئة محرك المستند');
      }

      // Hide the screen toolbar if present in the sandbox
      const toolbar = doc.querySelector('.no-print');
      if (toolbar) toolbar.style.display = 'none';

      // 4. Query all generated A4 pages
      const pageElements = Array.from(doc.querySelectorAll('.a4-page'));
      if (pageElements.length === 0) {
        throw new Error('لم يتم العثور على صفحات المستند لتوليد PDF');
      }

      // 5. Build high-fidelity A4 PDF using jsPDF with concurrent accelerated rendering
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      for (let i = 0; i < pageElements.length; i += BATCH_SIZE) {
        const batch = pageElements.slice(i, i + BATCH_SIZE);
        const percent = Math.min(98, Math.round(((i + batch.length) / pageElements.length) * 100));
        setDownloadProgress(`جاري تجهيز وتحميل ملف الـ PDF (${percent}%)...`);

        const batchCanvases = await Promise.all(
          batch.map((pageEl) =>
            html2canvas(pageEl, {
              scale: renderScale,
              useCORS: true,
              allowTaint: true,
              backgroundColor: '#ffffff',
              logging: false,
              imageTimeout: 0,
              removeContainer: true,
              windowWidth: 794,
              windowHeight: 1123
            })
          )
        );

        for (let j = 0; j < batchCanvases.length; j++) {
          const canvas = batchCanvases[j];
          const imgData = canvas.toDataURL('image/jpeg', jpegQuality);
          if (i + j > 0) {
            pdf.addPage('a4', 'portrait');
          }
          pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
          // Immediately free canvas bitmap memory to keep mobile browser smooth
          canvas.width = 1;
          canvas.height = 1;
        }
      }

      setDownloadProgress('جاري حفظ الملف على جهازك...');
      const cleanTitle = (research.title || research.cover?.title || 'بحث_أكاديمي').replace(/\s+/g, '_');
      pdf.save(`${cleanTitle}.pdf`);
    } catch (err) {
      console.error('[Direct PDF Download Error]:', err);
      setError('تعذر إنشاء وتنزيل ملف PDF تلقائياً. يمكنك استخدام زر "معاينة الطباعة المباشرة" لفتح المستند وطباعته.');
    } finally {
      if (iframe && iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
      setDownloadingPDF(false);
      setDownloadProgress('');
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
      {/* Top Banner */}
      <div className="rounded-3xl p-8 shadow-xl text-white bg-gradient-to-br from-teal-800 via-teal-900 to-emerald-950 transition-all">
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto shadow-inner backdrop-blur-md bg-white/10 text-emerald-300">
            <CheckCircle className="w-8 h-8 text-emerald-300" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            تصدير بحثك الأكاديمي القياسي (A4 PDF)
          </h1>

          <p className="text-teal-100 text-sm font-amiri leading-relaxed">
            تمت صياغة وتنسيق البحث وفق المعايير الجامعية الصارمة بصفحات A4 معتمدة وهوامش سفلية مدمجة بكل صفحة وفهرس موضوعات آلي. يمكنك تحميل ملف PDF مباشرة إلى جهازك أو فتح صفحة الطباعة في تبويب مستقل.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <button
              onClick={handleDownloadPDF}
              disabled={downloadingPDF}
              className="btn bg-white text-teal-950 hover:bg-teal-50 px-5 sm:px-8 py-3 sm:py-4 text-sm sm:text-base font-black shadow-xl flex items-center justify-center gap-3 transition-transform active:scale-95 cursor-pointer w-full sm:w-auto"
            >
              {downloadingPDF ? (
                <Loader2 className="w-5 h-5 text-teal-800 animate-spin" />
              ) : (
                <Download className="w-5 h-5 text-teal-800" />
              )}
              <span>{downloadingPDF ? (downloadProgress || 'جاري تجهيز وتنزيل PDF...') : 'تحميل PDF (مستند قياسي A4)'}</span>
            </button>

            <button
              onClick={handleOpenPrintView}
              className="btn bg-teal-800/60 hover:bg-teal-700/80 text-white border border-teal-500/40 px-4 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-bold backdrop-blur-md flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
            >
              <Printer className="w-4 h-4" />
              <span>معاينة الطباعة المباشرة (تبويب منفصل)</span>
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-800 rounded-2xl border border-red-200 text-sm font-bold flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Research Summary Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
          <FileText className="w-5 h-5 text-teal-700" />
          <span>بطاقة وبيانات البحث المنجز</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-400 block mb-0.5">عنوان البحث</span>
            <span className="font-bold text-slate-900 text-sm font-cairo line-clamp-1">
              {research?.title || research?.cover?.title || 'بحث أكاديمي'}
            </span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-400 block mb-0.5">الباحث / الطالب</span>
            <span className="font-bold text-slate-900">
              {research?.cover?.studentName || 'غير محدد'}
            </span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-400 block mb-0.5">المشرف العلمي</span>
            <span className="font-bold text-slate-900">
              {research?.cover?.supervisor || 'غير محدد'}
            </span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-400 block mb-0.5">الجامعة والكلية</span>
            <span className="font-bold text-slate-900">
              {research?.cover?.university || 'الجامعة'} {research?.cover?.college ? `- ${research.cover.college}` : ''}
            </span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-400 block mb-0.5">عدد الصفحات المعتمدة</span>
            <span className="font-bold text-slate-900">
              {totalPages ? `${totalPages} صفحات A4` : 'معاينة جاهزة'}
            </span>
          </div>

          <div className="p-3 bg-slate-50 rounded-xl">
            <span className="text-slate-400 block mb-0.5">المصادر والمراجع</span>
            <span className="font-bold text-slate-900">
              {research?.references?.length || 0} مصادر ومراجع
            </span>
          </div>
        </div>

        {/* Navigation & Action Links */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onPrev}
            className="btn btn-secondary text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة للمعاينة والتعديل</span>
          </button>

          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="btn btn-secondary text-xs flex items-center gap-1.5">
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>لوحة بحوثي</span>
            </Link>

            <Link to="/research/new" className="btn btn-primary text-xs flex items-center gap-1.5">
              <PlusCircle className="w-3.5 h-3.5" />
              <span>بدء بحث جديد</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Step10Export;
