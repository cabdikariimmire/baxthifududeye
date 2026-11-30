import React, { useState, useEffect } from 'react';
import { Video, FileSearch, Sparkles, Play } from 'lucide-react';
import { useCMSContent } from '../../hooks/useCMSContent';
import api from '../../services/api';
import { isYouTubeUrl, getYouTubeEmbedUrl } from '../../utils/youtube';

const TutorialVideosSection = () => {
  const { content: videoContent, tField } = useCMSContent('video');
  const [publicSettings, setPublicSettings] = useState(null);

  useEffect(() => {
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
  }, []);

  // Video 1 Data Resolution
  const video1Url =
    publicSettings?.tutorialVideos?.video1?.videoUrl ||
    videoContent?.tutorialVideos?.video1?.videoUrl ||
    videoContent?.tutorialVideos?.mobile?.videoUrl ||
    videoContent?.mobileVideo?.url ||
    '';

  const video1Title =
    publicSettings?.tutorialVideos?.video1?.title ||
    tField(videoContent?.tutorialVideos?.video1?.title) ||
    'كيف تحصل على المعلومات';

  const video1Desc =
    publicSettings?.tutorialVideos?.video1?.description ||
    tField(videoContent?.tutorialVideos?.video1?.description) ||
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
    'كيف تستخدم المنصة لإنشاء البحث';

  const video2Desc =
    publicSettings?.tutorialVideos?.video2?.description ||
    tField(videoContent?.tutorialVideos?.video2?.description) ||
    'شرح طريقة استخدام المنصة وتحويل المعلومات التي تم جمعها إلى بحث أكاديمي.';

  const hasVideo1 = Boolean(video1Url && video1Url.trim() !== '');
  const hasVideo2 = Boolean(video2Url && video2Url.trim() !== '');

  // If neither video is uploaded, return null or keep hidden so the page remains clean
  if (!hasVideo1 && !hasVideo2) {
    return null;
  }

  return (
    <section id="how-it-works-videos" className="lp5-video-section font-cairo text-white" dir="rtl">
      <div className="lp5-container lp5-video-stack">
        {/* Section Header */}
        <div className="lp5-video-head">
          <div className="lp5-video-badge">
            <Video className="w-3.5 h-3.5 text-emerald-300" />
            <span>فيديوهات توضيحية</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
            شاهد كيف يعمل
          </h2>
          <p className="text-sm sm:text-base text-slate-300 font-tajawal leading-relaxed">
            تعرّف على كيفية تجهيز البيانات وإنشاء بحثك الأكاديمي المتكامل خطوة بخطوة من خلال الفيديوهات التالية.
          </p>
        </div>

        {/* Video Cards Grid */}
        <div className={`grid gap-6 sm:gap-8 ${hasVideo1 && hasVideo2 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 max-w-3xl mx-auto'}`}>
          {/* Video 1 Card */}
          {hasVideo1 && (
            <div className="lp5-video-card shadow-xl shadow-black/40 justify-between">
              <div className="lp5-video-card-body">
                {/* Responsive Video Player (16:9 Aspect Ratio with YouTube Embed Support) */}
                <div className="w-full rounded-2xl overflow-hidden bg-slate-950 shadow-inner flex items-center justify-center aspect-video">
                  {isYouTubeUrl(video1Url) ? (
                    <iframe
                      title={video1Title}
                      className="w-full h-full border-0"
                      src={getYouTubeEmbedUrl(video1Url)}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      controls
                      playsInline
                      className="w-full h-full object-contain rounded-2xl"
                      src={video1Url}
                    >
                      متصفحك لا يدعم تشغيل هذا الفيديو.
                    </video>
                  )}
                </div>

                <div className="lp5-video-meta">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="lp5-video-chip">
                      <FileSearch className="w-3.5 h-3.5" />
                      <span>الفيديو الأول</span>
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-white">
                      {video1Title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 font-tajawal leading-relaxed">
                    {video1Desc}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Video 2 Card */}
          {hasVideo2 && (
            <div className="lp5-video-card shadow-xl shadow-black/40 justify-between">
              <div className="lp5-video-card-body">
                {/* Responsive Video Player (16:9 Aspect Ratio with YouTube Embed Support) */}
                <div className="w-full rounded-2xl overflow-hidden bg-slate-950 shadow-inner flex items-center justify-center aspect-video">
                  {isYouTubeUrl(video2Url) ? (
                    <iframe
                      title={video2Title}
                      className="w-full h-full border-0"
                      src={getYouTubeEmbedUrl(video2Url)}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      controls
                      playsInline
                      className="w-full h-full object-contain rounded-2xl"
                      src={video2Url}
                    >
                      متصفحك لا يدعم تشغيل هذا الفيديو.
                    </video>
                  )}
                </div>

                <div className="lp5-video-meta">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="lp5-video-chip">
                      <FileSearch className="w-3.5 h-3.5" />
                      <span>الفيديو الثاني</span>
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-white">
                      {video2Title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 font-tajawal leading-relaxed">
                    {video2Desc}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default TutorialVideosSection;
