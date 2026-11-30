import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Palette,
  FileText,
  Image as ImageIcon,
  Mail,
  SlidersHorizontal,
  AlertTriangle,
  Upload,
  Trash2,
  Copy,
  ExternalLink,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Server,
  Cpu,
  Database,
  GraduationCap,
  Sparkles,
  Eye,
  Phone,
  MapPin,
  Share2,
  Clock,
  Info,
  Settings,
  Youtube,
  Twitter,
  Instagram,
  Facebook,
  Video,
  VideoOff,
  Play,
  Home,
  Layers,
  Plus,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Link as LinkIcon
} from 'lucide-react';
import api from '../../../services/api';
import AdminHeader from '../components/AdminHeader';
import SettingsTabs from '../components/SettingsTabs';
import SettingsCard from '../components/SettingsCard';
import FormField from '../components/FormField';
import ConfirmationDialog from '../components/ConfirmationDialog';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import AdminKnowledgeSection from '../components/AdminKnowledgeSection';
import AdminTemplatesSection from '../components/AdminTemplatesSection';
import AdminPaymentSection from '../components/AdminPaymentSection';
import { defaultGalleryCards } from '../../../services/cmsDefaults';
import { useAdminLang } from '../context/AdminLanguageContext';
import { motion } from 'framer-motion';

