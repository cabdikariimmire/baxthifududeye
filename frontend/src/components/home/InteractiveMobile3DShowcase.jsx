import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  BookOpen,
  Layers,
  ListOrdered,
  FileDown,
  CheckCircle2,
  GraduationCap,
  Wifi,
  BatteryCharging,
  Smartphone,
  Rotate3d,
  Check,
  X,
  Zap,
  ShieldCheck
} from 'lucide-react';

const SCREEN_DATA = {
  ar: {
    eyebrow: 'تجربة تفاعلية حية ٣٦٠°',
    title: 'منصتك الأكاديمية كاملةً داخل جوالك',
    subtitle: 'حرّك الهاتف ثلاثي الأبعاد أو اضغط على أي ميزة بالأسفل لتجربة صفحات المنصة الحقيقية مباشرةً داخل الشاشة.',
    dragHint: 'اسحب أو المس الهاتف لتحريكه ثلاثي الأبعاد',
    screens: [
      {
        id: 'cover',
        badge: 'الخطوة ١',
        shortTitle: 'استوديو الغلاف الفاخر',
        desc: 'صمّم غلاف جامعتك بشعارها وإطارها الزخرفي وخط أميري المعتمد في ثوانٍ.',
        stepNum: 1,
        headerTitle: '١. تصميم الغلاف الجامعي',
        liveTag: 'معاينة فورية A4'
      },
      {
        id: 'shamela',
        badge: 'الخطوة ٤',
        shortTitle: 'المباحث والمكتبة الشاملة',
        desc: 'اكتب مطالبك بمرونة وأدرج النصوص الموثقة من الشاملة مع هوامشها بضغطة واحدة.',
        stepNum: 4,
        headerTitle: '٤. محتوى المباحث والشاملة',
        liveTag: 'ربط مباشر بالشاملة'
      },
      {
        id: 'toc',
        badge: 'الخطوة ٦–٧',
        shortTitle: 'مراجع وفهرس تلقائي',
        desc: 'ترتيب أبجدي فوري للمصادر وحساب آلي لأرقام صفحات الفهرس دون أي خطأ.',
        stepNum: 7,
        headerTitle: '٧. المراجع والفهرس المحسوب',
        liveTag: 'ترقيم آلي ١٠٠٪'
      },
      {
        id: 'export',
        badge: 'الخطوة ٩',
        shortTitle: 'تصدير PDF بثانية واحدة',
        desc: 'استلم بحثك بقياس A4 القياسي جاهزاً للطباعة والمناقشة بسرعة فائقة.',
        stepNum: 9,
        headerTitle: '٩. تصدير المستند النهائي',
        liveTag: 'جاهز للطباعة فوراً'
      }
    ],
    stats: [
      { value: '٩ خطوات', label: 'مسار بحثي متكامل' },
      { value: '< ١ ثانية', label: 'سرعة تصدير PDF' },
      { value: '١٠٠٪ A4', label: 'مقاسات جامعية قياسية' },
      { value: 'حفظ فوري', label: 'تزامن تلقائي سحابي' }
    ],
    compareTitle: 'الفرق الذي ستشعر به من الدقيقة الأولى',
    compareSubtitle: 'انتقل من ساعات المعاناة في التنسيق اليدوي إلى متعة الكتابة الأكاديمية المنظمة.',
    beforeTitle: 'التنسيق اليدوي التقليدي',
    beforeItems: [
      'تبعثر الهوامش وانتقالها لصفحات خاطئة',
      'إعادة ترقيم الفهرس يدوياً عند كل تعديل',
      'صعوبة الكتابة والتنسيق من شاشة الجوال',
      'ساعات ضائعة في ضبط المسافات والخطوط'
    ],
    afterTitle: 'مع استوديو بحثي الذكي',
    afterItems: [
      'هوامش سفلية مترابطة ومفصولة بخط قياسي تلقائياً',
      'فهرس ومراجع أبجدية تُحدَّث بضغطة زر واحدة',
      'واجهة جوال وحاسوب مصممة لراحة الباحث',
      'تصدير PDF احترافي جاهز للتسليم في ثانية'
    ]
  },
  en: {
    eyebrow: 'Interactive 3D Live Preview',
    title: 'Your Entire Academic Studio Inside Your Phone',
    subtitle: 'Tilt the 3D phone or tap any capability card to explore the real workspace screens live inside the device.',
    dragHint: 'Move or touch the phone to tilt in 3D',
    screens: [
      {
        id: 'cover',
        badge: 'Step 1',
        shortTitle: 'Royal Cover Studio',
        desc: 'Craft your university cover with custom emblem, decorative frame, and Amiri typography.',
        stepNum: 1,
        headerTitle: '1. University Cover Studio',
        liveTag: 'Live A4 Canvas'
      },
      {
        id: 'shamela',
        badge: 'Step 4',
        shortTitle: 'Sections & Shamela Library',
        desc: 'Write structured topics and insert verified Shamela citations with linked footnotes.',
        stepNum: 4,
        headerTitle: '4. Topics & Shamela Import',
        liveTag: 'Verified Citations'
      },
      {
        id: 'toc',
        badge: 'Steps 6–7',
        shortTitle: 'Auto Bibliography & TOC',
        desc: 'Alphabetically sorted sources and exact calculated page numbers with zero guesswork.',
        stepNum: 7,
        headerTitle: '7. Auto References & TOC',
        liveTag: '100% Exact Pages'
      },
      {
        id: 'export',
        badge: 'Step 9',
        shortTitle: 'Sub-Second PDF Export',
        desc: 'Download print-ready vector A4 PDF documents instantaneously on mobile or desktop.',
        stepNum: 9,
        headerTitle: '9. Instant A4 PDF Export',
        liveTag: 'Print-Ready Vector'
      }
    ],
    stats: [
      { value: '9 Steps', label: 'Guided Workflow' },
      { value: '< 1 Sec', label: 'Instant PDF Export' },
      { value: '100% A4', label: 'University Standard' },
      { value: 'Auto-Save', label: 'Live Cloud Sync' }
    ],
    compareTitle: 'Feel the Difference From Minute One',
    compareSubtitle: 'Leave manual word-processor frustration behind and enjoy effortless scholarly writing.',
    beforeTitle: 'Manual Formatting Struggle',
    beforeItems: [
      'Footnotes drifting onto the wrong pages',
      'Rebuilding page numbers manually after edits',
      'Impossible to format cleanly on a phone',
      'Hours lost fixing margins and Arabic fonts'
    ],
    afterTitle: 'With Baxthi Academic Studio',
    afterItems: [
      'Footnotes locked cleanly to their exact paragraph',
      'One-tap alphabetical bibliography & live TOC',
      'Side-by-side responsive studio on mobile & PC',
      'Instant print-ready A4 PDF in under a second'
    ]
  },
  so: {
    eyebrow: 'Muuqaal Toos ah oo 3D ah',
    title: 'Madasha Cilmi-baarista oo Dhammaystiran Gudaha Moobaylkaaga',
    subtitle: 'Dhaqaaji moobaylka 3D-ga ah ama taabo kaararka hoose si aad u aragto sida dhabta ah ee websaydhku uga dhex shaqeeyo.',
    dragHint: 'Taabo ama jiid moobaylka si aad 3D ugu wareejiso',
    screens: [
      {
        id: 'cover',
        badge: 'Tallaabada 1',
        shortTitle: 'Naqshadda Jaldiga Sare',
        desc: 'Ku habee astaanta jaamacaddaada, xuduudaha quruxda badan, iyo farta Amiri ilbiriqsiyo gudahood.',
        stepNum: 1,
        headerTitle: '1. Naqshadda Jaldiga Jaamacadda',
        liveTag: 'Muuqaal A4 Toos ah'
      },
      {
        id: 'shamela',
        badge: 'Tallaabada 4',
        shortTitle: 'Mawduucyada & Shaamila',
        desc: 'U qor qaybaha si nidaamsan oo ka soo xigo Maktabadda Shaamila iyadoo leh tixraac sugan.',
        stepNum: 4,
        headerTitle: '4. Qoraalka & Maktabadda Shaamila',
        liveTag: 'Xigasho Sugan'
      },
      {
        id: 'toc',
        badge: 'Tallaabada 6–7',
        shortTitle: 'Tixraac & Tusmo Toos ah',
        desc: 'Ilaha oo alifbeetada Carabiga loo habeeyo iyo lambarada bogagga oo si toos ah loo xisaabiyo.',
        stepNum: 7,
        headerTitle: '7. Tixraacyada & Tusmada',
        liveTag: 'Xisaabin Sax ah'
      },
      {
        id: 'export',
        badge: 'Tallaabada 9',
        shortTitle: 'PDF ku Soo Dega 1 Ilbiriqsi',
        desc: 'La soo deg cilmi-baaristaada oo A4 daabacaad diyaar u ah isla markiiba.',
        stepNum: 9,
        headerTitle: '9. Soo-dejinta PDF-ka',
        liveTag: 'Daabacaad Diyaar u ah'
      }
    ],
    stats: [
      { value: '9 Tallaabo', label: 'Jid Cilmiyeed Cad' },
      { value: '< 1 Ilbiriqsi', label: 'Xawaaraha PDF-ka' },
      { value: '100% A4', label: 'Halbeegga Jaamacadda' },
      { value: 'Keydin Toos ah', label: 'Moobayl & Kombiyuutar' }
    ],
    compareTitle: 'Farqiga Aad Dareemi Doonto Daqiiqadda Koowaad',
    compareSubtitle: 'Ka gudub daalka habaynta gacanta oo ku raaxeyso qorista cilmi-baaris casri ah.',
    beforeTitle: 'Habkii Hore ee Adkaa',
    beforeItems: [
      'Footnotes-ka oo boggag khaldan u boodبooda',
      'Tusmada oo mar walba gacanta dib loogu qoro',
      'Ku-shaqeynta moobaylka oo aad u adag',
      'Saacado badan oo ku luma farta iyo cabbirka'
    ],
    afterTitle: 'Madasha Baxthi Studio',
    afterItems: [
      'Footnotes si toos ah ugu xiran baaragaraafkooda',
      'Tixraacyo iyo tusmo hal riixis ku diyaarsama',
      'Naqshad casri ah oo moobaylka si fudud uga shaqeysa',
      'PDF nadiif ah oo ilbiriqsi gudahood ku soo degaya'
    ]
  }
};

