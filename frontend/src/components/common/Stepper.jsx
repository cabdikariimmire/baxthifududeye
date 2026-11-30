import React, { useEffect, useRef } from 'react';
import { Check, ChevronLeft, Sparkles } from 'lucide-react';

export const STEPS = [
  { number: 1, title: 'الغلاف', short: 'الغلاف' },
  { number: 2, title: 'المقدمة والخطة', short: 'المقدمة' },
  { number: 3, title: 'هيكلية البحث', short: 'الهيكلية' },
  { number: 4, title: 'محتوى المطالب', short: 'المطالب' },
  { number: 5, title: 'الخاتمة', short: 'الخاتمة' },
  { number: 6, title: 'المصادر والمراجع', short: 'المراجع' },
  { number: 7, title: 'فهرس الموضوعات', short: 'الفهرس' },
  { number: 8, title: 'معاينة البحث', short: 'المعاينة' },
  { number: 9, title: 'تصدير PDF', short: 'التصدير' }
];

const Stepper = ({ currentStep, onStepClick, maxUnlockedStep = 10 }) => {
  const progressPercent = Math.min(100, Math.round(((currentStep - 1) / (STEPS.length - 1)) * 100));
  const rootRef = useRef(null);

  // Keep the current step in view when the row is wider than the screen (phones).
  useEffect(() => {
    const active = rootRef.current?.querySelector('[aria-current="step"]');
    if (!active) return;
    const row = active.parentElement;
    const a = active.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    // Scroll only the row, never the page.
    row.scrollLeft += (a.left + a.width / 2) - (r.left + r.width / 2);
  }, [currentStep]);

  return (
    <div
      ref={rootRef}
      id="research-workflow-stepper"
      className="no-print bg-white/95 dark:bg-[#070D1A]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 shadow-xs sticky top-[75px] sm:top-[77px] z-40 w-full transition-all"
      style={{ top: 'var(--navbar-height, 75px)' }}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-start lg:justify-between overflow-x-auto gap-1.5 sm:gap-2 scrollbar-none w-full">
        {STEPS.map((step, idx) => {
          const isCompleted = step.number < currentStep;
          const isActive = step.number === currentStep;
          const isAccessible = step.number <= maxUnlockedStep;

          return (
            <React.Fragment key={step.number}>
              <button
                type="button"
                aria-current={isActive ? 'step' : undefined}
                data-completed={isCompleted}
                disabled={!isAccessible}
                onClick={() => isAccessible && onStepClick && onStepClick(step.number)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold font-cairo whitespace-nowrap transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md shadow-emerald-600/30 ring-2 ring-emerald-500/30 scale-102'
                    : isCompleted
                    ? 'bg-emerald-50/90 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/50 hover:bg-emerald-100/70'
                    : 'bg-slate-50 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                } ${!isAccessible ? 'opacity-40 cursor-not-allowed hover:bg-slate-50' : ''}`}
              >
                <span
                  className={`w-5 h-5 rounded-lg flex items-center justify-center text-xs font-black transition-colors ${
                    isActive
                      ? 'bg-white text-emerald-700'
                      : isCompleted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : step.number}
                </span>
                <span className="hidden sm:inline">{step.title}</span>
                <span className="inline sm:hidden">{step.short}</span>
              </button>

              {idx < STEPS.length - 1 && (
                <ChevronLeft className="w-3.5 h-3.5 text-slate-300 dark:text-slate-700 flex-shrink-0 hidden xl:block" />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Sleek Hairline Progress Indicator */}
      <div className="w-full h-0.5 bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-teal-500 via-emerald-400 to-teal-300 transition-all duration-500 ease-out"
          style={{ width: `${Math.max(5, progressPercent)}%` }}
        />
      </div>
    </div>
  );
};

export default Stepper;