const SettingsPage = () => {
  const { isRtl, lang, t } = useAdminLang();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'maintenance';

  // Loading & Action States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState(null);

  // Settings Data
  const [settings, setSettings] = useState(null);
  const [contentHome, setContentHome] = useState({});
  const [mediaList, setMediaList] = useState([]);
  const [galleryCards, setGalleryCards] = useState(defaultGalleryCards);
  const [savingCards, setSavingCards] = useState(false);
  const [uploadingCardIndex, setUploadingCardIndex] = useState(null);
  const [systemDiag, setSystemDiag] = useState(null);

  // Upload State
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [uploadingMaintenanceImage, setUploadingMaintenanceImage] = useState(false);

  // Media Delete Dialog State
  const [deleteMediaId, setDeleteMediaId] = useState(null);
  const [deleteMediaModalOpen, setDeleteMediaModalOpen] = useState(false);
  const [deletingMedia, setDeletingMedia] = useState(false);

  // Maintenance Toggle Dialog State
  const [maintenanceModalOpen, setMaintenanceModalOpen] = useState(false);
  const [targetMaintenanceState, setTargetMaintenanceState] = useState(false);
  const [maintenanceToggling, setMaintenanceToggling] = useState(false);

  // Maintenance Delete Image Dialog State
  const [deleteImageModalOpen, setDeleteImageModalOpen] = useState(false);

  // Maintenance Form State
  const [maintenanceTitle, setMaintenanceTitle] = useState('الموقع قيد الصيانة حالياً');
  const [maintenanceMessage, setMaintenanceMessage] = useState(
    'نحن نقوم بإجراء بعض التحديثات لتحسين تجربتك.\nسوف نعود قريباً، شكراً لصبركم.'
  );
  const [maintenanceImage, setMaintenanceImage] = useState('');

  // Tutorial Videos Form State
  const [video1Url, setVideo1Url] = useState('');
  const [video1Title, setVideo1Title] = useState('كيف تحصل على المعلومات');
  const [video1Desc, setVideo1Desc] = useState(
    'شرح طريقة الحصول على المعلومات وتجهيزها قبل البدء في إنشاء البحث.'
  );
  const [uploadingVideo1, setUploadingVideo1] = useState(false);

  const [video2Url, setVideo2Url] = useState('');
  const [video2Title, setVideo2Title] = useState('كيف تستخدم المنصة لإنشاء البحث');
  const [video2Desc, setVideo2Desc] = useState(
    'شرح طريقة استخدام المنصة وتحويل المعلومات التي تم جمعها إلى بحث أكاديمي.'
  );
  const [uploadingVideo2, setUploadingVideo2] = useState(false);

  // Tutorial Video Delete Dialog State
  const [deleteVideoTarget, setDeleteVideoTarget] = useState(null); // 'video1' | 'video2'
  const [deleteVideoModalOpen, setDeleteVideoModalOpen] = useState(false);

  // Notification Toast Helper
  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleTabChange = (tabId) => {
    setSearchParams({ tab: tabId });
  };

  // Fetch All Settings & Real System Diagnostics
  const fetchAllSettings = async () => {
    try {
      setLoading(true);
      const [settingsRes, contentRes, mediaRes, aiRes] = await Promise.all([
        api.get('/admin/settings'),
        api.get('/admin/content/home'),
        api.get('/admin/media'),
        api.get('/admin/ai-settings').catch(() => ({ data: null }))
      ]);

      if (settingsRes.data?.success) {
        const s = settingsRes.data.data.settings;
        setSettings(s);
        if (s.system?.maintenanceTitle) {
          setMaintenanceTitle(s.system.maintenanceTitle);
        }
        if (s.system?.maintenanceMessage) {
          setMaintenanceMessage(s.system.maintenanceMessage);
        }
        if (s.system?.maintenanceImage) {
          setMaintenanceImage(s.system.maintenanceImage);
        }
        if (s.tutorialVideos?.video1) {
          if (s.tutorialVideos.video1.videoUrl !== undefined) setVideo1Url(s.tutorialVideos.video1.videoUrl || '');
          if (s.tutorialVideos.video1.title) setVideo1Title(s.tutorialVideos.video1.title);
          if (s.tutorialVideos.video1.description) setVideo1Desc(s.tutorialVideos.video1.description);
        }
        if (s.tutorialVideos?.video2) {
          if (s.tutorialVideos.video2.videoUrl !== undefined) setVideo2Url(s.tutorialVideos.video2.videoUrl || '');
          if (s.tutorialVideos.video2.title) setVideo2Title(s.tutorialVideos.video2.title);
          if (s.tutorialVideos.video2.description) setVideo2Desc(s.tutorialVideos.video2.description);
        }
      }

      if (contentRes.data?.success) {
        setContentHome(contentRes.data.data.content || {});
      }

      if (mediaRes.data?.success) {
        setMediaList(mediaRes.data.data.media || []);
      }

      if (aiRes.data?.success) {
        setSystemDiag(aiRes.data.data);
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
      showNotification('error', err.friendlyMessage || 'تعذر تحميل الإعدادات من الخادم');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllSettings();
  }, []);


  // Reset platform settings to defaults
  const handleResetDefaults = () => {
    if (
      window.confirm(
        t(
          'Reset settings to platform defaults? This will populate recommended configurations.',
          'هل تريد استعادة إعدادات المنصة الافتراضية؟'
        )
      )
    ) {
      setSettings((prev) => ({
        ...prev,
        websiteName: 'Academic Research Assistant',
        websiteSubtitle: 'AI-Powered Academic Research Platform',
        websiteDescription:
          'A smart platform for creating, managing and analyzing academic research in Sharia, Law, Education and other fields.'
      }));
      setContentHome((prev) => ({
        ...prev,
        heroTitle: 'نصوص للواجهة الرئيسية',
        heroSubtitle:
          'التحكم بالعناوين والفقرات التقديمية في الصفحة الرئيسية للمنصة',
        ctaButtonText: 'الدعوة للإجراء والميزات',
        ctaButtonLink: '/get-started',
        showcaseCardsEnabled: true,
        ctaOpenNewTab: false
      }));
      showNotification(
        'success',
        t('Default settings loaded into the form', 'تم تحميل الإعدادات الافتراضية في النموذج')
      );
    }
  };

  // Save SoomarPay Support Settings
  const handleSaveSupportSettings = async (payload) => {
    const res = await api.put('/admin/settings', payload);
    if (res.data?.success) {
      setSettings(res.data.data.settings);
    }
    return res;
  };

  // Hero Showcase Cards Handlers
  const handleAddCard = () => {
    const newId = Date.now();
    setGalleryCards((prev) => [
      ...prev,
      {
        id: newId,
        src: '/images/hero-gallery/card-1.png',
        alt: 'بطاقة أكاديمية جديدة',
        tag: 'بطاقة جديدة'
      }
    ]);
  };

  const handleResetDefaultCards = () => {
    if (window.confirm('هل تريد استعادة البطاقات والصور الافتراضية؟')) {
      setGalleryCards(defaultGalleryCards);
    }
  };

  const handleMoveCard = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= galleryCards.length) return;
    const updated = [...galleryCards];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    setGalleryCards(updated);
  };

  const handleDeleteCard = (index) => {
    if (galleryCards.length <= 1) return;
    setGalleryCards((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateCard = (index, field, value) => {
    setGalleryCards((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleCardImageUpload = async (index, file) => {
    if (!file) return;
    setUploadingCardIndex(index);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/admin/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success) {
        const imageUrl = res.data.data.media?.url || res.data.data.url;
        handleUpdateCard(index, 'src', imageUrl);
        showNotification('success', 'تم رفع الصورة بنجاح وتحديث البطاقة');
      }
    } catch (err) {
      showNotification('error', 'فشل رفع الصورة للبطاقة');
    } finally {
      setUploadingCardIndex(null);
    }
  };

  const handleSaveCards = async () => {
    setSavingCards(true);
    try {
      const payload = {
        ...contentHome,
        galleryCards: galleryCards,
        hero: {
          ...(contentHome?.hero || {}),
          galleryCards: galleryCards
        }
      };
      const res = await api.put('/admin/content/home', payload);
      if (res.data?.success) {
        setContentHome(res.data.data.content || payload);
        showNotification('success', 'تم حفظ ونشر بطاقات الواجهة بنجاح');
      }
    } catch (err) {
      showNotification('error', 'فشل حفظ بطاقات الواجهة');
    } finally {
      setSavingCards(false);
    }
  };

  // Save General Site Settings, Maintenance Settings, or Tutorial Videos
  const handleSaveAll = async () => {
    setSaving(true);
    try {
      if (activeTab === 'videos') {
        const res = await api.put('/admin/settings', {
          ...settings,
          tutorialVideos: {
            video1: {
              videoUrl: video1Url,
              title: video1Title,
              description: video1Desc
            },
            video2: {
              videoUrl: video2Url,
              title: video2Title,
              description: video2Desc
            }
          }
        });
        if (res.data?.success) {
          setSettings(res.data.data.settings);
          showNotification('success', 'تم حفظ إعدادات ونصوص فيديوهات التعريف بنجاح');
        }
      } else if (activeTab === 'maintenance') {
        const res = await api.post('/admin/settings/maintenance', {
          enabled: settings?.system?.maintenanceMode || false,
          title: maintenanceTitle,
          message: maintenanceMessage,
          image: maintenanceImage
        });
        if (res.data?.success) {
          setSettings(res.data.data.settings);
          showNotification('success', 'تم حفظ إعدادات ونصوص صفحة الصيانة بنجاح');
        }
      } else if (activeTab === 'content') {
        const res = await api.put('/admin/content/home', {
          title: 'الصفحة الرئيسية',
          content: contentHome,
          publishNow: true
        });
        if (res.data?.success) {
          showNotification('success', 'تم حفظ ونشر محتوى الموقع بنجاح');
        }
      } else {
        const res = await api.put('/admin/settings', {
          ...settings,
          tutorialVideos: {
            video1: { videoUrl: video1Url, title: video1Title, description: video1Desc },
            video2: { videoUrl: video2Url, title: video2Title, description: video2Desc }
          }
        });
        if (res.data?.success) {
          setSettings(res.data.data.settings);
          showNotification('success', 'تم حفظ إعدادات الموقع بنجاح');
        }
      }
    } catch (err) {
      showNotification('error', err.friendlyMessage || 'فشل حفظ الإعدادات');
    } finally {
      setSaving(false);
    }
  };


  const renderHeroCardsManager = () => (
    <SettingsCard
      title="بطاقات شريط الصور المتحركة في الواجهة الرئيسية"
      description={`التحكم بكافة صور وعناوين البطاقات المتحركة أسفل واجهة الموقع الرئيسية (${galleryCards.length} بطاقة نشطة)`}
      icon={Layers}
      actions={
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleAddCard}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#E6F4F1] text-[#0F8F83] hover:bg-teal-100/80 border border-teal-200 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة بطاقة جديدة</span>
          </button>
          <button
            type="button"
            onClick={handleResetDefaultCards}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
            title="استعادة الصور والبطاقات الأكاديمية الافتراضية"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>استعادة الافتراضي</span>
          </button>
          <button
            type="button"
            onClick={() => handleSaveCards()}
            disabled={savingCards}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#0F8F83] text-white hover:bg-[#0c7369] transition-all shadow-xs cursor-pointer disabled:opacity-50"
          >
            {savingCards ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>حفظ ونشر البطاقات</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Live Marquee Preview Strip */}
        <div className="bg-[#FFF4EB] border border-[#E8BDA7]/60 rounded-2xl p-4 overflow-hidden space-y-2">
          <div className="flex items-center justify-between pb-1">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#0F8F83]" />
              <span className="text-xs font-bold text-slate-800">
                معاينة حية لشريط البطاقات المتحرك في الصفحة الرئيسية
              </span>
            </div>
            <span className="text-[11px] font-bold text-teal-700 bg-teal-50 border border-teal-200/60 px-2 py-0.5 rounded-md">
              حركة تلقائية مستمرة
            </span>
          </div>

          <div className="relative overflow-hidden w-full py-2 flex items-center">
            <div className="flex shrink-0 animate-marquee-track gap-3 pr-3">
              {galleryCards.map((card, idx) => (
                <div
                  key={`preview-t1-${card.id || idx}`}
                  className="relative overflow-hidden rounded-xl border border-slate-200 bg-white w-[190px] h-[86px] shrink-0 shadow-xs"
                >
                  <img
                    src={card.src}
                    alt={card.alt || 'بطاقة'}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = '/images/hero-gallery/card-1.png';
                    }}
                  />
                  <div className="pointer-events-none absolute top-0 inset-x-0 h-5 bg-gradient-to-b from-white/75 via-white/20 to-transparent backdrop-blur-[2px] rounded-t-xl" />
                  <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent">
                    <span className="text-white text-[10px] font-bold bg-black/45 backdrop-blur-md px-1.5 py-0.5 rounded border border-white/20 line-clamp-1">
                      {card.tag || `بطاقة ${idx + 1}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex shrink-0 animate-marquee-track gap-3 pr-3" aria-hidden="true">
              {galleryCards.map((card, idx) => (
                <div
                  key={`preview-t2-${card.id || idx}`}
                  className="relative overflow-hidden rounded-xl border border-slate-200 bg-white w-[190px] h-[86px] shrink-0 shadow-xs"
                >
                  <img
                    src={card.src}
                    alt={card.alt || 'بطاقة'}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = '/images/hero-gallery/card-1.png';
                    }}
                  />
                  <div className="pointer-events-none absolute top-0 inset-x-0 h-5 bg-gradient-to-b from-white/75 via-white/20 to-transparent backdrop-blur-[2px] rounded-t-xl" />
                  <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent">
                    <span className="text-white text-[10px] font-bold bg-black/45 backdrop-blur-md px-1.5 py-0.5 rounded border border-white/20 line-clamp-1">
                      {card.tag || `بطاقة ${idx + 1}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Cards List Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {galleryCards.map((card, idx) => (
            <div
              key={card.id || idx}
              className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs hover:border-teal-200 transition-all flex flex-col justify-between gap-3"
            >
              {/* Top row: Card #, Move controls, Delete */}
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#E6F4F1] text-[#0F8F83] text-xs font-black flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-bold text-slate-800 truncate max-w-[140px]">
                    {card.tag || `بطاقة رقم ${idx + 1}`}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMoveCard(idx, -1)}
                    disabled={idx === 0}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                    title="تحريك لأعلى"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveCard(idx, 1)}
                    disabled={idx === galleryCards.length - 1}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                    title="تحريك لأسفل"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCard(idx)}
                    disabled={galleryCards.length <= 1}
                    className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
                    title="حذف هذه البطاقة"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Middle row: Card Visual Thumbnail + Upload Image button */}
              <div className="flex flex-col sm:flex-row items-center gap-3.5">
                <div className="relative w-full sm:w-[170px] h-[78px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0 shadow-2xs group">
                  <img
                    src={card.src}
                    alt={card.alt || 'بطاقة'}
                    className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-300"
                    onError={(e) => {
                      e.target.src = '/images/hero-gallery/card-1.png';
                    }}
                  />
                  <div className="pointer-events-none absolute top-0 inset-x-0 h-4 bg-gradient-to-b from-white/75 via-white/20 to-transparent backdrop-blur-[2px] rounded-t-xl" />
                  <div className="absolute inset-x-0 bottom-0 p-1.5 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent">
                    <span className="text-white text-[9.5px] font-bold bg-black/50 backdrop-blur-md px-1.5 py-0.5 rounded border border-white/20 line-clamp-1">
                      {card.tag || 'بدون وسم'}
                    </span>
                  </div>
                </div>

                <div className="flex-1 w-full space-y-2">
                  <input
                    type="file"
                    id={`card-img-file-${idx}`}
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleCardImageUpload(idx, e.target.files[0]);
                        e.target.value = '';
                      }
                    }}
                    className="hidden"
                  />
                  <label
                    htmlFor={`card-img-file-${idx}`}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-[#E6F4F1] text-[#0F8F83] hover:bg-teal-100/80 border border-teal-200/80 cursor-pointer transition-colors shadow-2xs"
                  >
                    {uploadingCardIndex === idx ? (
                      <RefreshCw className="w-4 h-4 animate-spin text-[#0F8F83]" />
                    ) : (
                      <Upload className="w-4 h-4 text-[#0F8F83]" />
                    )}
                    <span>{uploadingCardIndex === idx ? 'جاري رفع الصورة...' : 'رفع صورة من جهازك'}</span>
                  </label>

                  {mediaList.length > 0 && (
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          handleUpdateCard(idx, 'src', e.target.value);
                        }
                      }}
                      value=""
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-tajawal text-slate-600 focus:outline-none focus:border-[#0F8F83]"
                    >
                      <option value="">أو اختر من مكتبة الوسائط...</option>
                      {mediaList.map((m) => (
                        <option key={m.id || m._id} value={m.url}>
                          {m.originalName || m.url}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Inputs: Image URL, Tag/Title, Alt Text */}
              <div className="space-y-2 pt-1 border-t border-slate-100">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    رابط الصورة (Image URL أو مسار محلي)
                  </label>
                  <input
                    type="text"
                    value={card.src || ''}
                    onChange={(e) => handleUpdateCard(idx, 'src', e.target.value)}
                    placeholder="/images/hero-gallery/... أو https://..."
                    className="w-full h-8.5 px-3 rounded-lg border border-slate-200 bg-white text-xs font-mono text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      وسم البطاقة (Tag)
                    </label>
                    <input
                      type="text"
                      value={card.tag || ''}
                      onChange={(e) => handleUpdateCard(idx, 'tag', e.target.value)}
                      placeholder="مثال: أبحاث ومراجع"
                      className="w-full h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      النص البديل (Alt text)
                    </label>
                    <input
                      type="text"
                      value={card.alt || ''}
                      onChange={(e) => handleUpdateCard(idx, 'alt', e.target.value)}
                      placeholder="وصف محتوى الصورة"
                      className="w-full h-8 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SettingsCard>
  );

  // Tutorial Video Upload Handler
  const handleVideoUpload = async (target, file) => {
    if (!file) return;

    if (file.size > 100 * 1024 * 1024) {
      showNotification('error', 'الحد الأقصى لحجم الفيديو هو 100 ميجابايت');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    if (target === 'video1') setUploadingVideo1(true);
    else setUploadingVideo2(true);

    try {
      const res = await api.post('/admin/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success && res.data.data?.media?.url) {
        const url = res.data.data.media.url;
        if (target === 'video1') {
          setVideo1Url(url);
        } else {
          setVideo2Url(url);
        }
        showNotification('success', 'تم رفع الفيديو بنجاح. اضغط "حفظ التغييرات" لتثبيت التحديث.');
      }
    } catch (err) {
      showNotification('error', err.friendlyMessage || 'فشل رفع ملف الفيديو');
    } finally {
      if (target === 'video1') setUploadingVideo1(false);
      else setUploadingVideo2(false);
    }
  };

  // Prompt Delete Tutorial Video
  const promptDeleteVideo = (target) => {
    setDeleteVideoTarget(target);
    setDeleteVideoModalOpen(true);
  };

  // Confirm Delete Tutorial Video
  const handleConfirmDeleteVideo = () => {
    if (deleteVideoTarget === 'video1') {
      setVideo1Url('');
    } else if (deleteVideoTarget === 'video2') {
      setVideo2Url('');
    }
    setDeleteVideoModalOpen(false);
    setDeleteVideoTarget(null);
    showNotification('success', 'تمت إزالة الفيديو. اضغط "حفظ التغييرات" لتثبيت التحديث.');
  };

  // Prompt Maintenance Modal
  const promptMaintenanceToggle = (desiredState) => {
    setTargetMaintenanceState(desiredState);
    setMaintenanceModalOpen(true);
  };

  // Confirm Maintenance Toggle
  const handleConfirmMaintenanceToggle = async () => {
    setMaintenanceToggling(true);
    try {
      const res = await api.post('/admin/settings/maintenance', {
        enabled: targetMaintenanceState,
        title: maintenanceTitle,
        message: maintenanceMessage,
        image: maintenanceImage
      });

      if (res.data?.success) {
        setSettings(res.data.data.settings);
        showNotification(
          'success',
          targetMaintenanceState
            ? 'تم تفعيل وضع الصيانة بنجاح. تظهر شاشة الصيانة للزوار بينما يستمر المشرفون بالإدارة.'
            : 'تم تعطيل وضع الصيانة واستعادة العمل الطبيعي للموقع العام.'
        );
        setMaintenanceModalOpen(false);
      }
    } catch (err) {
      showNotification('error', err.friendlyMessage || 'فشل تغيير حالة وضع الصيانة');
    } finally {
      setMaintenanceToggling(false);
    }
  };

  // Maintenance Image Upload
  const handleMaintenanceImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      showNotification('error', 'الحد الأقصى لحجم صورة الصيانة هو 2 ميجابايت');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploadingMaintenanceImage(true);
    try {
      const res = await api.post('/admin/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success && res.data.data?.media?.url) {
        const imgUrl = res.data.data.media.url;
        setMaintenanceImage(imgUrl);
        showNotification('success', 'تم رفع وتعيين صورة الصيانة بنجاح');
      }
    } catch (err) {
      showNotification('error', err.friendlyMessage || 'فشل رفع صورة الصيانة');
    } finally {
      setUploadingMaintenanceImage(false);
      e.target.value = '';
    }
  };

  // Confirm Delete Maintenance Image
  const handleConfirmDeleteMaintenanceImage = () => {
    setMaintenanceImage('');
    setDeleteImageModalOpen(false);
    showNotification('success', 'تمت إزالة صورة الصيانة');
  };

  // Upload General Media
  const handleMediaUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showNotification('error', 'الحد الأقصى لحجم الصورة هو 5 ميجابايت');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploadingMedia(true);
    try {
      const res = await api.post('/admin/media', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.success) {
        showNotification('success', 'تم رفع الصورة إلى مكتبة الوسائط بنجاح');
        fetchAllSettings();
      }
    } catch (err) {
      showNotification('error', err.friendlyMessage || 'فشل رفع الصورة');
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  // Prompt Delete Media
  const promptDeleteMedia = (id) => {
    setDeleteMediaId(id);
    setDeleteMediaModalOpen(true);
  };

  // Confirm Delete Media
  const handleConfirmDeleteMedia = async () => {
    if (!deleteMediaId) return;
    setDeletingMedia(true);
    try {
      const res = await api.delete(`/admin/media/${deleteMediaId}`);
      if (res.data?.success) {
        showNotification('success', 'تم حذف الصورة بنجاح');
        setDeleteMediaModalOpen(false);
        setDeleteMediaId(null);
        fetchAllSettings();
      }
    } catch (err) {
      showNotification('error', err.friendlyMessage || 'فشل حذف الصورة');
    } finally {
      setDeletingMedia(false);
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    showNotification('success', 'تم نسخ رابط الصورة إلى الحافظة');
  };

  const isMaintenanceActive = settings?.system?.maintenanceMode === true;

  if (loading) {
    return <LoadingState message="جاري إعداد وتحميل إعدادات المنصة..." fullPage />;
  }

  return (
    <div className="max-w-[1500px] w-full mx-auto space-y-6 sm:space-y-8 font-cairo" dir="rtl">
      {/* 1. Page Header with Gear Icon Badge & Primary Save Button */}
      <AdminHeader
        title="الإعدادات"
        subtitle="إدارة هوية المنصة والمحتوى والوسائط والنظام"
        badge={
          <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83] shrink-0">
            <Settings className="w-5 h-5" />
          </div>
        }
        actions={
          activeTab !== 'images' && activeTab !== 'knowledge' && (
            <button
              onClick={handleSaveAll}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F8F83] hover:bg-[#0d7b70] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#0F8F83]/20 disabled:opacity-50 cursor-pointer transition-all"
            >
              {saving ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>حفظ التغييرات</span>
            </button>
          )
        }
      />

      {/* Notification Toast */}
      {notification && (
        <div
          className={`p-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-3 shadow-md transition-all ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}


      {/* 2-Column SaaS Settings Layout: Sidebar on Left, Content on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-start">
        {/* Left Column: Vertical Sub-Sidebar Navigation */}
        <div className="lg:col-span-4 xl:col-span-3">
          <div className="lg:sticky lg:top-6">
            <SettingsTabs
              activeTab={activeTab}
              onTabChange={handleTabChange}
              isMaintenanceActive={isMaintenanceActive}
            />
          </div>
        </div>

        {/* Right Column: Tab Content Panel */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-6 min-w-0">

          {/* ========================================================
              TAB 0: General Settings (Matches User's UI Design)
              ======================================================== */}
          {activeTab === 'general' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* 1. General Settings Banner Card */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-xs relative overflow-hidden flex items-center justify-between">
                <div className="flex items-center gap-4 z-10">
                  <div className="w-12 h-12 rounded-2xl bg-[#E6F4F1] dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/60 flex items-center justify-center text-[#0F8F83] dark:text-teal-400 shrink-0 shadow-2xs">
                    <Settings className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                      {t('General Settings', 'الإعدادات العامة')}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      {t(
                        'Configure the core information and presentation of your platform.',
                        'تكوين المعلومات الأساسية وهوية المنصة الأكاديمية.'
                      )}
                    </p>
                  </div>
                </div>

                {/* Decorative Soft Wave Background */}
                <div
                  className="pointer-events-none absolute inset-y-0 end-0 w-1/2 opacity-25 dark:opacity-10"
                  aria-hidden="true"
                >
                  <svg
                    viewBox="0 0 400 120"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-full h-full object-cover"
                  >
                    <path
                      d="M0,40 C100,100 250,-20 400,60 L400,120 L0,120 Z"
                      fill="url(#wave-gradient)"
                    />
                    <defs>
                      <linearGradient id="wave-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#0F8F83" />
                        <stop offset="100%" stopColor="#14b8a6" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              </div>

              {/* 2. Platform Information Card */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="w-6 h-6 rounded-full bg-teal-50 dark:bg-teal-950/50 flex items-center justify-center text-[#0F8F83] shrink-0">
                    <Info className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">
                    {t('Platform Information', 'معلومات المنصة')}
                  </h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      {t('Platform Name', 'اسم المنصة')}{' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={settings?.websiteName || ''}
                      onChange={(e) =>
                        setSettings({ ...settings, websiteName: e.target.value })
                      }
                      placeholder="Academic Research Assistant"
                      className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      {t('Platform Tagline', 'شعار المنصة الترويجي')}
                    </label>
                    <input
                      type="text"
                      value={settings?.websiteSubtitle || ''}
                      onChange={(e) =>
                        setSettings({ ...settings, websiteSubtitle: e.target.value })
                      }
                      placeholder="AI-Powered Academic Research Platform"
                      className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      {t('Main Description', 'الوصف الرئيسي')}
                    </label>
                    <span className="text-[11px] font-mono text-slate-400">
                      {(settings?.websiteDescription || '').length} / 250
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={250}
                    value={
                      settings?.websiteDescription ||
                      'A smart platform for creating, managing and analyzing academic research in Sharia, Law, Education and other fields.'
                    }
                    onChange={(e) =>
                      setSettings({ ...settings, websiteDescription: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-tajawal leading-relaxed focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                  />
                </div>
              </div>

              {/* 3. Homepage Settings Card */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="w-6 h-6 rounded-full bg-teal-50 dark:bg-teal-950/50 flex items-center justify-center text-[#0F8F83] shrink-0">
                    <Home className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">
                    {t('Homepage Settings', 'إعدادات الواجهة الرئيسية')}
                  </h4>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    {t('Homepage Title', 'عنوان الواجهة الرئيسية')}
                  </label>
                  <input
                    type="text"
                    value={contentHome?.heroTitle || 'نصوص للواجهة الرئيسية'}
                    onChange={(e) =>
                      setContentHome({ ...contentHome, heroTitle: e.target.value })
                    }
                    className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    {t('Homepage Subtitle', 'العنوان الفرعي للواجهة')}
                  </label>
                  <textarea
                    rows={2}
                    value={
                      contentHome?.heroSubtitle ||
                      'التحكم بالعناوين والفقرات التقديمية في الصفحة الرئيسية للمنصة'
                    }
                    onChange={(e) =>
                      setContentHome({ ...contentHome, heroSubtitle: e.target.value })
                    }
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-tajawal leading-relaxed focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                  />
                </div>

                {/* Showcase Cards Toggle */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/40 flex items-center justify-center text-[#0F8F83] shrink-0">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white block">
                        {t('Showcase Cards', 'بطاقات شريط المعرض المتحرك')}
                      </span>
                      <span className="text-[11px] text-slate-400 block">
                        {t('Display feature cards on the homepage', 'عرض بطاقات الصور المتحركة أسفل الواجهة')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={contentHome?.showcaseCardsEnabled !== false}
                    onClick={() =>
                      setContentHome({
                        ...contentHome,
                        showcaseCardsEnabled: contentHome?.showcaseCardsEnabled === false
                      })
                    }
                    className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-200 ease-in-out cursor-pointer focus:outline-none shrink-0 ${
                      contentHome?.showcaseCardsEnabled !== false
                        ? 'bg-[#0F8F83]'
                        : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform duration-200 ease-in-out ${
                        contentHome?.showcaseCardsEnabled !== false
                          ? isRtl
                            ? '-translate-x-6'
                            : 'translate-x-6'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* 4. Quick Links Card */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-5">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div className="w-6 h-6 rounded-full bg-teal-50 dark:bg-teal-950/50 flex items-center justify-center text-[#0F8F83] shrink-0">
                    <LinkIcon className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">
                    {t('Quick Links', 'الروابط السريعة وأزرار الإجراء')}
                  </h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      {t('Call to Action Text', 'نص زر الدعوة للإجراء')}
                    </label>
                    <input
                      type="text"
                      value={contentHome?.ctaButtonText || 'الدعوة للإجراء والميزات'}
                      onChange={(e) =>
                        setContentHome({ ...contentHome, ctaButtonText: e.target.value })
                      }
                      className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                      {t('Action Link (URL)', 'رابط زر الدعوة للإجراء')}
                    </label>
                    <div className="relative">
                      <LinkIcon className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={contentHome?.ctaButtonLink || '/get-started'}
                        onChange={(e) =>
                          setContentHome({ ...contentHome, ctaButtonLink: e.target.value })
                        }
                        className="w-full h-11 ps-10 pe-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white block">
                      {t('Open in New Tab', 'فتح في تبويب جديد')}
                    </span>
                    <span className="text-[11px] text-slate-400 block">
                      {t('Open the link in a new browser tab', 'فتح الرابط في نافذة تصفح مستقلة')}
                    </span>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={contentHome?.ctaOpenNewTab === true}
                    onClick={() =>
                      setContentHome({
                        ...contentHome,
                        ctaOpenNewTab: !contentHome?.ctaOpenNewTab
                      })
                    }
                    className={`w-12 h-6 rounded-full p-0.5 transition-colors duration-200 ease-in-out cursor-pointer focus:outline-none shrink-0 ${
                      contentHome?.ctaOpenNewTab === true
                        ? 'bg-[#0F8F83]'
                        : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform duration-200 ease-in-out ${
                        contentHome?.ctaOpenNewTab === true
                          ? isRtl
                            ? '-translate-x-6'
                            : 'translate-x-6'
                          : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </motion.div>
          )}


          {/* ========================================================
              TAB 1: Payment & Pricing (SoomarPay)
              ======================================================== */}
          {activeTab === 'payment' && (
            <AdminPaymentSection
              settings={settings}
              onSave={handleSaveSupportSettings}
              showNotification={showNotification}
            />
          )}


          {/* ========================================================
              TAB 2: Branding & Identity
              ======================================================== */}
          {activeTab === 'branding' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-8">
            <SettingsCard
              title="معلومات المنصة"
              description="تحديد الاسم الرسمي للمنصة والوصف التعريفي المختصر"
              icon={Palette}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <FormField label="اسم المنصة" required>
                  <input
                    type="text"
                    value={settings?.websiteName || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, websiteName: e.target.value })
                    }
                    className="w-full h-11 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                  />
                </FormField>

                <FormField label="الوصف التقديمي">
                  <input
                    type="text"
                    value={settings?.websiteSubtitle || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, websiteSubtitle: e.target.value })
                    }
                    className="w-full h-11 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                  />
                </FormField>
              </div>
            </SettingsCard>

            <SettingsCard
              title="هوية المنصة"
              description="الشعار الرئيسي والأيقونة المصغرة للمتصفح"
              icon={Sparkles}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <FormField
                  label="الشعار (Logo URL)"
                  description="رابط الشعار أو اختياره من مكتبة الوسائط"
                >
                  <input
                    type="text"
                    value={settings?.logo || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, logo: e.target.value })
                    }
                    placeholder="https://... أو /uploads/logo.png"
                    className="w-full h-11 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                  />
                </FormField>

                <FormField
                  label="أيقونة الموقع (Favicon URL)"
                  description="الأيقونة التي تظهر في تبويب المتصفح"
                >
                  <input
                    type="text"
                    value={settings?.favicon || ''}
                    onChange={(e) =>
                      setSettings({ ...settings, favicon: e.target.value })
                    }
                    placeholder="/favicon.ico أو رابط أيقونة"
                    className="w-full h-11 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                  />
                </FormField>
              </div>
            </SettingsCard>

            <SettingsCard
              title="ألوان العلامة التجارية"
              description="تخصيص لوحة الألوان الأساسية للمنصة وظهورها البرمجي"
              icon={Palette}
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <FormField label="اللون الأساسي">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="color"
                      value={settings?.brand?.primaryColor || '#0F8F83'}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          brand: { ...settings.brand, primaryColor: e.target.value }
                        })
                      }
                      className="w-11 h-11 rounded-xl border border-slate-200 cursor-pointer p-0.5 shrink-0"
                    />
                    <input
                      type="text"
                      value={settings?.brand?.primaryColor || '#0F8F83'}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          brand: { ...settings.brand, primaryColor: e.target.value }
                        })
                      }
                      className="w-full h-11 px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-mono font-bold text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                    />
                  </div>
                </FormField>

                <FormField label="اللون الثانوي">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="color"
                      value={settings?.brand?.secondaryColor || '#0F2747'}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          brand: { ...settings.brand, secondaryColor: e.target.value }
                        })
                      }
                      className="w-11 h-11 rounded-xl border border-slate-200 cursor-pointer p-0.5 shrink-0"
                    />
                    <input
                      type="text"
                      value={settings?.brand?.secondaryColor || '#0F2747'}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          brand: { ...settings.brand, secondaryColor: e.target.value }
                        })
                      }
                      className="w-full h-11 px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-mono font-bold text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                    />
                  </div>
                </FormField>

                <FormField label="لون التمييز">
                  <div className="flex items-center gap-2.5">
                    <input
                      type="color"
                      value={settings?.brand?.accentColor || '#14B8A6'}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          brand: { ...settings.brand, accentColor: e.target.value }
                        })
                      }
                      className="w-11 h-11 rounded-xl border border-slate-200 cursor-pointer p-0.5 shrink-0"
                    />
                    <input
                      type="text"
                      value={settings?.brand?.accentColor || '#14B8A6'}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          brand: { ...settings.brand, accentColor: e.target.value }
                        })
                      }
                      className="w-full h-11 px-3 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-mono font-bold text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                    />
                  </div>
                </FormField>
              </div>
            </SettingsCard>
          </div>

          {/* Section 4: Live Identity Preview Card */}
          <div className="lg:col-span-4">
            <div className="sticky top-6">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#0F8F83]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      معاينة الهوية
                    </h3>
                  </div>
                  <span className="text-[10px] text-teal-700 bg-teal-50 border border-teal-100 px-2 py-0.5 rounded-full font-bold">
                    معاينة حية
                  </span>
                </div>

                <div
                  className="rounded-xl p-5 text-white shadow-sm"
                  style={{
                    backgroundColor: settings?.brand?.secondaryColor || '#0F2747'
                  }}
                >
                  <div className="flex items-center gap-3 mb-4">
                    {settings?.logo ? (
                      <img
                        src={settings.logo}
                        alt="Logo"
                        className="w-9 h-9 rounded-lg object-contain bg-white/10 p-1"
                      />
                    ) : (
                      <div
                        className="w-9 h-9 rounded-lg flex items-center justify-center font-black text-white text-base"
                        style={{
                          backgroundColor: settings?.brand?.primaryColor || '#0F8F83'
                        }}
                      >
                        ب
                      </div>
                    )}
                    <div>
                      <h4 className="font-bold text-sm tracking-tight">
                        {settings?.websiteName || 'مساعد البحث الأكاديمي'}
                      </h4>
                      <p className="text-[11px] text-slate-300 font-tajawal mt-0.5">
                        {settings?.websiteSubtitle || 'من الفكرة إلى البحث المتكامل'}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex justify-between items-center text-xs">
                    <span className="text-slate-300 font-tajawal">المنظومة الأكاديمية</span>
                    <span
                      className="px-3 py-1 rounded-lg text-xs font-bold text-white shadow-xs"
                      style={{
                        backgroundColor: settings?.brand?.primaryColor || '#0F8F83'
                      }}
                    >
                      ابدأ الآن
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
          )}


          {/* ========================================================
              TAB 3: Content & Media (Showcase Cards, Media Gallery, Videos, Texts)
              ======================================================== */}
          {['content', 'hero-cards', 'images', 'videos', 'hero-texts'].includes(activeTab) && (
            <div className="space-y-6">
              {/* Horizontal Sub-Pills Bar */}
              <div className="flex items-center gap-2 p-1.5 bg-slate-100/90 dark:bg-slate-800/90 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 overflow-x-auto scrollbar-none shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleTabChange('hero-cards')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                    (activeTab === 'hero-cards' || activeTab === 'content')
                      ? 'bg-[#0F8F83] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-700'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>{t('Showcase Cards', 'بطاقات العرض المتحركة')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('images')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === 'images'
                      ? 'bg-[#0F8F83] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-700'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>{t('Media Gallery', 'مكتبة الوسائط والصور')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('videos')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === 'videos'
                      ? 'bg-[#0F8F83] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-700'
                  }`}
                >
                  <Video className="w-4 h-4" />
                  <span>{t('Tutorial Videos', 'فيديوهات الشرح')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('hero-texts')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === 'hero-texts'
                      ? 'bg-[#0F8F83] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-700'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>{t('Homepage Texts', 'نصوص الواجهة')}</span>
                </button>
              </div>

              {/* Sub-tab 1: Showcase Cards (Default) */}
              {(activeTab === 'hero-cards' || activeTab === 'content') && renderHeroCardsManager()}

              {/* Sub-tab 2: Media Gallery */}
              {activeTab === 'images' && (
        <div className="space-y-8">
          <SettingsCard
            title="رفع وسائط وصور جديدة"
            description="رفع الشعارات والوسائط (PNG, JPG, WEBP, SVG بحجم أقصى 5 ميجابايت)"
            icon={ImageIcon}
          >
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 sm:p-10 text-center bg-slate-50/60 hover:bg-slate-50 hover:border-teal-300 transition-all">
              <input
                type="file"
                id="media-file-upload-lib"
                accept="image/*"
                onChange={handleMediaUpload}
                disabled={uploadingMedia}
                className="hidden"
              />
              <label
                htmlFor="media-file-upload-lib"
                className="cursor-pointer flex flex-col items-center justify-center space-y-3"
              >
                <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83] shadow-xs">
                  {uploadingMedia ? (
                    <RefreshCw className="w-6 h-6 animate-spin" />
                  ) : (
                    <Upload className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <span className="text-sm font-bold text-slate-800 block">
                    {uploadingMedia ? 'جاري رفع الملف...' : 'اضغط هنا لاختيار ملف من جهازك'}
                  </span>
                  <span className="text-xs text-slate-400 font-tajawal mt-1 block">
                    أو اسحب وأفلت الصورة داخل هذه المساحة
                  </span>
                </div>
              </label>
            </div>
          </SettingsCard>

          {/* Media Grid Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-1">
              <h3 className="text-sm font-bold text-slate-800">
                مكتبة الوسائط الحالية ({mediaList.length} ملف)
              </h3>
              <button
                onClick={fetchAllSettings}
                className="text-xs text-[#0F8F83] font-bold hover:underline flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>تحديث المكتبة</span>
              </button>
            </div>

            {mediaList.length === 0 ? (
              <EmptyState
                icon={ImageIcon}
                title="مكتبة الوسائط فارغة"
                description="لم يتم رفع أي صور أو وسائط حتى الآن. استخدم منطقة الرفع أعلاه لإضافة أول ملف."
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
                {mediaList.map((item) => (
                  <div
                    key={item._id}
                    className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-sm transition-all group flex flex-col justify-between"
                  >
                    <div className="aspect-square bg-slate-100 relative overflow-hidden flex items-center justify-center p-3">
                      <img
                        src={item.url}
                        alt={item.originalName || 'صورة'}
                        className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                      />
                    </div>

                    <div className="p-3.5 border-t border-slate-100 bg-white space-y-1.5">
                      <span className="text-xs font-bold text-slate-800 truncate block">
                        {item.originalName || 'صورة'}
                      </span>
                      <span className="text-[11px] text-slate-400 font-tajawal block">
                        {item.size ? `${Math.round(item.size / 1024)} كيلوبايت` : 'صورة'}
                      </span>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <button
                          onClick={() => copyToClipboard(item.url)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#0F8F83] hover:bg-teal-50 transition-colors cursor-pointer"
                          title="نسخ الرابط"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="معاينة في نافذة جديدة"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => promptDeleteMedia(item._id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="حذف الصورة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
              )}

              {/* Sub-tab 3: Tutorial Videos */}
              {activeTab === 'videos' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-start">
          {/* Card 1: Video 1 — كيف تحصل على المعلومات */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-7 shadow-xs space-y-5">
            {/* Card Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  الفيديو الأول
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 font-tajawal mt-0.5">
                  شرح كيفية الحصول على المعلومات وتجهيزها للبحث
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83] shrink-0">
                <Video className="w-5 h-5" />
              </div>
            </div>

            {/* Video 1 Preview (Preserves Natural Aspect Ratio — No Fixed Dimensions) */}
            <div className="w-full">
              {video1Url ? (
                <div className="w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200/80 shadow-inner flex items-center justify-center min-h-[220px] max-h-[380px]">
                  <video
                    controls
                    playsInline
                    className="w-full h-auto max-h-[380px] object-contain rounded-xl"
                    src={video1Url}
                  >
                    متصفحك لا يدعم تشغيل هذا الفيديو.
                  </video>
                </div>
              ) : (
                <div className="w-full min-h-[220px] rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-6 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83]">
                    <VideoOff className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">
                      لم يتم رفع فيديو بعد
                    </h4>
                    <p className="text-xs text-slate-400 font-tajawal mt-1">
                      MP4, WebM, MOV - بحد أقصى 100MB مع الحفاظ التلقائي على الأبعاد الأصلية
                    </p>
                  </div>
                  <label
                    htmlFor="upload-video-1"
                    className="px-5 py-2.5 rounded-xl bg-[#0F8F83] hover:bg-[#0c746a] text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-md cursor-pointer flex items-center gap-2 transition-all"
                  >
                    <Upload className="w-4 h-4" />
                    <span>رفع الفيديو</span>
                  </label>
                </div>
              )}
            </div>

            {/* Field 1: Video 1 Title */}
            <div className="space-y-1.5">
              <label className="text-xs sm:text-sm font-bold text-slate-800 block">
                عنوان الفيديو
              </label>
              <input
                type="text"
                value={video1Title}
                onChange={(e) => setVideo1Title(e.target.value)}
                placeholder="كيف تحصل على المعلومات"
                className="w-full h-11 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
              />
            </div>

            {/* Field 2: Video 1 Description */}
            <div className="space-y-1.5">
              <label className="text-xs sm:text-sm font-bold text-slate-800 block">
                وصف الفيديو
              </label>
              <textarea
                rows={3}
                value={video1Desc}
                onChange={(e) => setVideo1Desc(e.target.value)}
                placeholder="شرح طريقة الحصول على المعلومات وتجهيزها قبل البدء في إنشاء البحث."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 font-tajawal leading-relaxed focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
              />
            </div>

            {/* Action Buttons: Upload/Replace & Delete */}
            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
              <input
                type="file"
                id="upload-video-1"
                accept="video/mp4,video/webm,video/quicktime,video/*"
                onChange={(e) => {
                  handleVideoUpload('video1', e.target.files?.[0]);
                  e.target.value = '';
                }}
                disabled={uploadingVideo1}
                className="hidden"
              />
              <label
                htmlFor="upload-video-1"
                className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-teal-800 hover:border-teal-300 hover:bg-teal-50/50 text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-all shadow-xs"
              >
                {uploadingVideo1 ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-teal-600" />
                ) : (
                  <Upload className="w-4 h-4 text-teal-600" />
                )}
                <span>{uploadingVideo1 ? 'جاري الرفع...' : video1Url ? 'تغيير الفيديو' : 'رفع الفيديو'}</span>
              </label>

              <button
                type="button"
                onClick={() => promptDeleteVideo('video1')}
                disabled={!video1Url}
                className="px-4 py-2.5 rounded-xl border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-4 h-4 text-rose-500" />
                <span>حذف الفيديو</span>
              </button>
            </div>
          </div>

          {/* Card 2: Video 2 — كيف تستخدم المنصة لإنشاء البحث */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-7 shadow-xs space-y-5">
            {/* Card Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                  الفيديو الثاني
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 font-tajawal mt-0.5">
                  شرح كيفية استخدام المنصة بعد الحصول على المعلومات لإنشاء البحث
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83] shrink-0">
                <Video className="w-5 h-5" />
              </div>
            </div>

            {/* Video 2 Preview (Preserves Natural Aspect Ratio — No Fixed Dimensions) */}
            <div className="w-full">
              {video2Url ? (
                <div className="w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-200/80 shadow-inner flex items-center justify-center min-h-[220px] max-h-[380px]">
                  <video
                    controls
                    playsInline
                    className="w-full h-auto max-h-[380px] object-contain rounded-xl"
                    src={video2Url}
                  >
                    متصفحك لا يدعم تشغيل هذا الفيديو.
                  </video>
                </div>
              ) : (
                <div className="w-full min-h-[220px] rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-6 flex flex-col items-center justify-center text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83]">
                    <VideoOff className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">
                      لم يتم رفع فيديو بعد
                    </h4>
                    <p className="text-xs text-slate-400 font-tajawal mt-1">
                      MP4, WebM, MOV - بحد أقصى 100MB مع الحفاظ التلقائي على الأبعاد الأصلية
                    </p>
                  </div>
                  <label
                    htmlFor="upload-video-2"
                    className="px-5 py-2.5 rounded-xl bg-[#0F8F83] hover:bg-[#0c746a] text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-md cursor-pointer flex items-center gap-2 transition-all"
                  >
                    <Upload className="w-4 h-4" />
                    <span>رفع الفيديو</span>
                  </label>
                </div>
              )}
            </div>

            {/* Field 1: Video 2 Title */}
            <div className="space-y-1.5">
              <label className="text-xs sm:text-sm font-bold text-slate-800 block">
                عنوان الفيديو
              </label>
              <input
                type="text"
                value={video2Title}
                onChange={(e) => setVideo2Title(e.target.value)}
                placeholder="كيف تستخدم المنصة لإنشاء البحث"
                className="w-full h-11 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
              />
            </div>

            {/* Field 2: Video 2 Description */}
            <div className="space-y-1.5">
              <label className="text-xs sm:text-sm font-bold text-slate-800 block">
                وصف الفيديو
              </label>
              <textarea
                rows={3}
                value={video2Desc}
                onChange={(e) => setVideo2Desc(e.target.value)}
                placeholder="شرح طريقة استخدام المنصة وتحويل المعلومات التي تم جمعها إلى بحث أكاديمي."
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 font-tajawal leading-relaxed focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
              />
            </div>

            {/* Action Buttons: Upload/Replace & Delete */}
            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
              <input
                type="file"
                id="upload-video-2"
                accept="video/mp4,video/webm,video/quicktime,video/*"
                onChange={(e) => {
                  handleVideoUpload('video2', e.target.files?.[0]);
                  e.target.value = '';
                }}
                disabled={uploadingVideo2}
                className="hidden"
              />
              <label
                htmlFor="upload-video-2"
                className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-teal-800 hover:border-teal-300 hover:bg-teal-50/50 text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer transition-all shadow-xs"
              >
                {uploadingVideo2 ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-teal-600" />
                ) : (
                  <Upload className="w-4 h-4 text-teal-600" />
                )}
                <span>{uploadingVideo2 ? 'جاري الرفع...' : video2Url ? 'تغيير الفيديو' : 'رفع الفيديو'}</span>
              </label>

              <button
                type="button"
                onClick={() => promptDeleteVideo('video2')}
                disabled={!video2Url}
                className="px-4 py-2.5 rounded-xl border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-4 h-4 text-rose-500" />
                <span>حذف الفيديو</span>
              </button>
            </div>
          </div>
        </div>
              )}

              {/* Sub-tab 4: Homepage Texts */}
              {activeTab === 'hero-texts' && (
        <div className="space-y-8">
          <SettingsCard
            title="نصوص الواجهة الرئيسية"
            description="التحكم بالعناوين والفقرات التقديمية في الصفحة الترحيبية للمنصة"
            icon={FileText}
          >
            <div className="space-y-5">
              <FormField
                label="العنوان الرئيسي"
                description="العنوان الترحيبي الأبرز في واجهة الموقع العام"
              >
                <input
                  type="text"
                  value={contentHome?.heroTitle || ''}
                  onChange={(e) =>
                    setContentHome({ ...contentHome, heroTitle: e.target.value })
                  }
                  className="w-full h-11 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                />
              </FormField>

              <FormField
                label="الوصف الرئيسي"
                description="الفقرة التوضيحية أسفل العنوان الترحيبي"
              >
                <textarea
                  rows={3}
                  value={contentHome?.heroSubtitle || ''}
                  onChange={(e) =>
                    setContentHome({ ...contentHome, heroSubtitle: e.target.value })
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 font-tajawal leading-relaxed focus:outline-none focus:border-[#0F8F83]"
                />
              </FormField>
            </div>
          </SettingsCard>

          <SettingsCard
            title="الدعوة للإجراء والميزات"
            description="نصوص أزرار الإجراء السريع وروابطها المباشرة"
            icon={Sparkles}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <FormField label="نص زر الدعوة للإجراء">
                <input
                  type="text"
                  value={contentHome?.ctaButtonText || ''}
                  onChange={(e) =>
                    setContentHome({ ...contentHome, ctaButtonText: e.target.value })
                  }
                  className="w-full h-11 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                />
              </FormField>

              <FormField label="رابط زر الدعوة للإجراء">
                <input
                  type="text"
                  value={contentHome?.ctaButtonLink || ''}
                  onChange={(e) =>
                    setContentHome({ ...contentHome, ctaButtonLink: e.target.value })
                  }
                  className="w-full h-11 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                />
              </FormField>
            </div>
          </SettingsCard>
        </div>
              )}
            </div>
          )}


          {/* ========================================================
              TAB 4: AI & Templates (Research Templates & Knowledge Base)
              ======================================================== */}
          {['ai-templates', 'templates', 'knowledge'].includes(activeTab) && (
            <div className="space-y-6">
              {/* Horizontal Sub-Pills Bar */}
              <div className="flex items-center gap-2 p-1.5 bg-slate-100/90 dark:bg-slate-800/90 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 overflow-x-auto scrollbar-none shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleTabChange('templates')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                    (activeTab === 'templates' || activeTab === 'ai-templates')
                      ? 'bg-[#0F8F83] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-700'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>{t('Research Templates & Formatting', 'قوالب وتنسيقات الأبحاث')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('knowledge')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === 'knowledge'
                      ? 'bg-[#0F8F83] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-700'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{t('AI Knowledge Base', 'قاعدة معرفة المساعد')}</span>
                </button>
              </div>

              {/* Sub-tab 1: Research Templates (Default) */}
              {(activeTab === 'templates' || activeTab === 'ai-templates') && <AdminTemplatesSection />}

              {/* Sub-tab 2: AI Knowledge Base */}
              {activeTab === 'knowledge' && <AdminKnowledgeSection />}
            </div>
          )}


          {/* ========================================================
              TAB 5: System & Maintenance (Maintenance Mode, Registration, Contact)
              ======================================================== */}
          {['system', 'maintenance', 'config', 'contact'].includes(activeTab) && (
            <div className="space-y-6">
              {/* Horizontal Sub-Pills Bar */}
              <div className="flex items-center gap-2 p-1.5 bg-slate-100/90 dark:bg-slate-800/90 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 overflow-x-auto scrollbar-none shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleTabChange('maintenance')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                    (activeTab === 'maintenance' || activeTab === 'system')
                      ? 'bg-[#0F8F83] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-700'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>{t('Maintenance Mode', 'وضع الصيانة')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('config')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === 'config'
                      ? 'bg-[#0F8F83] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-700'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>{t('System & Registration', 'تكوين النظام والتسجيل')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleTabChange('contact')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                    activeTab === 'contact'
                      ? 'bg-[#0F8F83] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-700'
                  }`}
                >
                  <Mail className="w-4 h-4" />
                  <span>{t('Contact & Support Info', 'بيانات التواصل والدعم')}</span>
                </button>
              </div>

              {/* Sub-tab 1: Maintenance Mode (Default) */}
              {(activeTab === 'maintenance' || activeTab === 'system') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* ========================================================
              RIGHT COLUMN (~58% width): Maintenance Settings
              ======================================================== */}
          <div className="lg:col-span-7 space-y-6">
            {/* Card 1: Maintenance Status Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
              <div className="flex items-center justify-between pb-5 border-b border-slate-100 mb-5">
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    حالة وضع الصيانة
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 font-tajawal mt-0.5">
                    تفعيل أو إيقاف وضع الصيانة للموقع العام
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200/60 flex items-center justify-center text-amber-500 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              </div>

              {/* Status Toggle & Badge Row */}
              <div className="p-4 sm:p-5 rounded-2xl border border-slate-100 bg-white flex items-center justify-between gap-4">
                {/* Right: Orange Status Accent Badge */}
                <div className="bg-[#FFF8EE] border border-amber-200/60 rounded-xl p-3 min-w-[110px] text-center flex flex-col items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-amber-500 mb-1" />
                  <span className="text-xs font-bold text-amber-900 block leading-tight">
                    وضع الصيانة
                  </span>
                  <span className="text-xs font-medium text-amber-600 block mt-0.5">
                    {isMaintenanceActive ? 'مفعل' : 'غير مفعل'}
                  </span>
                </div>

                {/* Center: State Text */}
                <div className="flex-1 min-w-0 pr-2">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900">
                    وضع الصيانة {isMaintenanceActive ? 'مفعل حالياً' : 'غير مفعل'}
                  </h4>
                  <p className="text-xs text-slate-500 font-tajawal mt-0.5">
                    {isMaintenanceActive
                      ? 'الموقع العام غير متاح للزوار العاديين'
                      : 'الموقع العام متاح لكافة الباحثين والزوار بشكل طبيعي'}
                  </p>
                </div>

                {/* Left: Large Active ON/OFF Toggle */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={isMaintenanceActive}
                  onClick={() => promptMaintenanceToggle(!isMaintenanceActive)}
                  className={`w-14 h-8 rounded-full p-1 transition-colors duration-200 ease-in-out cursor-pointer focus:outline-none shrink-0 ${
                    isMaintenanceActive ? 'bg-[#0F8F83]' : 'bg-slate-200'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full bg-white shadow-sm transform transition-transform duration-200 ease-in-out ${
                      isMaintenanceActive ? '-translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Card 2: Admin Safety Information Card */}
            <div className="bg-[#EFF6FF] border border-blue-100 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-xl bg-blue-100/60 flex items-center justify-center text-blue-600 shrink-0 mt-0.5">
                <Info className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-blue-900">
                  ملاحظة مهمة
                </h4>
                <p className="text-xs text-blue-800/80 font-tajawal leading-relaxed">
                  المدراء (Super Admin, Admin) يمكنهم الدخول إلى لوحة الإدارة بشكل طبيعي أثناء تفعيل وضع الصيانة، بينما يتم حجب الوصول إلى الموقع العام عن الزوار والمستخدمين العاديين.
                </p>
              </div>
            </div>

            {/* Card 3: Maintenance Content Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-6">
              <div className="flex items-center justify-between pb-5 border-b border-slate-100">
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                    محتوى صفحة الصيانة
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 font-tajawal mt-0.5">
                    تخصيص عنوان ورسالة صفحة الصيانة التي تظهر للزوار
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83] shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
              </div>

              {/* Field 1: Maintenance Title */}
              <div>
                <label className="text-xs sm:text-sm font-bold text-slate-800 mb-2 block">
                  عنوان صفحة الصيانة
                </label>
                <input
                  type="text"
                  value={maintenanceTitle}
                  onChange={(e) => setMaintenanceTitle(e.target.value)}
                  className="w-full h-11 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-medium text-slate-900 focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                />
              </div>

              {/* Field 2: Maintenance Message */}
              <div>
                <label className="text-xs sm:text-sm font-bold text-slate-800 mb-2 block">
                  رسالة الصيانة
                </label>
                <textarea
                  rows={4}
                  value={maintenanceMessage}
                  onChange={(e) => setMaintenanceMessage(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 font-tajawal leading-relaxed focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                />
              </div>

              {/* Field 3: Maintenance Image Upload */}
              <div>
                <label className="text-xs sm:text-sm font-bold text-slate-800 mb-2.5 block">
                  صورة الصيانة (اختيارية)
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  {/* Left: Thumbnail Preview Box */}
                  <div className="sm:col-span-3">
                    <div className="h-24 rounded-xl border border-slate-200 bg-[#F1F6FF] flex items-center justify-center overflow-hidden relative">
                      {maintenanceImage ? (
                        <img
                          src={maintenanceImage}
                          alt="Maintenance Preview"
                          className="max-h-full max-w-full object-contain p-1.5"
                        />
                      ) : (
                        <div className="w-14 h-11 bg-gradient-to-b from-[#8FAADC] to-[#B3C7EA] rounded-lg shadow-sm p-1 flex flex-col relative">
                          <div className="flex gap-0.5 mb-1 px-0.5">
                            <span className="w-1 h-1 rounded-full bg-white/70" />
                            <span className="w-1 h-1 rounded-full bg-white/70" />
                            <span className="w-1 h-1 rounded-full bg-white/70" />
                          </div>
                          <div className="w-full flex-1 bg-white/40 rounded flex items-center justify-center">
                            <Settings className="w-5 h-5 text-white" />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Center: Dashed Upload Box */}
                  <div className="sm:col-span-6">
                    <input
                      type="file"
                      id="maintenance-image-file"
                      accept="image/*"
                      onChange={handleMaintenanceImageUpload}
                      disabled={uploadingMaintenanceImage}
                      className="hidden"
                    />
                    <label
                      htmlFor="maintenance-image-file"
                      className="h-24 border-2 border-dashed border-blue-200 hover:border-blue-400 bg-white rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer transition-colors text-center"
                    >
                      {uploadingMaintenanceImage ? (
                        <RefreshCw className="w-5 h-5 text-blue-500 animate-spin" />
                      ) : (
                        <Upload className="w-5 h-5 text-blue-500 mb-1" />
                      )}
                      <span className="text-xs sm:text-sm font-bold text-blue-600 block">
                        {uploadingMaintenanceImage ? 'جاري الرفع...' : 'تغيير الصورة'}
                      </span>
                      <span className="text-[11px] text-slate-400 font-tajawal block">
                        PNG, JPG, WEBP - بحد أقصى 2MB
                      </span>
                    </label>
                  </div>

                  {/* Right: Delete Button */}
                  <div className="sm:col-span-3 flex justify-center sm:justify-start">
                    <button
                      type="button"
                      onClick={() => setDeleteImageModalOpen(true)}
                      disabled={!maintenanceImage}
                      className="w-full h-24 rounded-xl border border-rose-200 bg-white text-rose-500 hover:bg-rose-50 font-bold text-xs sm:text-sm flex flex-col items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-5 h-5 text-rose-500" />
                      <span>حذف الصورة</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================
              LEFT COLUMN (~42% width): Maintenance Page Preview
              ======================================================== */}
          <div className="lg:col-span-5">
            <div className="sticky top-6">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
                {/* Preview Card Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                      معاينة صفحة الصيانة
                    </h3>
                    <p className="text-xs text-slate-500 font-tajawal mt-0.5">
                      هذا ما يراه الزوار العاديون عند تفعيل وضع الصيانة
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83] shrink-0">
                    <Eye className="w-5 h-5" />
                  </div>
                </div>

                {/* Realistic Browser Window Mockup */}
                <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-xs">
                  {/* Browser Window Header Bar with 3 Colored Dots */}
                  <div className="h-8 bg-slate-50 border-b border-slate-200/70 px-4 flex items-center justify-start gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  </div>

                  {/* Browser Page Viewport */}
                  <div className="p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-4 bg-white">
                    {/* Central Maintenance Illustration / Custom Image */}
                    <div className="relative flex items-center justify-center my-3">
                      {maintenanceImage ? (
                        <img
                          src={maintenanceImage}
                          alt="Maintenance Illustration"
                          className="max-h-28 object-contain rounded-xl"
                        />
                      ) : (
                        <div className="relative">
                          {/* Subtle background cloud element */}
                          <div className="absolute -inset-2 bg-blue-50/60 rounded-full blur-xs -z-10" />
                          <div className="w-28 h-20 bg-gradient-to-b from-[#8FAADC] to-[#B3C7EA] rounded-xl shadow-md p-1.5 flex flex-col relative">
                            <div className="flex gap-1 mb-1 px-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-white/70" />
                              <span className="w-1.5 h-1.5 rounded-full bg-white/70" />
                              <span className="w-1.5 h-1.5 rounded-full bg-white/70" />
                            </div>
                            <div className="w-full flex-1 bg-white/90 rounded-lg flex items-center justify-center shadow-inner">
                              <Settings className="w-9 h-9 text-[#8FAADC]" />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Centered Large Title */}
                    <h4 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                      {maintenanceTitle || 'الموقع قيد الصيانة حالياً'}
                    </h4>

                    {/* Centered Message */}
                    <p className="text-xs text-slate-600 font-tajawal max-w-xs leading-relaxed whitespace-pre-line">
                      {maintenanceMessage ||
                        'نحن نقوم بإجراء بعض التحديثات لتحسين تجربتك.\nسوف نعود قريباً، شكراً لصبركم.'}
                    </p>

                    {/* Reassurance Info Box */}
                    <div className="bg-[#EFF6FF] border border-blue-100 rounded-xl p-3.5 max-w-xs w-full text-center space-y-0.5">
                      <div className="flex items-center justify-center gap-1.5 text-blue-700 font-bold text-xs sm:text-sm">
                        <Clock className="w-4 h-4 text-blue-500 shrink-0" />
                        <span>نقدر دعمكم وثقتكم</span>
                      </div>
                      <p className="text-xs text-blue-600 font-tajawal">
                        سيكون الموقع متاحاً مرة أخرى قريباً
                      </p>
                    </div>

                    {/* Subtle Social Media Icons */}
                    <div className="pt-2 flex items-center justify-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors">
                        <Youtube className="w-3.5 h-3.5" />
                      </div>
                      <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors">
                        <Share2 className="w-3.5 h-3.5" />
                      </div>
                      <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors">
                        <Instagram className="w-3.5 h-3.5" />
                      </div>
                      <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:bg-slate-200 transition-colors">
                        <Facebook className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
              )}

              {/* Sub-tab 2: System Configuration & Registration */}
              {activeTab === 'config' && (
        <div className="space-y-8">
          <SettingsCard
            title="تكوين النظام والتسجيل"
            description="التحكم في تسجيل الحسابات الجديدة واللغة والنطاق الزمني"
            icon={SlidersHorizontal}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between p-5 rounded-xl border border-slate-200 bg-slate-50/60">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">
                    إتاحة تسجيل الباحثين الجدد
                  </h4>
                  <p className="text-xs text-slate-500 font-tajawal mt-1">
                    عند التعطيل، يُحجب تسجيل الحسابات الجديدة وتصبح المنصة متاحة فقط للمستخدمين الحاليين.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings?.system?.registrationEnabled !== false}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        system: {
                          ...settings.system,
                          registrationEnabled: e.target.checked
                        }
                      })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0F8F83]"></div>
                </label>
              </div>
            </div>
          </SettingsCard>
        </div>
              )}

              {/* Sub-tab 3: Contact & Support Info */}
              {activeTab === 'contact' && (
        <div className="space-y-8">
          <SettingsCard
            title="بيانات التواصل"
            description="معلومات الاتصال والدعم الفني المعتمدة في المنصة"
            icon={Mail}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <FormField label="البريد الإلكتروني للدعم الفني">
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    value={settings?.contact?.email || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        contact: { ...settings.contact, email: e.target.value }
                      })
                    }
                    className="w-full h-11 pr-11 pl-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                  />
                </div>
              </FormField>

              <FormField label="رقم الهاتف أو خدمة العملاء">
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={settings?.contact?.phone || ''}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        contact: { ...settings.contact, phone: e.target.value }
                      })
                    }
                    className="w-full h-11 pr-11 pl-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#0F8F83]"
                  />
                </div>
              </FormField>
            </div>
          </SettingsCard>
        </div>
              )}
            </div>
          )}

        </div>
      </div>


      {/* Delete Tutorial Video Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={deleteVideoModalOpen}
        onClose={() => {
          setDeleteVideoModalOpen(false);
          setDeleteVideoTarget(null);
        }}
        onConfirm={handleConfirmDeleteVideo}
        title="حذف الفيديو؟"
        message="هل أنت متأكد من حذف هذا الفيديو؟ لن يظهر في الصفحة الرئيسية بعد الحذف."
        confirmText="حذف الفيديو"
        cancelText="إلغاء"
        type="danger"
      />

      {/* Delete Maintenance Image Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={deleteImageModalOpen}
        onClose={() => setDeleteImageModalOpen(false)}
        onConfirm={handleConfirmDeleteMaintenanceImage}
        title="تأكيد حذف صورة الصيانة"
        message="هل أنت متأكد من رغبتك في إزالة صورة الصيانة؟ ستتم العودة إلى الأيقونة التلقائية في صفحة الصيانة."
        confirmText="حذف الصورة"
        cancelText="إلغاء"
        type="danger"
      />

      {/* Delete Media Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={deleteMediaModalOpen}
        onClose={() => {
          setDeleteMediaModalOpen(false);
          setDeleteMediaId(null);
        }}
        onConfirm={handleConfirmDeleteMedia}
        title="تأكيد حذف الصورة"
        message="هل أنت متأكد من رغبتك في حذف هذه الصورة نهائياً من مكتبة الوسائط؟ لا يمكن التراجع عن هذا الإجراء."
        confirmText="حذف نهائي"
        cancelText="إلغاء"
        type="danger"
        loading={deletingMedia}
      />

      {/* Maintenance Mode Toggle Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={maintenanceModalOpen}
        onClose={() => setMaintenanceModalOpen(false)}
        onConfirm={handleConfirmMaintenanceToggle}
        title={targetMaintenanceState ? 'تأكيد تفعيل وضع الصيانة' : 'تأكيد تعطيل وضع الصيانة'}
        message={
          targetMaintenanceState
            ? 'عند تفعيل وضع الصيانة، سيتلقى كافة الزوار العاديين شاشة الصيانة ويُمنعون مؤقتاً من تصفح المنصة. بصفتك مشرفاً، يمكنك دائماً الدخول للوحة الإدارة ومتابعة العمل.'
            : 'هل تريد إنهاء وضع الصيانة وإعادة إتاحة الموقع العام ولوحة الأبحاث لكافة الباحثين والزوار فوراً؟'
        }
        confirmText={targetMaintenanceState ? 'تفعيل وضع الصيانة' : 'إلغاء وضع الصيانة'}
        cancelText="تراجع"
        type={targetMaintenanceState ? 'warning' : 'primary'}
        loading={maintenanceToggling}
      />
    </div>
  );
};

export default SettingsPage;

