import React, { useState, useEffect, useRef } from 'react';
import A4Page from '../../../components/common/A4Page';
import A4ScaleWrapper from '../../../components/common/A4ScaleWrapper';
import { Palette, CheckCircle2, ArrowLeft, Upload, Trash2, Image, RotateCcw, Sparkles, Move, GraduationCap, Building2, BookOpen, UserCheck, Loader2 } from 'lucide-react';
import api from '../../../services/api';
import { BORDERS_LIST, getBorderById } from '../../../utils/borders';
import FontSelector from '../../../components/common/FontSelector';
import { buildDefaultCoverLayout, mergeCoverDataWithLayout } from '../../../utils/coverLayout';
import { resolveLogoUrl, isCustomLogo, DEFAULT_LOGO_URL, DEFAULT_LOGO_BASE64 } from '../../../utils/logoResolver';
import { calculateAcademicYears, formatHijriYearDisplay } from '../../../utils/academicYear';
import EditableFieldLabel from '../../../components/common/EditableFieldLabel';

const Step1Cover = ({ research, onSave, onNext }) => {
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const [formData, setFormData] = useState(() => {
    const calculated = calculateAcademicYears();
    const researchId = research?._id || research?.id || 'draft';
    let cached = {};
    try {
      const stored = localStorage.getItem(`rese_cover_${researchId}`);
      if (stored) cached = JSON.parse(stored);
    } catch (e) {}

    return {
      country: research?.cover?.country?.trim() || cached.country || 'جمهورية الصومال',
      university: research?.cover?.university?.trim() || cached.university || 'جامعة هرمود',
      college: research?.cover?.college?.trim() || cached.college || 'كلية الشريعة والقيادة',
      subject: research?.cover?.subject || cached.subject || '',
      subjectLabel: research?.cover?.subjectLabel || cached.subjectLabel || 'المادة / المقرر',
      title: research?.cover?.title || research?.title || cached.title || '',
      studentName: research?.cover?.studentName || cached.studentName || '',
      studentLabel: research?.cover?.studentLabel || cached.studentLabel || 'إعداد الطالب / الباحث',
      level: research?.cover?.level || cached.level || '',
      supervisor: research?.cover?.supervisor || cached.supervisor || '',
      supervisorLabel: research?.cover?.supervisorLabel || cached.supervisorLabel || 'إشراف الدكتور / المشرف العلمي',
      semester: research?.cover?.semester || cached.semester || '',
      academicYear: formatHijriYearDisplay(research?.cover?.academicYear?.trim() || cached.academicYear) || calculated.academicYear,
      gregorianYear: research?.cover?.gregorianYear?.trim() || cached.gregorianYear || calculated.gregorianYear,
      badgeColor: research?.cover?.badgeColor || cached.badgeColor || '#38761d',
      borderId: research?.borderId || research?.cover?.coverBorderId || cached.borderId || 'none',
      fontFamily: research?.fontFamily || cached.fontFamily || 'default',
      logoUrl: (research?.cover?.logoUrl && isCustomLogo(research.cover.logoUrl)) ? research.cover.logoUrl : (cached.logoUrl || '')
    };
  });

  const [coverLayout, setCoverLayout] = useState(() => {
    if (research?.cover?.coverLayout) {
      return mergeCoverDataWithLayout(research.cover.coverLayout, research?.cover || {});
    }
    return buildDefaultCoverLayout(research?.cover || {});
  });

  const [selectedElementId, setSelectedElementId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const fileInputRef = useRef(null);
  const initialCoverRef = useRef(true);
  const autosaveTimerRef = useRef(null);

  const isDirtyRef = useRef(false);
  const latestFormDataRef = useRef(formData);
  latestFormDataRef.current = formData;
  const latestCoverLayoutRef = useRef(coverLayout);
  latestCoverLayoutRef.current = coverLayout;

  // Sync formData whenever research prop updates from parent, never wiping user edits with blank server fields
  useEffect(() => {
    if (research?.cover && !isDirtyRef.current) {
      setFormData((prev) => {
        const c = research.cover;
        const next = {
          ...prev,
          country: c.country?.trim() ? c.country : prev.country,
          university: c.university?.trim() ? c.university : prev.university,
          college: c.college?.trim() ? c.college : prev.college,
          subject: c.subject?.trim() ? c.subject : prev.subject,
          subjectLabel: c.subjectLabel || prev.subjectLabel,
          title: c.title?.trim() || research.title?.trim() || prev.title,
          studentName: c.studentName?.trim() ? c.studentName : prev.studentName,
          studentLabel: c.studentLabel || prev.studentLabel,
          level: c.level?.trim() ? c.level : prev.level,
          supervisor: c.supervisor?.trim() ? c.supervisor : prev.supervisor,
          supervisorLabel: c.supervisorLabel || prev.supervisorLabel,
          semester: c.semester?.trim() ? c.semester : prev.semester,
          academicYear: c.academicYear?.trim() ? (formatHijriYearDisplay(c.academicYear) || c.academicYear) : prev.academicYear,
          gregorianYear: c.gregorianYear?.trim() ? c.gregorianYear : prev.gregorianYear,
          badgeColor: c.badgeColor || prev.badgeColor,
          borderId: research.borderId || c.coverBorderId || prev.borderId,
          fontFamily: research.fontFamily || prev.fontFamily,
          logoUrl: c.logoUrl || prev.logoUrl
        };
        latestFormDataRef.current = next;
        return next;
      });
    }
  }, [research]);

  // Cover edits are durable even when the researcher navigates with the
  // stepper instead of submitting the form.
  useEffect(() => {
    if (initialCoverRef.current) {
      initialCoverRef.current = false;
      return undefined;
    }
    clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      onSaveRef.current?.({
        title: formData.title,
        borderId: formData.borderId,
        fontFamily: formData.fontFamily || 'default',
        cover: { ...formData, coverBorderId: formData.borderId, coverLayout }
      });
      isDirtyRef.current = false;
    }, 400);
    return () => clearTimeout(autosaveTimerRef.current);
  }, [formData, coverLayout]);

  // Flush unsaved changes immediately on unmount so stepping back and forth never drops changes
  useEffect(() => {
    return () => {
      clearTimeout(autosaveTimerRef.current);
      if (isDirtyRef.current) {
        isDirtyRef.current = false;
        onSaveRef.current?.({
          title: latestFormDataRef.current.title,
          borderId: latestFormDataRef.current.borderId,
          fontFamily: latestFormDataRef.current.fontFamily || 'default',
          cover: {
            ...latestFormDataRef.current,
            coverBorderId: latestFormDataRef.current.borderId,
            coverLayout: latestCoverLayoutRef.current
          }
        });
      }
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    isDirtyRef.current = true;
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      latestFormDataRef.current = next;
      try {
        const researchId = research?._id || research?.id || 'draft';
        localStorage.setItem(`rese_cover_${researchId}`, JSON.stringify(next));
      } catch (err) {}
      return next;
    });
  };

  const handleBorderSelect = (borderId) => {
    isDirtyRef.current = true;
    setFormData((prev) => {
      const next = { ...prev, borderId };
      latestFormDataRef.current = next;
      try {
        const researchId = research?._id || research?.id || 'draft';
        localStorage.setItem(`rese_cover_${researchId}`, JSON.stringify(next));
      } catch (err) {}
      return next;
    });
  };

  const handleFontSelect = (fontFamily) => {
    isDirtyRef.current = true;
    setFormData((prev) => {
      const next = { ...prev, fontFamily };
      latestFormDataRef.current = next;
      return next;
    });
    onSave && onSave({ fontFamily });
  };

  const handleLogoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Format & size validation
    const validMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/svg+xml', 'image/webp'];
    const validExts = /\.(png|jpe?g|svg|webp)$/i;
    if (!validMimes.includes(file.type) && !validExts.test(file.name)) {
      alert('نوع الملف غير مدعوم. يرجى رفع صورة بصيغة PNG أو JPG أو SVG أو WEBP');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('حجم الصورة كبير جداً. الحد الأقصى المسموح به هو 5 ميجابايت.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Instant client preview
    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64Url = event.target.result;
      setFormData((prev) => ({ ...prev, logoUrl: base64Url }));
      setCoverLayout((prev) => {
        if (!prev?.elements) return prev;
        return {
          ...prev,
          elements: prev.elements.map((el) =>
            el.id === 'logo' ? { ...el, source: base64Url } : el
          )
        };
      });

      // Upload to server
      setUploadingLogo(true);
      try {
        const formPayload = new FormData();
        formPayload.append('logo', file);

        const endpoint = (research?._id && research._id !== 'new' && research._id !== 'draft')
          ? `/researches/${research._id}/logo`
          : '/researches/upload-logo';

        const res = await api.post(endpoint, formPayload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        if (res.data?.success && res.data.data?.logoUrl) {
          const finalUrl = res.data.data.logoUrl;
          setFormData((prev) => ({ ...prev, logoUrl: finalUrl }));
          setCoverLayout((prev) => {
            if (!prev?.elements) return prev;
            return {
              ...prev,
              elements: prev.elements.map((el) =>
                el.id === 'logo' ? { ...el, source: finalUrl } : el
              )
            };
          });

          // Save research with server URL
          onSave?.({
            title: formData.title,
            borderId: formData.borderId,
            fontFamily: formData.fontFamily || 'default',
            cover: {
              ...formData,
              logoUrl: finalUrl,
              coverBorderId: formData.borderId,
              coverLayout: {
                ...coverLayout,
                elements: coverLayout?.elements?.map((el) =>
                  el.id === 'logo' ? { ...el, source: finalUrl } : el
                )
              }
            },
            currentStep: 1
          });
        }
      } catch (err) {
        console.warn('Server logo upload error:', err);
      } finally {
        setUploadingLogo(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = async () => {
    if (fileInputRef.current) fileInputRef.current.value = '';

    setFormData((prev) => ({ ...prev, logoUrl: '' }));
    setCoverLayout((prev) => {
      if (!prev?.elements) return prev;
      return {
        ...prev,
        elements: prev.elements.map((el) =>
          el.id === 'logo' ? { ...el, source: '' } : el
        )
      };
    });

    onSave?.({
      title: formData.title,
      borderId: formData.borderId,
      fontFamily: formData.fontFamily || 'default',
      cover: {
        ...formData,
        logoUrl: '',
        coverBorderId: formData.borderId,
        coverLayout: {
          ...coverLayout,
          elements: coverLayout?.elements?.map((el) =>
            el.id === 'logo' ? { ...el, source: '' } : el
          )
        }
      },
      currentStep: 1
    });

    if (research?._id && research._id !== 'new' && research._id !== 'draft') {
      try {
        await api.post(`/researches/${research._id}/logo`, { action: 'remove' });
      } catch (err) {
        console.warn('Error removing logo on server:', err);
      }
    }
  };

  const handleResetCoverLayout = () => {
    const defaultLayout = buildDefaultCoverLayout(formData);
    setCoverLayout(defaultLayout);
    setSelectedElementId(null);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    clearTimeout(autosaveTimerRef.current);
    isDirtyRef.current = false;
    const payload = {
      title: formData.title,
      borderId: formData.borderId,
      fontFamily: formData.fontFamily || 'default',
      cover: {
        country: formData.country,
        university: formData.university,
        college: formData.college,
        subject: formData.subject,
        subjectLabel: formData.subjectLabel,
        title: formData.title,
        studentName: formData.studentName,
        studentLabel: formData.studentLabel,
        level: formData.level,
        supervisor: formData.supervisor,
        supervisorLabel: formData.supervisorLabel,
        semester: formData.semester,
        academicYear: formData.academicYear,
        gregorianYear: formData.gregorianYear,
        badgeColor: formData.badgeColor,
        coverBorderId: formData.borderId,
        logoUrl: isCustomLogo(formData.logoUrl) ? formData.logoUrl : '',
        coverLayout: {
          ...coverLayout,
          elements: coverLayout?.elements?.map((el) =>
            el.id === 'logo' ? { ...el, source: isCustomLogo(formData.logoUrl) ? formData.logoUrl : '' } : el
          )
        }
      },
      currentStep: 2
    };

    try {
      const researchId = research?._id || research?.id || 'draft';
      localStorage.setItem(`rese_cover_${researchId}`, JSON.stringify(formData));
    } catch (err) {}

    onSaveRef.current?.(payload);
    if (onNext) onNext();
  };

  const activeBorderObj = getBorderById(formData.borderId);

  // Live cover page model for immediate rendering with full drag & drop support
  const liveCoverPage = {
    pageNumber: 1,
    pageNumberAr: '١',
    pageType: 'cover',
    title: 'الغلاف',
    isEditable: true,
    selectedElementId,
    onSelectElement: setSelectedElementId,
    onLayoutChange: setCoverLayout,
    data: {
      ...formData,
      coverLayout
    }
  };

  return (
    <div className="cover-workspace space-y-8 w-full font-cairo">
      {/* ═══════ EDITOR / FORM CONTROLS (TOP) ═══════ */}
      <div className="cover-controls space-y-6 max-w-4xl mx-auto w-full">
        
        {/* CARD 1: Academic Document Formatting & Settings (Border Art & Font Selection) */}
        <div className="cover-section bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300 space-y-6">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">
                تنسيقات الوثيقة الأكاديمية (الإطار ونوع الخط)
              </h3>
              <p className="text-xs text-slate-500 font-medium">حدد نوع الخط والإطار المعتمد لصفحات بحثك</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label htmlFor="borderId-select" className="text-xs font-bold text-slate-700 flex items-center gap-2">
                <Palette className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>اختيار إطار الصفحة الأكاديمي</span>
              </label>

              <select
                id="borderId-select"
                name="borderId"
                value={formData.borderId || 'none'}
                onChange={(e) => handleBorderSelect(e.target.value)}
                className="w-full py-3 px-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-800 font-amiri font-bold text-base focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 cursor-pointer outline-none transition-all"
              >
                {BORDERS_LIST.map((b) => (
                  <option key={b.borderId} value={b.borderId}>
                    {b.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FontSelector
                value={formData.fontFamily || 'default'}
                onChange={handleFontSelect}
              />
            </div>
          </div>
        </div>

        {/* Cover Data Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* CARD 2: Institutional & University Info */}
          <div className="cover-section bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-lg">
                    البيانات الجامعية والمؤسسية
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">اسم الدولة، الجامعة، والكلية الأكاديمية</p>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>حفظ تلقائي للمسودة</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block mr-1">الدولة</label>
                <input
                  type="text"
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                  className="w-full py-3 px-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-800 text-sm font-semibold focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 outline-none transition-all placeholder:text-slate-400"
                  placeholder="مثال: جمهورية الصومال"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block mr-1">اسم الجامعة</label>
                <input
                  type="text"
                  name="university"
                  value={formData.university}
                  onChange={handleChange}
                  className="w-full py-3 px-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-800 text-sm font-semibold focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 outline-none transition-all placeholder:text-slate-400"
                  placeholder="مثال: جامعة هرمود"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block mr-1">اسم الكلية</label>
                <input
                  type="text"
                  name="college"
                  value={formData.college}
                  onChange={handleChange}
                  className="w-full py-3 px-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-800 text-sm font-semibold focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 outline-none transition-all placeholder:text-slate-400"
                  placeholder="مثال: كلية الشريعة والقيادة"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <EditableFieldLabel
                  label={formData.subjectLabel}
                  defaultLabel="المادة / المقرر"
                  onLabelChange={(val) => setFormData((prev) => ({ ...prev, subjectLabel: val }))}
                  presets={['المادة / المقرر', 'المادة', 'المقرر', 'المساق', 'المقرر الدراسي']}
                  required
                />
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  className="w-full py-3 px-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-800 text-sm font-semibold focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 outline-none transition-all placeholder:text-slate-400"
                  placeholder="مثال: الفقه المقارن"
                  required
                />
              </div>
            </div>

            {/* University Logo Upload Sub-card */}
            <div className="p-4 sm:p-5 bg-slate-50/90 border border-slate-200/90 rounded-2xl space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-2">
                  <Image className="w-4 h-4 text-teal-700" />
                  <span>شعار الجامعة {isCustomLogo(formData.logoUrl) ? '(شعار مخصص)' : '(الشعار الافتراضي)'}</span>
                </label>
                {isCustomLogo(formData.logoUrl) && (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    className="text-xs text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1 rounded-xl flex items-center gap-1 font-bold transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>استعادة الشعار الافتراضي</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-4 flex-wrap sm:flex-nowrap">
                <div className="w-20 h-20 bg-white border border-slate-200 rounded-2xl p-2 flex items-center justify-center overflow-hidden shadow-xs shrink-0">
                  <img
                    src={resolveLogoUrl(formData.logoUrl)}
                    alt="شعار الجامعة"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = DEFAULT_LOGO_BASE64;
                    }}
                  />
                </div>

                <div className="flex-1 space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png, image/jpeg, image/jpg, image/svg+xml, image/webp"
                    onChange={handleLogoFileChange}
                    className="hidden"
                    id="university-logo-file"
                  />
                  <label
                    htmlFor="university-logo-file"
                    className="cursor-pointer inline-flex items-center gap-2 text-xs font-bold py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 hover:text-teal-700 shadow-2xs transition-all"
                  >
                    {uploadingLogo ? (
                      <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
                    ) : (
                      <Upload className="w-4 h-4 text-teal-700" />
                    )}
                    <span>{uploadingLogo ? 'جاري رفع الشعار...' : (isCustomLogo(formData.logoUrl) ? 'استبدال الشعار المخصص' : 'رفع وتغيير الشعار (PNG, JPG, SVG, WEBP)')}</span>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* CARD 3: Research Title & Academic Ribbon */}
          <div className="cover-section bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300 space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-lg">
                  عنوان البحث وشريط التمييز
                </h3>
                <p className="text-xs text-slate-500 font-medium">عنوان البحث الرئيسي ولون شريط التوثيق</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
              <div className="sm:col-span-8 space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block mr-1">
                  عنوان البحث الأكاديمي (الخط القياسي: 20pt)
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  className="w-full py-3.5 px-4 font-amiri font-bold text-lg bg-slate-50/80 border-2 border-slate-200 focus:border-emerald-600 focus:bg-white text-slate-900 rounded-2xl focus:ring-2 focus:ring-emerald-500/15 outline-none transition-all placeholder:text-slate-400"
                  placeholder="اكتب عنوان البحث الأكاديمي هنا..."
                  required
                />
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block mr-1">لون شريط العنوان</label>
                <div className="flex items-center gap-2">
                  <div className="w-12 h-12 rounded-2xl border border-slate-200 p-1 bg-white shrink-0 flex items-center justify-center shadow-xs">
                    <input
                      type="color"
                      name="badgeColor"
                      value={formData.badgeColor}
                      onChange={handleChange}
                      className="w-full h-full rounded-xl cursor-pointer border-0 p-0 bg-transparent"
                    />
                  </div>
                  <input
                    type="text"
                    name="badgeColor"
                    value={formData.badgeColor}
                    onChange={handleChange}
                    className="w-full py-3 px-3 uppercase font-mono text-xs font-bold bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:border-emerald-600 outline-none text-center"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* CARD 4: Authorship and Academic Metadata */}
          <div className="cover-section bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-300 space-y-6">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-lg">
                  بيانات الباحث والإشراف والسنوات الأكاديمية
                </h3>
                <p className="text-xs text-slate-500 font-medium">اسم الطالب، المشرف العلمي، والسنوات الهجرية والميلادية</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <div className="space-y-1.5">
                <EditableFieldLabel
                  label={formData.studentLabel}
                  defaultLabel="إعداد الطالب / الباحث"
                  onLabelChange={(val) => setFormData((prev) => ({ ...prev, studentLabel: val }))}
                  presets={['إعداد الطالب / الباحث', 'إعداد الطالب', 'إعداد الباحث', 'إعداد الباحثة', 'إعداد الطالبة', 'إعداد الباحثين']}
                  required
                />
                <input
                  type="text"
                  name="studentName"
                  value={formData.studentName}
                  onChange={handleChange}
                  className="w-full py-3 px-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-800 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 outline-none transition-all placeholder:text-slate-400"
                  placeholder="اسم الباحث الكامل"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block mr-1">المستوى الأكاديمي</label>
                <input
                  type="text"
                  name="level"
                  value={formData.level}
                  onChange={handleChange}
                  className="w-full py-3 px-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-800 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 outline-none transition-all placeholder:text-slate-400"
                  placeholder="مثال: مرحلة البكالوريوس"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <EditableFieldLabel
                  label={formData.supervisorLabel}
                  defaultLabel="إشراف الدكتور / المشرف العلمي"
                  onLabelChange={(val) => setFormData((prev) => ({ ...prev, supervisorLabel: val }))}
                  presets={['إشراف الدكتور / المشرف العلمي', 'إشراف الدكتور', 'إشراف الدكتورة', 'إشراف الأستاذ الدكتور', 'إشراف الأستاذ', 'إشراف المشرف العلمي']}
                  required
                />
                <input
                  type="text"
                  name="supervisor"
                  value={formData.supervisor}
                  onChange={handleChange}
                  className="w-full py-3 px-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-800 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 outline-none transition-all placeholder:text-slate-400"
                  placeholder="اسم الأستاذ المشرف"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block mr-1">الفصل الدراسي (اختياري)</label>
                <input
                  type="text"
                  name="semester"
                  value={formData.semester}
                  onChange={handleChange}
                  className="w-full py-3 px-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-800 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 outline-none transition-all placeholder:text-slate-400"
                  placeholder="مثال: الفصل الثاني"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block mr-1">العام الدراسي الهجري</label>
                <input
                  type="text"
                  name="academicYear"
                  value={formData.academicYear}
                  onChange={handleChange}
                  className="w-full py-3 px-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-800 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 outline-none transition-all"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block mr-1">الموافق الميلادي</label>
                <input
                  type="text"
                  name="gregorianYear"
                  value={formData.gregorianYear}
                  onChange={handleChange}
                  className="w-full py-3 px-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-slate-800 text-sm font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-500/15 outline-none transition-all"
                  required
                />
              </div>
            </div>
          </div>

          {/* Form Action Submit Button */}
          <div className="pt-2 flex items-center justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-4 rounded-2xl font-extrabold text-sm sm:text-base text-white bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 shadow-lg shadow-emerald-700/25 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60 w-full sm:w-auto"
            >
              <span>{saving ? 'جاري الحفظ...' : 'حفظ ومتابعة إلى المقدمة والخطة (الخطوة ٢)'}</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>

      {/* ═══════ A4 DOCUMENT PREVIEW (BOTTOM) ═══════ */}
      <div className="w-full space-y-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between px-3 py-2 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-xl shadow-2xs gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center gap-2">
            <span className="font-bold text-xs sm:text-sm text-slate-800 font-cairo flex items-center gap-1.5">
              <Move className="w-4 h-4 text-teal-700 shrink-0" />
              <span>لوحة تصميم الغلاف (A4 Canvas)</span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleResetCoverLayout}
            className="text-xs py-1.5 px-3 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-700 hover:text-teal-900 border border-slate-200/90 font-cairo font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            title="إعادة موضع وحجم العناصر إلى التوزيع الأكاديمي الافتراضي"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة ضبط الغلاف</span>
          </button>
        </div>

        <A4ScaleWrapper>
          <A4Page
            page={liveCoverPage}
            borderSvg={activeBorderObj?.svgPattern}
            borderId={formData.borderId}
            fontFamily={formData.fontFamily}
          />
        </A4ScaleWrapper>
      </div>
    </div>
  );
};

export default Step1Cover;
