import React from 'react';
import {
  Palette,
  FileText,
  Image as ImageIcon,
  Mail,
  SlidersHorizontal,
  AlertTriangle,
  Video,
  Sparkles
} from 'lucide-react';

export const SETTINGS_TABS = [
  { id: 'branding', label: 'الهوية والعلامة التجارية', icon: Palette },
  { id: 'content', label: 'محتوى الموقع', icon: FileText },
  { id: 'images', label: 'إدارة الصور والوسائط', icon: ImageIcon },
  { id: 'contact', label: 'التواصل والتنبيهات', icon: Mail },
  { id: 'system', label: 'إعدادات النظام', icon: SlidersHorizontal },
  { id: 'maintenance', label: 'وضع الصيانة', icon: AlertTriangle },
  { id: 'videos', label: 'فيديوهات التعريف', icon: Video },
  { id: 'knowledge', label: 'قاعدة معرفة المساعد', icon: Sparkles }
];

const SettingsTabs = ({ activeTab, onTabChange, isMaintenanceActive = false }) => {
  return (
    <div className="w-full font-cairo mb-8" dir="rtl">
      {/* Horizontal Tabs: Each tab is a rounded card */}
      <div className="flex items-center gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center gap-2.5 px-4 sm:px-5 py-3 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold transition-all duration-150 shrink-0 cursor-pointer select-none shadow-xs ${
                isActive
                  ? 'bg-[#E6F4F1] border border-[#0F8F83] text-[#0F8F83] font-black'
                  : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <Icon
                className={`w-4 h-4 sm:w-4.5 sm:h-4.5 shrink-0 ${
                  isActive ? 'text-[#0F8F83]' : 'text-slate-500'
                }`}
              />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SettingsTabs;