const screenIcons = [GraduationCap, BookOpen, ListOrdered, FileDown];

const PhoneScreenContent = ({ activeScreen }) => {
  if (activeScreen.id === 'cover') {
    return (
      <div className="ra-3d-app-body">
        <div className="ra-3d-mini-card">
          <div className="ra-3d-mini-row">
            <div className="ra-3d-mini-field">
              <span>الإطار الأكاديمي</span>
              <strong>إطار كلاسيكي مزدوج ✦</strong>
            </div>
            <div className="ra-3d-mini-field">
              <span>نوع الخط</span>
              <strong>الخط الأميري (Amiri)</strong>
            </div>
          </div>
          <div className="ra-3d-mini-row">
            <div className="ra-3d-mini-field">
              <span>الجامعة</span>
              <strong>جامعة هرمود</strong>
            </div>
            <div className="ra-3d-mini-field">
              <span>الكلية</span>
              <strong>الشريعة والقيادة</strong>
            </div>
          </div>
        </div>

        {/* Live Miniature A4 Cover Sheet inside the phone */}
        <div className="ra-3d-mini-a4">
          <div className="ra-3d-mini-a4-frame">
            <small>جمهورية الصومال • جامعة هرمود</small>
            <div className="ra-3d-mini-crest">🎓</div>
            <div className="ra-3d-mini-ribbon">أحكام المعاملات المالية المعاصرة</div>
            <div className="ra-3d-mini-meta">
              <span>إعداد الباحث: يوسف أحمد</span>
              <span>١٤٤٨ هـ — ٢٠٢٦ م</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeScreen.id === 'shamela') {
    return (
      <div className="ra-3d-app-body">
        <div className="ra-3d-pills-row">
          <span className="active">المطلب الأول</span>
          <span>المطلب الثاني</span>
        </div>
        <div className="ra-3d-actions-pair">
          <span className="ra-3d-act-btn">+ إضافة هامش</span>
          <span className="ra-3d-act-btn gold">📚 المكتبة الشاملة</span>
        </div>
        <div className="ra-3d-editor-box">
          <b>المطلب الأول: ضوابط العقود المالية</b>
          <p>
            الأصل في المعاملات الإباحة والعدل ورفع الغرر عن المتعاقدين
            <sup className="ra-3d-fn-badge">(١)</sup>، وتحقيق مقاصد الشريعة في حفظ الأموال.
          </p>
          <div className="ra-3d-fn-strip">
            <span>(١) المغني لابن قدامة، ج٤، ص١٢ — موثق من الشاملة ✓</span>
          </div>
        </div>
      </div>
    );
  }

  if (activeScreen.id === 'toc') {
    return (
      <div className="ra-3d-app-body">
        <div className="ra-3d-mini-card">
          <div className="ra-3d-toc-head">
            <span>فهرس الموضوعات المحسوب</span>
            <em>ترقيم دقيق</em>
          </div>
          <div className="ra-3d-toc-list">
            <div><span>المقدمة وخطة البحث</span><i /><b>٢</b></div>
            <div><span>المبحث الأول: التأصيل الفقهي</span><i /><b>٤</b></div>
            <div><span>المطلب الأول: تعريف العقود</span><i /><b>٥</b></div>
            <div><span>المطلب الثاني: شروط الصحة</span><i /><b>٨</b></div>
            <div><span>الخاتمة وأهم النتائج</span><i /><b>١٢</b></div>
            <div><span>قائمة المصادر والمراجع</span><i /><b>١٤</b></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ra-3d-app-body">
      <div className="ra-3d-export-hero">
        <div className="ra-3d-pdf-badge">PDF • A4</div>
        <h4>بحثك الأكاديمي جاهز للتسليم!</h4>
        <p>١٥ صفحة موزعة بدقة • ١٤٤ كيلوبايت • خط أميري أصيل</p>
        <div className="ra-3d-export-btns">
          <span className="primary">⬇ تحميل PDF فوري</span>
          <span className="secondary">🖨 طباعة سريعة</span>
        </div>
      </div>
      <div className="ra-3d-check-grid">
        <span>✓ الغلاف والإطار</span>
        <span>✓ الهوامش السفلية</span>
        <span>✓ المراجع أبجدياً</span>
        <span>✓ فهرس الصفحات</span>
      </div>
    </div>
  );
};

const InteractiveMobile3DShowcase = ({ lang = 'ar' }) => {
  const data = SCREEN_DATA[lang] || SCREEN_DATA.ar;
  const isRtl = lang === 'ar';
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [tilt, setTilt] = useState({ rx: 6, ry: isRtl ? 14 : -14 });
  const stageRef = useRef(null);

  useEffect(() => {
    setTilt({ rx: 6, ry: isRtl ? 14 : -14 });
  }, [isRtl]);

  // Gentle auto-cycle through the 4 live screens inside the 3D phone unless user interacted
  useEffect(() => {
    if (isPaused) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % data.screens.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [isPaused, data.screens.length]);

  const handlePointerMove = (e) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const x = (clientX - rect.left) / rect.width - 0.5;
    const y = (clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.max(-14, Math.min(14, -y * 22)),
      ry: Math.max(-22, Math.min(22, x * 28))
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 6, ry: isRtl ? 14 : -14 });
  };

  const activeScreen = data.screens[activeIndex] || data.screens[0];

  return (
    <>
      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 1: SIDE-BY-SIDE TEXT/CARDS + 3D INTERACTIVE SMARTPHONE
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="ra-showcase-3d-section" id="features">
        <div className="ra-lp-container">
          <div className="ra-3d-main-grid">
            {/* Column 1: Heading Text + Interactive Feature Cards (Side-by-Side with 3D Phone on Mobile & Desktop) */}
            <div className="ra-3d-cards-col">
              <div className="ra-3d-header">
                <span className="ra-3d-pill">
                  <Sparkles size={13} />
                  <span>{data.eyebrow}</span>
                </span>
                <h2>{data.title}</h2>
                <p>{data.subtitle}</p>
              </div>

              <div className="ra-3d-selector-grid">
                {data.screens.map((scr, idx) => {
                  const Icon = screenIcons[idx] || Layers;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={scr.id}
                      type="button"
                      onClick={() => {
                        setActiveIndex(idx);
                        setIsPaused(true);
                      }}
                      className={`ra-3d-selector-card ${isActive ? 'active' : ''}`}
                    >
                      <div className="ra-3d-card-top">
                        <span className="ra-3d-card-icon">
                          <Icon size={16} />
                        </span>
                        <div className="ra-3d-card-head-text">
                          <h3>{scr.shortTitle}</h3>
                          <span className="ra-3d-card-step">{scr.badge}</span>
                        </div>
                      </div>
                      <p>{scr.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Column 2: Interactive 3D Phone Stage (Right Beside Text on Mobile & Desktop) */}
            <div
              ref={stageRef}
              className="ra-3d-phone-stage"
              onMouseMove={handlePointerMove}
              onMouseLeave={resetTilt}
              onTouchMove={handlePointerMove}
              onTouchEnd={resetTilt}
            >
              <div className="ra-3d-halo" aria-hidden="true" />

              {/* Floating Glass Orbit Badges around the 3D Phone */}
              <div className="ra-3d-float-chip chip-top">
                <Zap size={12} />
                <span>{activeScreen.liveTag}</span>
              </div>
              <div className="ra-3d-float-chip chip-bottom">
                <ShieldCheck size={12} />
                <span>A4 • Amiri • PDF</span>
              </div>

              {/* 3D Extruded Smartphone Chassis */}
              <div
                className="ra-3d-phone-chassis"
                style={{
                  transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`
                }}
              >
                {/* 3D Metallic Side Thickness Layers */}
                <div className="ra-3d-phone-back" aria-hidden="true" />
                <div className="ra-3d-phone-edge-side" aria-hidden="true" />

                {/* Front Glass Bezel & Live Website Screen */}
                <div className="ra-3d-phone-front" dir="rtl">
                  {/* Dynamic Island + Status Bar */}
                  <div className="ra-3d-status-bar">
                    <span className="ra-3d-time">9:41</span>
                    <div className="ra-3d-island">
                      <span className="ra-3d-camera-dot" />
                    </div>
                    <div className="ra-3d-status-icons">
                      <Wifi size={10} />
                      <BatteryCharging size={11} />
                    </div>
                  </div>

                  {/* Live Website Mini Navbar inside Phone */}
                  <div className="ra-3d-web-nav">
                    <div className="ra-3d-web-brand">
                      <span className="ra-3d-web-logo"><GraduationCap size={11} /></span>
                      <strong>مساعد البحث</strong>
                    </div>
                    <span className="ra-3d-web-badge">حفظ ●</span>
                  </div>

                  {/* Live 9-Step Stepper Strip inside Phone */}
                  <div className="ra-3d-web-stepper">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
                      const isDone = num < activeScreen.stepNum;
                      const isCur = num === activeScreen.stepNum;
                      return (
                        <span
                          key={num}
                          className={`ra-3d-step-dot ${isCur ? 'current' : isDone ? 'done' : ''}`}
                        >
                          {isDone ? '✓' : num}
                        </span>
                      );
                    })}
                  </div>

                  {/* Animated Active Website View inside Phone */}
                  <div className="ra-3d-screen-viewport">
                    <div className="ra-3d-screen-subhead">
                      <span>{activeScreen.headerTitle}</span>
                    </div>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeScreen.id}
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.98 }}
                        transition={{ duration: 0.22 }}
                      >
                        <PhoneScreenContent activeScreen={activeScreen} />
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Interactive Screen Dots at Bottom of Phone */}
                  <div className="ra-3d-phone-dock">
                    {data.screens.map((scr, idx) => (
                      <button
                        key={scr.id}
                        type="button"
                        onClick={() => {
                          setActiveIndex(idx);
                          setIsPaused(true);
                        }}
                        aria-label={scr.shortTitle}
                        className={`ra-3d-dock-pill ${idx === activeIndex ? 'active' : ''}`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="ra-3d-drag-caption">
                <Rotate3d size={13} />
                <span>{data.dragHint}</span>
              </div>
            </div>
          </div>

          {/* Full-Width 4 Side-by-Side Live Platform Metrics Strip */}
          <div className="ra-3d-metrics-grid">
            {data.stats.map((st) => (
              <div key={st.label} className="ra-3d-metric-box">
                <strong>{st.value}</strong>
                <span>{st.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          SECTION 2: SIDE-BY-SIDE BEFORE vs AFTER COMPARISON
          ═══════════════════════════════════════════════════════════════════ */}
      <section className="ra-compare-section">
        <div className="ra-lp-container">
          <div className="ra-lp-heading">
            <h2>{data.compareTitle}</h2>
            <p>{data.compareSubtitle}</p>
          </div>

          <div className="ra-compare-grid">
            {/* Traditional Manual Way */}
            <div className="ra-compare-card before">
              <div className="ra-compare-badge muted">
                <X size={14} />
                <span>{data.beforeTitle}</span>
              </div>
              <ul>
                {data.beforeItems.map((item) => (
                  <li key={item}>
                    <span className="icon-x"><X size={13} /></span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Smart Baxthi Studio Way */}
            <div className="ra-compare-card after">
              <div className="ra-compare-badge gold">
                <CheckCircle2 size={14} />
                <span>{data.afterTitle}</span>
              </div>
              <ul>
                {data.afterItems.map((item) => (
                  <li key={item}>
                    <span className="icon-ok"><Check size={13} /></span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default InteractiveMobile3DShowcase;
