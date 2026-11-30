import React, { useState, useEffect, useRef } from 'react';
import { Pencil, Check, RotateCcw, X } from 'lucide-react';

/**
 * EditableFieldLabel
 * 
 * Allows researchers to customize academic field titles/labels (e.g. changing
 * "إعداد الطالب / الباحث" to "إعداد الباحثة" or "المادة / المقرر" to "المساق")
 * while preserving the original default text out-of-the-box.
 */
const EditableFieldLabel = ({
  label,
  defaultLabel,
  onLabelChange,
  presets = [],
  className = '',
  required = false
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempLabel, setTempLabel] = useState(label || defaultLabel);
  const inputRef = useRef(null);

  const isCustomized = label && label.trim() !== defaultLabel.trim();

  useEffect(() => {
    setTempLabel(label || defaultLabel);
  }, [label, defaultLabel]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    const trimmed = tempLabel.trim();
    const finalVal = trimmed || defaultLabel;
    onLabelChange(finalVal);
    setIsEditing(false);
  };

  const handleReset = (e) => {
    e.stopPropagation();
    setTempLabel(defaultLabel);
    onLabelChange(defaultLabel);
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setTempLabel(label || defaultLabel);
      setIsEditing(false);
    }
  };

  const handlePresetSelect = (preset) => {
    setTempLabel(preset);
    onLabelChange(preset);
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="mb-2 p-2.5 bg-teal-50/70 border border-teal-300 rounded-lg shadow-xs space-y-2 animate-in fade-in duration-150">
        <div className="flex items-center justify-between text-xs text-teal-950 font-bold">
          <span className="flex items-center gap-1">
            <Pencil className="w-3 h-3 text-teal-700" />
            <span>تعديل تسمية الحقل:</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setTempLabel(label || defaultLabel);
              setIsEditing(false);
            }}
            className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition-colors"
            title="إلغاء"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={tempLabel}
            onChange={(e) => setTempLabel(e.target.value)}
            onKeyDown={handleKeyDown}
            className="input-field py-1 px-2.5 text-xs font-semibold bg-white border-teal-400 focus:border-teal-600 focus:ring-teal-500/20 flex-1"
            placeholder={defaultLabel}
          />
          <button
            type="button"
            onClick={handleSave}
            className="btn btn-primary py-1 px-2.5 text-xs flex items-center gap-1 shrink-0"
            title="حفظ التسمية"
          >
            <Check className="w-3.5 h-3.5" />
            <span>حفظ</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="btn btn-secondary py-1 px-2 text-xs text-slate-500 hover:text-slate-700 shrink-0"
            title="استعادة الافتراضي"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        {presets && presets.length > 0 && (
          <div className="pt-1 border-t border-teal-200/60">
            <div className="text-xs text-teal-800 font-bold mb-1">تسميات شائعة سريعة:</div>
            <div className="flex flex-wrap gap-1">
              {presets.map((preset) => {
                const isActive = (tempLabel || label) === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetSelect(preset)}
                    className={`text-xs px-2 py-0.5 rounded-md font-medium transition-colors ${
                      isActive
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'bg-white text-slate-700 border border-slate-200 hover:border-teal-400 hover:text-teal-900'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-between gap-1 mb-1.5 min-w-0 ${className}`}>
      <label
        onClick={() => setIsEditing(true)}
        className="mb-0 cursor-pointer flex items-center gap-1 group select-none min-w-0 text-[11px] sm:text-xs font-bold text-slate-600 flex-nowrap"
        title="انقر لتعديل هذه التسمية"
      >
        <span className={`truncate ${isCustomized ? 'text-teal-900 font-bold' : ''}`}>
          {label || defaultLabel}
        </span>
        {required && <span className="text-red-500 shrink-0">*</span>}
        {isCustomized && (
          <span className="hidden sm:inline text-xs font-semibold px-2 py-0.5 bg-teal-100 text-teal-800 rounded-full shrink-0">
            معدّل
          </span>
        )}
      </label>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="text-xs text-teal-600 hover:text-teal-800 flex items-center gap-1 px-1 sm:px-1.5 py-0.5 rounded hover:bg-teal-50 font-bold transition-colors cursor-pointer"
          title="تعديل تسمية هذا الحقل"
        >
          <Pencil className="w-3 h-3 shrink-0" />
          <span className="hidden sm:inline">تعديل</span>
        </button>

        {isCustomized && (
          <button
            type="button"
            onClick={handleReset}
            className="text-xs text-slate-400 hover:text-amber-700 p-0.5 rounded hover:bg-amber-50 transition-colors"
            title="استعادة التسمية الافتراضية"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

export default EditableFieldLabel;
