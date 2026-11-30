import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { setAppLanguage } from '../../i18n';

const LanguageSwitcher = ({ isDark = false, compact = false }) => {
  const { i18n, t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const languages = [
    {
      code: 'ar',
      label: 'العربية',
      subtitle: 'Arabic (العربية)',
      badge: 'ع',
      dir: 'rtl'
    },
    {
      code: 'en',
      label: 'English',
      subtitle: 'English (US)',
      badge: 'EN',
      dir: 'ltr'
    }
  ];

  const currentLang = languages.find((l) => l.code === (i18n.language === 'en' ? 'en' : 'ar')) || languages[0];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (code) => {
    setAppLanguage(code);
    setIsOpen(false);
  };

  return (
    <div className="relative select-none" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center ${compact ? 'gap-1 sm:gap-2 px-2 sm:px-3 py-1.5' : 'gap-2 px-3 py-1.5'} rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs group ${
          isDark
            ? 'text-slate-100 bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 hover:border-teal-400/50'
            : 'text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200/80 hover:border-slate-300'
        }`}
        aria-expanded={isOpen}
        aria-label="Select Language"
      >
        <div className="w-5 h-5 rounded-md bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center font-black text-[10px]">
          {currentLang.badge}
        </div>
        <span className={`${compact ? 'hidden sm:inline' : ''} font-bold tracking-tight`}>{currentLang.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-teal-600' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute end-0 mt-2 w-48 max-w-[calc(100vw-1.5rem)] rounded-2xl shadow-2xl p-1.5 z-50 border transition-all animate-in fade-in zoom-in-95 duration-150 ${
            isDark
              ? 'bg-[#0B132B] border-slate-800 text-white shadow-black/80'
              : 'bg-white border-slate-200/90 text-slate-900 shadow-slate-900/10'
          }`}
        >
          <div className="px-2.5 py-1.5 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/80 mb-1">
            {currentLang.code === 'ar' ? 'اختر لغة العرض' : 'Select Language'}
          </div>

          <div className="space-y-1">
            {languages.map((item) => {
              const isSelected = currentLang.code === item.code;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleSelect(item.code)}
                  className={`w-full flex items-center justify-between p-2 rounded-xl text-xs transition-all cursor-pointer ${
                    isSelected
                      ? isDark
                        ? 'bg-teal-950/70 text-teal-300 font-bold border border-teal-800/50'
                        : 'bg-teal-50 text-teal-900 font-bold border border-teal-200/60'
                      : isDark
                      ? 'text-slate-300 hover:bg-slate-800/60 hover:text-white font-medium'
                      : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0 ${
                        isSelected
                          ? 'bg-[#0F8F83] text-white shadow-xs'
                          : isDark
                          ? 'bg-slate-800 text-slate-400'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.badge}
                    </span>
                    <div className="text-left rtl:text-right">
                      <p className="font-bold leading-tight">{item.label}</p>
                      <p className="text-[10px] text-slate-400 font-normal">{item.subtitle}</p>
                    </div>
                  </div>

                  {isSelected && (
                    <Check className="w-4 h-4 text-[#0F8F83] dark:text-teal-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default LanguageSwitcher;
