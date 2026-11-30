import React from 'react';
import { Type } from 'lucide-react';
import { RESEARCH_FONTS, DEFAULT_FONT_ID } from '../../utils/researchFonts';

/**
 * Clean Academic Research Font Selector
 * Allows selection of one of the four supported academic fonts:
 * 1. الخط الافتراضي للموقع (Amiri)
 * 2. Times New Roman
 * 3. Arial
 * 4. Simplified Arabic
 * 
 * Applies from 'المقدمة والخطة' onward and strictly excludes the Cover.
 */
const FontSelector = ({
  value = DEFAULT_FONT_ID,
  onChange,
  className = '',
  disabled = false,
  showDescription = true,
  showLabel = true,
  compact = false
}) => {
  const currentFontId = value || DEFAULT_FONT_ID;

  return (
    <div className={`${compact ? 'space-y-1' : 'space-y-2'} min-w-0 ${className}`} dir="rtl">
      {showLabel && (
        <label
          htmlFor="research-font-select"
          className={`font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 min-w-0 flex-nowrap ${compact ? 'text-xs mb-0.5' : 'text-xs'}`}
        >
          <Type className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
          <span className="truncate">نوع خط البحث الأكاديمي</span>
        </label>
      )}

      <select
        id="research-font-select"
        name="fontFamily"
        value={currentFontId}
        disabled={disabled}
        onChange={(e) => onChange && onChange(e.target.value)}
        className={`input-field font-bold text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-900 cursor-pointer w-full transition-all ${compact ? 'py-1.5 px-2.5 text-xs rounded-xl' : 'py-3 px-3 text-sm sm:text-base rounded-2xl'}`}
        style={{ direction: 'rtl' }}
      >
        {RESEARCH_FONTS.map((font) => (
          <option key={font.id} value={font.id}>
            {font.name} {font.isDefault ? '(الافتراضي)' : ''}
          </option>
        ))}
      </select>
    </div>
  );
};

export default FontSelector;
