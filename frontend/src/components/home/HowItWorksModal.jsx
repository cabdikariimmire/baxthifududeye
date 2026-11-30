import React, { useState, useEffect } from 'react';
import {
  X,
  Play,
  ArrowRight,
  ArrowLeft,
  VideoOff,
  Video,
  FileSearch,
  Sparkles
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCMSContent } from '../../hooks/useCMSContent';
import api from '../../services/api';
import { isYouTubeUrl, getYouTubeEmbedUrl, getYouTubeThumbnail } from '../../utils/youtube';

const HowItWorksModal = ({ isOpen, onClose }) => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const BackIcon = isRtl ? ArrowRight : ArrowLeft;

  const { content: videoContent, tField } = useCMSContent('video');
  const [publicSettings, setPublicSettings] = useState(null);
  const [selectedTutorial, setSelectedTutorial] = useState(null);

  // Fetch live site settings to ensure real-time synchronization with admin updates
  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    api.get('/public/settings')
      .then((res) => {
        if (isMounted && res.data?.success && res.data.data) {
          setPublicSettings(res.data.data);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  // Handle ESC key and scroll lock
  useEffect(() => {
    if (!isOpen) {
      setSelectedTutorial(null);
      return;
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Header Title & Subtitle
  const modalTitle =
    tField(videoContent?.videoTitle) ||
    tField(videoContent?.title) ||
    'شاهد كيف يعمل';

  const modalSubtitle =
    tField(videoContent?.videoDescription) ||
    tField(videoContent?.subtitle) ||
    'تعرّف على خطوات استخدام المنصة خطوة بخطوة من خلال الفيديوهات التوضيحية التالية.';

  // Video 1 Data Resolution (Admin saved settings take precedence, with CMS defaults fallback)
  const video1Url =
    publicSettings?.tutorialVideos?.video1?.videoUrl ||
    videoContent?.tutorialVideos?.video1?.videoUrl ||
    videoContent?.tutorialVideos?.mobile?.videoUrl ||
    videoContent?.mobileVideo?.url ||
    '';

  const video1Title =
    publicSettings?.tutorialVideos?.video1?.title ||
    tField(videoContent?.tutorialVideos?.video1?.title) ||
    tField(videoContent?.tutorialVideos?.mobile?.title) ||
    'كيف تحصل على المعلومات';

  const video1Desc =
    publicSettings?.tutorialVideos?.video1?.description ||
    tField(videoContent?.tutorialVideos?.video1?.description) ||
    tField(videoContent?.tutorialVideos?.mobile?.description) ||
    'شرح طريقة الحصول على المعلومات وتجهيزها قبل البدء في إنشاء البحث.';

  // Video 2 Data Resolution
  const video2Url =
    publicSettings?.tutorialVideos?.video2?.videoUrl ||
    videoContent?.tutorialVideos?.video2?.videoUrl ||
    videoContent?.tutorialVideos?.desktop?.videoUrl ||
    videoContent?.desktopVideo?.url ||
    '';

  const video2Title =
    publicSettings?.tutorialVideos?.video2?.title ||
    tField(videoContent?.tutorialVideos?.video2?.title) ||
    tField(videoContent?.tutorialVideos?.desktop?.title) ||
    'كيف تستخدم المنصة لإنشاء البحث';

  const video2Desc =
    publicSettings?.tutorialVideos?.video2?.description ||
    tField(videoContent?.tutorialVideos?.video2?.description) ||
    tField(videoContent?.tutorialVideos?.desktop?.description) ||
    'شرح طريقة استخدام المنصة وتحويل المعلومات التي تم جمعها إلى بحث أكاديمي.';

  const hasVideo1 = Boolean(video1Url && video1Url.trim() !== '');
  const hasVideo2 = Boolean(video2Url && video2Url.trim() !== '');

  // Active Tutorial Data for Player View
  const activeTutorialData =
    selectedTutorial === 'video1'
      ? {
          title: video1Title,
          description: video1Desc,
          videoUrl: video1Url,
          badge: 'الفيديو الأول: تجهيز المعلومات'
        }
      : selectedTutorial === 'video2'
      ? {
          title: video2Title,
          description: video2Desc,
          videoUrl: video2Url,
          badge: 'الفيديو الثاني: إنشاء البحث'
        }
      : null;

  const totalAvailableVideos = (hasVideo1 ? 1 : 0) + (hasVideo2 ? 1 : 0);
  const noVideosAvailable = !hasVideo1 && !hasVideo2;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto font-cairo"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-modal-title"
      dir="rtl"
    >
      {/* Dark & Blurred Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity duration-200"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Centered Modal Window */}
      <div
        className={`relative w-full ${
          selectedTutorial
            ? 'max-w-4xl'
            : totalAvailableVideos === 1
            ? 'max-w-md'
            : 'max-w-3xl'
        } bg-white dark:bg-[#0B132B] text-slate-900 dark:text-slate-100 rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200/90 dark:border-slate-800 p-5 sm:p-7 text-start z-10 transform transition-all duration-200 my-auto max-h-[92vh] flex flex-col justify-between overflow-y-auto`}
      >
        {/* ==================================================== */}
        {/* VIEW 1: ACTIVE VIDEO PLAYER VIEW                     */}
        {/* ==================================================== */}
        {selectedTutorial && activeTutorialData ? (
          <div className="space-y-4">
            {/* Header with Back Button & Close */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <button
                type="button"
                onClick={() => setSelectedTutorial(null)}
                className="inline-flex items-center gap-2 text-slate-800 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400 transition-colors text-xs sm:text-sm font-bold px-2 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer group"
                title="العودة لاختيار الفيديو"
              >
                <div className="w-6 h-6 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center group-hover:bg-teal-100 transition-colors">
                  <BackIcon className="w-3.5 h-3.5" />
                </div>
                <span>{activeTutorialData.title}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-hidden cursor-pointer"
                aria-label={t('common.close', 'إغلاق')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video Player Container — Responsive 16:9 Aspect Ratio with In-Site Embedded Player */}
            <div className="w-full rounded-2xl overflow-hidden bg-slate-950 shadow-md aspect-video flex items-center justify-center">
              {isYouTubeUrl(activeTutorialData.videoUrl) ? (
                <iframe
                  title={activeTutorialData.title}
                  className="w-full h-full border-0"
                  src={getYouTubeEmbedUrl(activeTutorialData.videoUrl, { autoplay: true })}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <video
                  controls
                  autoPlay
                  playsInline
                  className="w-full h-full object-contain rounded-2xl"
                  src={activeTutorialData.videoUrl}
                >
                  متصفحك لا يدعم تشغيل هذا الفيديو مباشرة.
                </video>
              )}
            </div>

            {/* Video Title and Description */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-lg bg-teal-50 border border-teal-100 text-teal-800 text-xs font-bold">
                  {activeTutorialData.badge}
                </span>
                <h4 className="text-base sm:text-lg font-black text-slate-900">
                  {activeTutorialData.title}
                </h4>
              </div>
              {activeTutorialData.description && (
                <p className="text-xs sm:text-sm text-slate-600 font-tajawal leading-relaxed whitespace-pre-line">
                  {activeTutorialData.description}
                </p>
              )}
            </div>
          </div>
        ) : (
          /* ==================================================== */
          /* VIEW 2: TUTORIAL SELECTION VIEW                      */
          /* ==================================================== */
          <div>
            {/* Top Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 end-4 sm:top-6 sm:end-6 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors focus:outline-hidden cursor-pointer"
              aria-label={t('common.close', 'إغلاق')}
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Title & Subtitle */}
            <div className="text-center space-y-1.5 mb-6 pt-1 pe-6 ps-6">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200/70 text-teal-800 text-xs font-semibold">
                <Video className="w-3.5 h-3.5 text-teal-600" />
                <span>فيديوهات توضيحية</span>
              </div>
              <h3
                id="video-modal-title"
                className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight"
              >
                {modalTitle}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed font-tajawal">
                {modalSubtitle}
              </p>
            </div>

            {/* Video Cards Grid or Empty State */}
            {noVideosAvailable ? (
              <div className="py-12 px-4 text-center flex flex-col items-center justify-center space-y-3 bg-slate-50/70 rounded-2xl border border-slate-200/70 my-2">
                <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center border border-teal-100">
                  <VideoOff className="w-6 h-6 text-teal-600" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-800">
                    لم يتم رفع فيديوهات تعريف بعد
                  </h4>
                  <p className="text-xs text-slate-400 font-tajawal">
                    يمكن للمشرف رفع فيديوهات الشرح من خلال لوحة التحكم &gt; الإعدادات &gt; فيديوهات التعريف.
                  </p>
                </div>
              </div>
            ) : (
              <div
                className={`grid gap-2.5 sm:gap-6 ${
                  totalAvailableVideos === 2
                    ? 'grid-cols-2'
                    : 'grid-cols-1'
                }`}
              >
                {/* 1. Video 1 Card: كيف تحصل على المعلومات */}
                {hasVideo1 && (
                  <div
                    onClick={() => setSelectedTutorial('video1')}
                    className="group flex flex-col justify-between rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md hover:border-teal-300 transition-all duration-200 overflow-hidden cursor-pointer p-2.5 sm:p-5 space-y-2.5 sm:space-y-4 min-w-0"
                  >
                    {/* Visual Player Banner */}
                    <div className="relative w-full aspect-video bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center border border-slate-200/80">
                      {isYouTubeUrl(video1Url) ? (
                        <img
                          src={getYouTubeThumbnail(video1Url)}
                          alt={video1Title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <video
                          className="w-full h-auto max-h-[220px] object-contain pointer-events-none opacity-80"
                          src={video1Url}
                          preload="metadata"
                        />
                      )}
                      <div className="absolute inset-0 bg-slate-950/30 flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-teal-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:bg-teal-500 transition-all">
                          <Play className="w-5 h-5 fill-white ms-0.5" />
                        </div>
                      </div>
                      <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-xs text-white text-xs font-bold flex items-center gap-1.5 border border-white/10">
                        <FileSearch className="w-3.5 h-3.5 text-teal-300" />
                        <span>الفيديو الأول</span>
                      </div>
                    </div>

                    {/* Card Content & Watch Button */}
                    <div className="space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <h4 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-teal-700 transition-colors">
                          {video1Title}
                        </h4>
                        <p className="text-xs text-slate-500 font-tajawal leading-relaxed line-clamp-2">
                          {video1Desc}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTutorial('video1');
                        }}
                        className="w-full py-2.5 rounded-xl bg-teal-50 hover:bg-teal-700 hover:text-white text-teal-800 text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer border border-teal-100"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>مشاهدة الفيديو</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. Video 2 Card: كيف تستخدم المنصة لإنشاء البحث */}
                {hasVideo2 && (
                  <div
                    onClick={() => setSelectedTutorial('video2')}
                    className="group flex flex-col justify-between rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md hover:border-teal-300 transition-all duration-200 overflow-hidden cursor-pointer p-2.5 sm:p-5 space-y-2.5 sm:space-y-4 min-w-0"
                  >
                    {/* Visual Player Banner */}
                    <div className="relative w-full aspect-video bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center border border-slate-200/80">
                      {isYouTubeUrl(video2Url) ? (
                        <img
                          src={getYouTubeThumbnail(video2Url)}
                          alt={video2Title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <video
                          className="w-full h-auto max-h-[220px] object-contain pointer-events-none opacity-80"
                          src={video2Url}
                          preload="metadata"
                        />
                      )}
                      <div className="absolute inset-0 bg-slate-950/30 flex items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-teal-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 group-hover:bg-teal-500 transition-all">
                          <Play className="w-5 h-5 fill-white ms-0.5" />
                        </div>
                      </div>
                      <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-xs text-white text-xs font-bold flex items-center gap-1.5 border border-white/10">
                        <Sparkles className="w-3.5 h-3.5 text-teal-300" />
                        <span>الفيديو الثاني</span>
                      </div>
                    </div>

                    {/* Card Content & Watch Button */}
                    <div className="space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <h4 className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-teal-700 transition-colors">
                          {video2Title}
                        </h4>
                        <p className="text-xs text-slate-500 font-tajawal leading-relaxed line-clamp-2">
                          {video2Desc}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTutorial('video2');
                        }}
                        className="w-full py-2.5 rounded-xl bg-teal-50 hover:bg-teal-700 hover:text-white text-teal-800 text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer border border-teal-100"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>مشاهدة الفيديو</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default HowItWorksModal;
