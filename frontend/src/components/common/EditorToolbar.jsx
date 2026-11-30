import React from 'react';
import { Undo2, Redo2, Bold } from 'lucide-react';

/**
 * Shared Editor Toolbar providing compact Undo, Redo, and Bold buttons.
 *
 * Designed to match the existing website design system and the reference mockup:
 * - Clear undo icon with tooltip "تراجع"
 * - Clear redo icon with tooltip "إعادة"
 * - Bold button with tooltip "عريض"
 * - Accessible aria-labels and keyboard focus rings
 * - Preserves textarea selection via onMouseDown preventDefault
 */
export const EditorToolbar = ({
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onBold,
  className = '',
  size = 'md',
  theme = 'light' // 'light' | 'bordered'
}) => {
  const sizeClasses =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg text-xs'
      : 'w-9 h-9 sm:w-10 sm:h-10 rounded-xl text-sm';

  const themeClasses =
    theme === 'bordered'
      ? 'border-2 border-slate-900 bg-white text-slate-900 hover:bg-slate-100'
      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-300';

  const baseBtnClass = `
    inline-flex items-center justify-center
    cursor-pointer transition-all duration-150
    shadow-2xs active:scale-95
    focus:outline-none focus:ring-2 focus:ring-teal-700/30
    disabled:opacity-30 disabled:cursor-not-allowed disabled:pointer-events-none disabled:shadow-none
    ${sizeClasses}
    ${themeClasses}
  `;

  return (
    <div
      className={`inline-flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100/70 border border-slate-200/80 ${className}`}
      dir="rtl"
      role="toolbar"
      aria-label="أدوات تحرير النص"
    >
      {/* Undo Button (تراجع) */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onUndo}
        disabled={!canUndo}
        title="تراجع"
        aria-label="تراجع"
        className={baseBtnClass}
      >
        <Undo2 className="w-4 h-4" />
      </button>

      {/* Redo Button (إعادة) */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onRedo}
        disabled={!canRedo}
        title="إعادة"
        aria-label="إعادة"
        className={baseBtnClass}
      >
        <Redo2 className="w-4 h-4" />
      </button>

      <div className="h-5 w-px bg-slate-300 mx-0.5" />

      {/* Bold Button (عريض) */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onBold}
        title="عريض"
        aria-label="عريض"
        className={baseBtnClass}
      >
        <Bold className="w-4 h-4 stroke-[2.5]" />
      </button>
    </div>
  );
};

export default EditorToolbar;
