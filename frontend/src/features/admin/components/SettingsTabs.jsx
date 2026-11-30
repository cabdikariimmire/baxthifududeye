import React from 'react';
import { AlertTriangle, Bot, CreditCard, FileText, Image as ImageIcon, Palette, UserCog, Video } from 'lucide-react';
import { useAdminLang } from '../context/AdminLanguageContext';

/** Every settings section has its own page, grouped by purpose. */
export const SETTINGS_GROUPS = [
  {
    en: 'Money', ar: 'المالية',
    items: [{ id: 'payment', en: 'PDF payments', ar: 'دفع ملفات PDF', descEn: 'Wallet numbers and payment requests', descAr: 'أرقام المحافظ وطلبات الدفع', icon: CreditCard }]
  },
  {
    en: 'Website', ar: 'الموقع',
    items: [
      { id: 'branding', en: 'Identity', ar: 'الهوية', descEn: 'Name and logo', descAr: 'الاسم والشعار', icon: Palette },
      { id: 'videos', en: 'Tutorial videos', ar: 'فيديوهات الشرح', descEn: 'The "how it works" videos', descAr: 'فيديوهات "كيف تعمل"', icon: Video },
      { id: 'images', en: 'Images', ar: 'الصور', descEn: 'Upload and manage images', descAr: 'رفع الصور وإدارتها', icon: ImageIcon }
    ]
  },
  {
    en: 'Research', ar: 'البحث',
    items: [
      { id: 'templates', en: 'Research templates', ar: 'قوالب البحث', descEn: 'Formatting templates', descAr: 'قوالب التنسيق', icon: FileText },
      { id: 'knowledge', en: 'Assistant knowledge', ar: 'معرفة المساعد', descEn: 'What the assistant answers', descAr: 'إجابات المساعد', icon: Bot }
    ]
  },
  {
    en: 'System', ar: 'النظام',
    items: [
      { id: 'config', en: 'Registration & contact', ar: 'التسجيل والتواصل', descEn: 'New accounts and support details', descAr: 'الحسابات الجديدة وبيانات الدعم', icon: UserCog },
      { id: 'maintenance', en: 'Maintenance', ar: 'الصيانة', descEn: 'Close the site temporarily', descAr: 'إيقاف الموقع مؤقتاً', icon: AlertTriangle }
    ]
  }
];

const SettingsTabs = ({ activeTab, onTabChange, isMaintenanceActive }) => {
  const { isRtl } = useAdminLang();

  return (
    <nav className="flex lg:block gap-2 overflow-x-auto pb-2 lg:pb-0" dir={isRtl ? 'rtl' : 'ltr'}>
      {SETTINGS_GROUPS.map((group) => (
        <div key={group.en} className="contents lg:block lg:mb-5">
          <h2 className="hidden lg:block px-3 mb-2 text-xs font-extrabold text-slate-400">{isRtl ? group.ar : group.en}</h2>
          {group.items.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onTabChange(item.id)}
                className={`shrink-0 lg:w-full flex items-center gap-3 px-3 py-2.5 lg:mb-1 rounded-xl border text-start cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0F5C4F] border-[#0F5C4F] text-white'
                    : 'bg-white dark:bg-slate-900 lg:bg-transparent lg:dark:bg-transparent border-slate-200 dark:border-slate-800 lg:border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#ECD29A]' : 'text-slate-400'}`} />
                <span className="min-w-0">
                  <span className="block text-sm font-bold whitespace-nowrap">{isRtl ? item.ar : item.en}</span>
                  <span className={`hidden lg:block text-[11px] ${active ? 'text-teal-100' : 'text-slate-400'}`}>{isRtl ? item.descAr : item.descEn}</span>
                </span>
                {item.id === 'maintenance' && isMaintenanceActive && <span className="w-2 h-2 ms-auto rounded-full bg-amber-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
};

export default SettingsTabs;
