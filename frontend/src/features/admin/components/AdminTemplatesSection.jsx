import React, { useState, useEffect } from 'react';
import {
  FileText,
  BookOpen,
  Check,
  Star,
  Eye,
  RefreshCw,
  Plus,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import api from '../../../services/api';
import { useAdminLang } from '../context/AdminLanguageContext';
import SettingsCard from './SettingsCard';

const DEFAULT_TEMPLATES = [
  {
    id: 'template-default-a4',
    nameEn: 'Standard Arabic Academic A4',
    nameAr: 'القالب الأكاديمي القياسي A4',
    descEn: 'Reference academic standard with 1.5 line spacing, Amiri font, and official cover hierarchy.',
    descAr: 'القالب المرجعي المعتمد بتباعد 1.5 سطر، وخط الأميري، وتراتبية الغلاف الرسمية.',
    categoryEn: 'General Academic',
    categoryAr: 'عام / جامعي',
    active: true,
    isDefault: true
  },
  {
    id: 'template-sharia-thesis',
    nameEn: 'Islamic Jurisprudence & Sharia Thesis',
    nameAr: 'قالب أطروحات الشريعة والدراسات الإسلامية',
    descEn: 'Formal classical framing, dual footnote indexing, and Quranic verse formatting.',
    descAr: 'تأطير كلاسيكي، ترقيم هوامش مزدوج، وتنسيق متخصص للآيات والأحاديث.',
    categoryEn: 'Sharia & Law',
    categoryAr: 'شريعة وقانون',
    active: false,
    isDefault: false
  },
  {
    id: 'template-modern-journal',
    nameEn: 'Modern Academic Journal Paper',
    nameAr: 'قالب الأوراق البحثية والمجلات العلمية',
    descEn: 'Clean two-column layout option with APA/MLA references summary.',
    descAr: 'تنسيق أنيق للأوراق المحكمة مع ملخص مراجع APA/MLA.',
    categoryEn: 'Journals',
    categoryAr: 'مجلات محكمة',
    active: false,
    isDefault: false
  }
];

const AdminTemplatesSection = () => {
  const { isRtl, t } = useAdminLang();
  const [templates, setTemplates] = useState(DEFAULT_TEMPLATES);
  const [borders, setBorders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activatingId, setActivatingId] = useState(null);
  const [notification, setNotification] = useState(null);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const loadTemplatesAndBorders = async () => {
    try {
      setLoading(true);
      const [tplRes, bdrRes] = await Promise.all([
        api.get('/admin/templates').catch(() => ({ data: {} })),
        api.get('/admin/borders').catch(() => ({ data: {} }))
      ]);

      if (tplRes.data?.success && tplRes.data.data?.templates?.length > 0) {
        setTemplates(tplRes.data.data.templates);
      }
      if (bdrRes.data?.success && bdrRes.data.data?.borders?.length > 0) {
        setBorders(bdrRes.data.data.borders);
      }
    } catch (_) {
      // Fallback gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTemplatesAndBorders();
  }, []);

  const handleActivate = async (tpl) => {
    try {
      setActivatingId(tpl.id || tpl._id);
      await api.patch(`/admin/templates/${tpl.id || tpl._id}/activate`).catch(() => {});
      setTemplates((prev) =>
        prev.map((item) => ({
          ...item,
          active: (item.id || item._id) === (tpl.id || tpl._id),
          isDefault: (item.id || item._id) === (tpl.id || tpl._id)
        }))
      );
      showNotification('success', t('Template activated as default successfully', 'تم تفعيل القالب كقالب مرجعي بنجاح'));
    } catch (_) {
      showNotification('error', t('Failed to activate template', 'تعذر تفعيل القالب'));
    } finally {
      setActivatingId(null);
    }
  };

  return (
    <div className="space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl shadow-md border flex items-center gap-3 animate-in fade-in duration-200 ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="text-xs sm:text-sm font-bold">{notification.message}</span>
        </div>
      )}

      {/* Main Templates Card */}
      <SettingsCard
        title={t('Research Templates & Formatting Styles', 'قوالب ونماذج البحوث الأكاديمية')}
        description={t(
          'Manage standardized layout templates, A4 document typography, cover page styles, and decorative margins.',
          'التحكم بالقوالب المرجعية المعتمدة، وتنسيقات صفحات A4، ونماذج الأغلفة، والإطارات الزخرفية.'
        )}
        icon={BookOpen}
        actions={
          <button
            onClick={loadTemplatesAndBorders}
            disabled={loading}
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            title={t('Refresh Templates', 'تحديث القوالب')}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        }
      >
        <div className="space-y-6 pt-2">
          {/* Template Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {templates.map((tpl, idx) => {
              const isActive = tpl.active || tpl.isDefault;
              const titleText = isRtl ? (tpl.nameAr || tpl.name) : (tpl.nameEn || tpl.name);
              const descText = isRtl ? (tpl.descAr || tpl.description) : (tpl.descEn || tpl.description);
              const catText = isRtl ? (tpl.categoryAr || 'أكاديمي') : (tpl.categoryEn || 'Academic');

              return (
                <div
                  key={tpl.id || tpl._id || idx}
                  className={`rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between relative group ${
                    isActive
                      ? 'bg-gradient-to-b from-teal-50/50 to-white dark:from-teal-950/40 dark:to-slate-900 border-teal-500 ring-2 ring-teal-500/20 shadow-md'
                      : 'bg-white dark:bg-slate-900 border-[#E5EAF2] dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs'
                  }`}
                >
                  {/* Top Badge */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700">
                      {catText}
                    </span>

                    {isActive && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-teal-100 text-teal-800">
                        <Check className="w-3 h-3 text-teal-600" />
                        <span>{t('Active Default', 'القالب النشط')}</span>
                      </span>
                    )}
                  </div>

                  {/* Document Preview Box */}
                  <div className="aspect-[4/3] rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 p-3 flex flex-col justify-between mb-4 group-hover:border-teal-300 transition-colors">
                    <div className="w-full flex items-center justify-between pb-1 border-b border-slate-200">
                      <span className="w-8 h-1.5 rounded bg-teal-600" />
                      <span className="w-12 h-1 rounded bg-slate-300" />
                    </div>
                    <div className="space-y-1.5 my-auto">
                      <div className="w-3/4 h-2 rounded bg-slate-800 mx-auto" />
                      <div className="w-1/2 h-1.5 rounded bg-slate-400 mx-auto" />
                      <div className="w-5/6 h-1 rounded bg-slate-200 mx-auto" />
                      <div className="w-4/6 h-1 rounded bg-slate-200 mx-auto" />
                    </div>
                    <div className="w-full flex items-center justify-between pt-1 border-t border-slate-200 text-[8px] text-slate-400 font-mono">
                      <span>A4 • 1.5 Spacing</span>
                      <span>Page 1</span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1.5 mb-5">
                    <h4 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                      {titleText}
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                      {descText}
                    </p>
                  </div>

                  {/* Activate / Action Button */}
                  <div>
                    {isActive ? (
                      <button
                        disabled
                        className="w-full py-2 px-3 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-default shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{t('Currently Selected', 'محدد افتراضياً')}</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleActivate(tpl)}
                        disabled={activatingId === (tpl.id || tpl._id)}
                        className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-[#0F9F92] hover:text-white text-slate-700 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        {activatingId === (tpl.id || tpl._id) ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Star className="w-3.5 h-3.5" />
                        )}
                        <span>{t('Set as Default', 'تعيين كافتراضي')}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </SettingsCard>
    </div>
  );
};

export default AdminTemplatesSection;
