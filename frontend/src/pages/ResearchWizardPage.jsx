import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import Stepper, { STEPS } from '../components/common/Stepper';
import '../styles/research-studio.css';
import '../styles/mobile-layout.css';
import Step1Cover from '../features/research/steps/Step1Cover';
import Step2Introduction from '../features/research/steps/Step2Introduction';
import Step3StructureReview from '../features/research/steps/Step3StructureReview';
import Step4TopicContent from '../features/research/steps/Step4TopicContent';
import Step6Conclusion from '../features/research/steps/Step6Conclusion';
import Step7References from '../features/research/steps/Step7References';
import Step8TOC from '../features/research/steps/Step8TOC';
import Step9Preview from '../features/research/steps/Step9Preview';
import Step10Export from '../features/research/steps/Step10Export';
import AIDocumentModal from '../features/research/AIDocumentModal';
import ShamelaAssistantModal from '../components/common/ShamelaAssistantModal';
import api from '../services/api';
import { AlertCircle, RotateCcw, LayoutDashboard, Loader2, BookOpen } from 'lucide-react';
import { calculateAcademicYears } from '../utils/academicYear';

const createDefaultDraft = (initialTitle = '') => {
  const calculated = calculateAcademicYears();
  return {
    _id: 'draft',
    title: initialTitle,
    borderId: 'none',
    fontFamily: 'default',
    currentStep: 1,
    cover: {
      country: 'جمهورية الصومال',
      university: 'جامعة هرمود',
      college: 'كلية الشريعة والقيادة',
      subject: '',
      title: initialTitle,
      studentName: '',
      level: '',
      supervisor: '',
      semester: '',
      academicYear: calculated.academicYear,
      gregorianYear: calculated.gregorianYear,
      badgeColor: '#38761d',
      borderId: 'none',
      logoUrl: ''
    },
    topics: [],
    references: [],
    toc: []
  };
};

class StepErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[Step Error Boundary Caught]:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-md mx-auto py-12 px-4 text-center">
          <div className="bg-white rounded-2xl p-6 border border-amber-200 shadow-sm space-y-4">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 font-cairo">حدث خطأ أثناء عرض محتوى هذه الخطوة</h3>
              <p className="text-xs text-slate-500 font-cairo mt-1">
                {this.state.error?.message || 'يرجى إعادة المحاولة'}
              </p>
            </div>
            <button
              onClick={() => this.setState({ hasError: false, error: null })}
              className="btn btn-primary text-xs py-2 px-4 font-cairo cursor-pointer"
            >
              إعادة تحميل الخطوة
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const ResearchWizardPage = () => {
  const { id, stepId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const isNew = !id || id === 'new' || location.pathname === '/research/new';
  const initialTitleRef = useRef(
    isNew ? (new URLSearchParams(location.search).get('title') || '').trim() : ''
  );

  const [research, setResearch] = useState(() =>
    isNew ? createDefaultDraft(initialTitleRef.current) : null
  );
  const [currentStep, setCurrentStep] = useState(parseInt(stepId || '1', 10));
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState(null);
  const [targetPageForPreview, setTargetPageForPreview] = useState(null);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [isShamelaModalOpen, setIsShamelaModalOpen] = useState(false);
  const shamelaStepHandlerRef = useRef(null);

  // Open Shamela AI immediately, while keeping the paste/import panel ready when the user returns.
  const openShamelaManual = useCallback(() => {
    const tab = window.open('https://shamela.ws/ai', '_blank', 'noopener,noreferrer');
    if (tab) tab.opener = null;
    setIsShamelaModalOpen(true);
  }, []);

  // Registration callback allowing active wizard steps to register live context & direct insertion
  const registerShamelaStepHandler = useCallback((handler) => {
    shamelaStepHandlerRef.current = handler;
    return () => {
      if (shamelaStepHandlerRef.current === handler) {
        shamelaStepHandlerRef.current = null;
      }
    };
  }, []);

  // Compute active context for Shamela AI Assistant dynamically based on current step & inputs
  const activeShamelaContext = useMemo(() => {
    const stepLabels = [
      { number: 1, title: 'الغلاف' },
      { number: 2, title: 'المقدمة والخطة' },
      { number: 3, title: 'هيكلية البحث' },
      { number: 4, title: 'محتوى المطالب' },
      { number: 5, title: 'الخاتمة' },
      { number: 6, title: 'المصادر والمراجع' },
      { number: 7, title: 'فهرس الموضوعات' },
      { number: 8, title: 'معاينة البحث' },
      { number: 9, title: 'تصدير PDF' }
    ];
    const currentStepInfo = stepLabels.find((s) => s.number === currentStep);
    const base = {
      researchId: research?._id || research?.id || id,
      researchTitle: research?.cover?.title || research?.title || '',
      currentStepTitle: currentStepInfo?.title || `الخطوة ${currentStep}`,
      currentStepNumber: currentStep
    };

    if (shamelaStepHandlerRef.current?.getContext) {
      return {
        ...base,
        ...shamelaStepHandlerRef.current.getContext()
      };
    }
    return base;
  }, [currentStep, research, id, isShamelaModalOpen]);

  // Direct insertion router delivering scholarly text & citations into active step
  const handleShamelaInsertDirectly = useCallback((payload) => {
    if (shamelaStepHandlerRef.current?.onInsertDirectly) {
      shamelaStepHandlerRef.current.onInsertDirectly(payload);
    } else {
      console.log('Shamela direct insert dispatched with no active step handler registered:', payload);
    }
  }, []);

  // Ref guard to prevent double project creation in React 18 StrictMode
  const creatingRef = useRef(false);
  const justCreatedIdRef = useRef(null);
  const researchRef = useRef(research);
  researchRef.current = research;
  const pendingSaveQueueRef = useRef(null);
  const saveChainRef = useRef(Promise.resolve());
  const latestAppliedServerTimeRef = useRef(0);

  // Synchronize currentStep from URL stepId param without reloading project
  useEffect(() => {
    if (stepId) {
      const parsedStep = parseInt(stepId, 10);
      if (!isNaN(parsedStep) && parsedStep >= 1 && parsedStep <= 9) {
        setCurrentStep((prev) => (prev !== parsedStep ? parsedStep : prev));
      }
    }
  }, [stepId]);

  const initResearch = useCallback(async () => {
    // If research was just created in this session, do not reload and wipe user inputs
    if (justCreatedIdRef.current && (id === justCreatedIdRef.current || researchRef.current?._id === justCreatedIdRef.current)) {
      setLoading(false);
      return;
    }

    // If research is already loaded for this id, do not reload
    const currentRes = researchRef.current;
    if (currentRes && (currentRes._id === id || currentRes.id === id) && id !== 'draft' && id !== 'new') {
      setLoading(false);
      return;
    }

    if (isNew) {
      // Prevent duplicate creation if already creating
      if (creatingRef.current) return;
      creatingRef.current = true;

      try {
        const res = await api.post('/researches', {
          title: initialTitleRef.current || '',
          borderId: 'none'
        });

        if (res.data?.success && res.data?.data?.research) {
          const newResearch = res.data.data.research;
          const newId = newResearch._id || newResearch.id;
          justCreatedIdRef.current = newId;

          // Merge server draft while strictly preserving any edits the user typed immediately
          setResearch((prev) => {
            const base = prev || createDefaultDraft();
            const merged = {
              ...newResearch,
              title: base.title || newResearch.title,
              borderId: base.borderId || newResearch.borderId,
              fontFamily: base.fontFamily || newResearch.fontFamily,
              cover: {
                ...newResearch.cover,
                ...(base.cover || {})
              }
            };
            researchRef.current = merged;
            return merged;
          });

          creatingRef.current = false;

          // Flush any pending save queued before server ID arrived
          if (pendingSaveQueueRef.current) {
            const queuedData = pendingSaveQueueRef.current;
            pendingSaveQueueRef.current = null;
            api.patch(`/researches/${newId}`, queuedData).catch(console.warn);
          }

          // Update URL and React Router state without unmounting
          navigate(`/research/${newId}/step/1`, { replace: true });
        } else {
          throw new Error('استجابة غير متوقعة من الخادم');
        }
      } catch (err) {
        creatingRef.current = false;
        console.error('Error creating research draft:', err);
        const errorMsg =
          err.response?.data?.message ||
          err.message ||
          'تعذر إنشاء مشروع البحث. يرجى التحقق من اتصالك بالإنترنت والمحاولة مجدداً.';
        setError(errorMsg);
      }
    } else if (id && id !== 'new' && id !== 'draft') {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get(`/researches/${id}`);
        if (res.data?.success && res.data?.data?.research) {
          const fetchedResearch = res.data.data.research;
          setResearch(fetchedResearch);
          researchRef.current = fetchedResearch;
          const savedStep = fetchedResearch.currentStep || 1;
          if (!stepId) {
            setCurrentStep(savedStep);
          } else {
            setCurrentStep(parseInt(stepId, 10));
          }
        } else {
          throw new Error('مشروع البحث غير موجود');
        }
      } catch (err) {
        console.error('Error loading research draft:', err);
        const errorMsg =
          err.response?.data?.message ||
          err.message ||
          'تعذر تحميل مشروع البحث. قد يكون الرابط غير صحيح أو تم حذف المشروع.';
        setError(errorMsg);
      } finally {
        setLoading(false);
      }
    }
  }, [id, isNew]);

  useEffect(() => {
    initResearch();
  }, [initResearch]);

  // Progressive Save Handler — Guaranteed Persistence with Instant Optimistic Cache
  const currentStepRef = useRef(currentStep);
  currentStepRef.current = currentStep;
  const idRef = useRef(id);
  idRef.current = id;

  const handleSaveData = useCallback(async (updatedFields) => {
    if (!updatedFields) return researchRef.current;

    // Immediately update local React state optimistically so other steps and back navigation never see stale data!
    setResearch((prev) => {
      const base = prev || researchRef.current || createDefaultDraft();
      const merged = {
        ...base,
        ...updatedFields,
        cover: updatedFields.cover
          ? { ...(base.cover || {}), ...updatedFields.cover }
          : base.cover,
        introduction: updatedFields.introduction
          ? { ...(base.introduction || {}), ...updatedFields.introduction }
          : base.introduction,
        structure: updatedFields.structure
          ? { ...(base.structure || {}), ...updatedFields.structure }
          : base.structure,
        conclusion: updatedFields.conclusion
          ? { ...(base.conclusion || {}), ...updatedFields.conclusion }
          : base.conclusion,
        references: updatedFields.references !== undefined
          ? updatedFields.references
          : base.references,
        toc: updatedFields.toc !== undefined
          ? updatedFields.toc
          : base.toc,
        topics: updatedFields.topics || base.topics
      };
      researchRef.current = merged;
      return merged;
    });

    // Full research object received directly from server response
    if (updatedFields._id || updatedFields.id) {
      const serverTime = Date.parse(updatedFields.updatedAt || updatedFields.updated_at || '') || Date.now();
      latestAppliedServerTimeRef.current = Math.max(latestAppliedServerTimeRef.current, serverTime);
      setResearch(updatedFields);
      researchRef.current = updatedFields;
      const newId = updatedFields._id || updatedFields.id;
      const curId = idRef.current;
      if (newId && (curId === 'new' || !curId || curId === 'draft')) {
        navigate(`/research/${newId}/step/${currentStepRef.current}`, { replace: true });
      }
      return updatedFields;
    }

    const targetId = researchRef.current?._id || researchRef.current?.id || idRef.current;
    const isDraft = !targetId || targetId === 'new' || targetId === 'draft';

    const saveOperation = async () => {
      try {
        if (isDraft) {
          // Immediately create server record with accumulated fields
          const currentDraft = {
            ...(researchRef.current || {}),
            ...(pendingSaveQueueRef.current || {}),
            ...updatedFields
          };
          pendingSaveQueueRef.current = null;

          const createPayload = {
            title: currentDraft.title || currentDraft.cover?.title || '',
            borderId: currentDraft.borderId || currentDraft.cover?.borderId || 'none',
            fontFamily: currentDraft.fontFamily || 'default',
            cover: currentDraft.cover || {},
            currentStep: currentStepRef.current || 1
          };

          if (currentDraft.introduction) createPayload.introduction = currentDraft.introduction;
          if (currentDraft.structure) createPayload.structure = currentDraft.structure;
          if (currentDraft.conclusion) createPayload.conclusion = currentDraft.conclusion;
          if (currentDraft.references) createPayload.references = currentDraft.references;

          const res = await api.post('/researches', createPayload);
          if (res.data?.success && res.data?.data?.research) {
            const savedResearch = res.data.data.research;
            const newId = savedResearch._id || savedResearch.id;
            justCreatedIdRef.current = newId;
            latestAppliedServerTimeRef.current = Math.max(
              latestAppliedServerTimeRef.current,
              Date.parse(savedResearch.updatedAt || savedResearch.updated_at || '') || Date.now()
            );
            setResearch(savedResearch);
            researchRef.current = savedResearch;
            navigate(`/research/${newId}/step/${currentStepRef.current}`, { replace: true });
            return savedResearch;
          }
        } else {
          const res = await api.patch(`/researches/${targetId}`, updatedFields);
          if (res.data?.success && res.data?.data?.research) {
            const savedResearch = res.data.data.research;
            latestAppliedServerTimeRef.current = Math.max(
              latestAppliedServerTimeRef.current,
              Date.parse(savedResearch.updatedAt || savedResearch.updated_at || '') || 0
            );
            setResearch((prev) => {
              const current = prev || researchRef.current || createDefaultDraft();
              const merged = {
                ...savedResearch,
                ...current,
                title: current.title || savedResearch.title || '',
                borderId: current.borderId || savedResearch.borderId || 'none',
                fontFamily: current.fontFamily || savedResearch.fontFamily || 'default',
                cover: {
                  ...(savedResearch.cover || {}),
                  ...(current.cover || {})
                },
                introduction: {
                  ...(savedResearch.introduction || {}),
                  ...(current.introduction || {})
                },
                structure: {
                  ...(savedResearch.structure || {}),
                  ...(current.structure || {})
                },
                conclusion: {
                  ...(savedResearch.conclusion || {}),
                  ...(current.conclusion || {})
                },
                references: (current.references && current.references.length > 0)
                  ? current.references
                  : (savedResearch.references || []),
                toc: (current.toc && current.toc.length > 0)
                  ? current.toc
                  : (savedResearch.toc || []),
                topics: current.topics && current.topics.length ? current.topics : (savedResearch.topics || [])
              };
              researchRef.current = merged;
              return merged;
            });
            return researchRef.current;
          }
        }
      } catch (err) {
        console.error('Auto save error:', err);
      }
      return researchRef.current;
    };

    saveChainRef.current = saveChainRef.current.then(saveOperation, saveOperation);
    return saveChainRef.current;
  }, [navigate]);

  const handleGoToStep = useCallback((stepNumber) => {
    // 1. Immediately switch UI step without blocking or waiting
    setCurrentStep(stepNumber);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // 2. Persist step change to server & sync URL
    const targetId = researchRef.current?._id || researchRef.current?.id || idRef.current;
    if (targetId && targetId !== 'new' && targetId !== 'draft') {
      navigate(`/research/${targetId}/step/${stepNumber}`);
      handleSaveData({ currentStep: stepNumber });
    } else {
      handleSaveData({ currentStep: stepNumber });
    }
  }, [navigate, handleSaveData]);

  const handleNext = useCallback(() => {
    setCurrentStep((prev) => {
      const nextStep = Math.min(9, prev + 1);
      handleGoToStep(nextStep);
      return nextStep;
    });
  }, [handleGoToStep]);

  const handlePrev = useCallback(() => {
    setCurrentStep((prev) => {
      const prevStep = Math.max(1, prev - 1);
      handleGoToStep(prevStep);
      return prevStep;
    });
  }, [handleGoToStep]);

  const handleNavigateToPage = (pageNum) => {
    setTargetPageForPreview(pageNum);
    handleGoToStep(8);
  };

  // Error State View with Retry Option
  if (error) {
    return (
      <div className="max-w-md mx-auto py-20 px-4">
        <div className="bg-white rounded-2xl p-8 border border-red-200 shadow-sm text-center flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900 font-cairo">
              تعذر تحميل مشروع البحث
            </h2>
            <p className="text-sm text-slate-500 font-cairo leading-relaxed">
              {error}
            </p>
          </div>
          <div className="flex items-center gap-3 w-full pt-2">
            <button
              onClick={() => {
                creatingRef.current = false;
                initResearch();
              }}
              className="btn btn-primary flex-1 text-sm py-2.5 flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>إعادة المحاولة</span>
            </button>
            <Link
              to="/dashboard"
              className="btn btn-secondary flex-1 text-sm py-2.5 flex items-center justify-center gap-2"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>لوحة بحوثي</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="research-studio space-y-4 pb-16 w-full overflow-visible relative">
      {/* 9-Step Visual Stepper — Always Renders Immediately */}
      <Stepper
        currentStep={currentStep}
        onStepClick={handleGoToStep}
        maxUnlockedStep={9}
      />

      {/* Step Container View — Progressive Rendering */}
      <div className="studio-content max-w-6xl mx-auto px-2.5 sm:px-6 w-full">
        <header className="studio-heading no-print" dir="rtl">
          <div className="studio-heading-copy">
            <span className="studio-eyebrow">مساحة الباحث / رحلة الإنجاز</span>
            <h1>{STEPS.find((step) => step.number === currentStep)?.title}</h1>
            <p>من الفكرة الأولى إلى بحث جاهز للتسليم</p>
          </div>
          <div className="studio-chapter" aria-label={`المرحلة ${currentStep} من ${STEPS.length}`}>
            <strong>{String(currentStep).padStart(2, '0')}</strong>
            <span> / {String(STEPS.length).padStart(2, '0')}</span>
          </div>
        </header>
        {loading && !research ? (
          <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-teal-700" />
            <span className="text-slate-600 font-cairo text-sm font-medium">
              جاري تحميل بيانات البحث...
            </span>
          </div>
        ) : (
          <StepErrorBoundary key={currentStep}>
            {currentStep === 1 && (
              <Step1Cover
                research={research}
                onSave={handleSaveData}
                onNext={handleNext}
              />
            )}

            {currentStep === 2 && (
              <Step2Introduction
                research={research}
                onSave={handleSaveData}
                onNext={handleNext}
                onPrev={handlePrev}
                onRegisterShamelaHandler={registerShamelaStepHandler}
                onOpenShamela={openShamelaManual}
              />
            )}

            {currentStep === 3 && (
              <Step3StructureReview
                research={research}
                onSave={handleSaveData}
                onNext={handleNext}
                onPrev={handlePrev}
                onOpenShamela={openShamelaManual}
              />
            )}

            {currentStep === 4 && (
              <Step4TopicContent
                research={research}
                onSave={handleSaveData}
                onNext={handleNext}
                onPrev={handlePrev}
                onRegisterShamelaHandler={registerShamelaStepHandler}
                onOpenShamela={openShamelaManual}
              />
            )}

            {currentStep === 5 && (
              <Step6Conclusion
                research={research}
                onSave={handleSaveData}
                onNext={handleNext}
                onPrev={handlePrev}
                onRegisterShamelaHandler={registerShamelaStepHandler}
                onOpenShamela={openShamelaManual}
              />
            )}

            {currentStep === 6 && (
              <Step7References
                research={research}
                onSave={handleSaveData}
                onNext={handleNext}
                onPrev={handlePrev}
                onRegisterShamelaHandler={registerShamelaStepHandler}
                onOpenShamela={openShamelaManual}
              />
            )}

            {currentStep === 7 && (
              <Step8TOC
                research={research}
                onSave={handleSaveData}
                onNext={handleNext}
                onPrev={handlePrev}
                onNavigateToPage={handleNavigateToPage}
              />
            )}

            {currentStep === 8 && (
              <Step9Preview
                research={research}
                onSave={handleSaveData}
                onNext={handleNext}
                onPrev={handlePrev}
                targetPageNumber={targetPageForPreview}
              />
            )}

            {currentStep === 9 && (
              <Step10Export
                research={research}
                onPrev={handlePrev}
              />
            )}
          </StepErrorBoundary>
        )}
      </div>

      {/* Full Document AI Modal */}
      <AIDocumentModal
        isOpen={isAIModalOpen}
        onClose={() => setIsAIModalOpen(false)}
        researchId={research?._id || id}
        onApplied={(updatedResearch) => {
          setResearch(updatedResearch);
          handleGoToStep(9);
        }}
      />

      {/* Floating Pill Button: جلب وتعبئة من المكتبة الشاملة */}
      <button
        type="button"
        onClick={openShamelaManual}
        id="shamela-floating-trigger"
        aria-label="البحث في المكتبة الشاملة والتعبئة التلقائية"
        className="fixed bottom-4 right-3 sm:bottom-6 sm:right-6 z-40 max-w-[calc(100vw-1.5rem)] group flex items-center gap-2 sm:gap-2.5 px-3.5 py-2.5 sm:px-5 sm:py-3 bg-gradient-to-r from-emerald-800 via-teal-800 to-emerald-900 text-white rounded-full shadow-2xl hover:shadow-emerald-900/50 border border-emerald-400/40 hover:border-emerald-300 hover:scale-105 active:scale-95 transition-all duration-300 font-cairo cursor-pointer"
        title="📚 البحث في المكتبة الشاملة (mcp.shamela.ws) والتعبئة التلقائية"
      >
        <span className="relative flex h-3 w-3 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-400"></span>
        </span>
        <BookOpen className="w-5 h-5 text-amber-300 group-hover:rotate-12 transition-transform duration-300 flex-shrink-0" />
        <span className="hidden sm:inline text-sm font-bold tracking-wide">📚 المكتبة الشاملة (تعبئة فورية)</span>
        <span className="sm:hidden text-xs font-bold tracking-wide truncate">📚 المكتبة الشاملة</span>
      </button>

      {/* Shamela Assistant Modal */}
      <ShamelaAssistantModal
        isOpen={isShamelaModalOpen}
        onClose={() => setIsShamelaModalOpen(false)}
        activeContext={activeShamelaContext}
        onInsertDirectly={handleShamelaInsertDirectly}
      />
    </div>
  );
};

export default ResearchWizardPage;
