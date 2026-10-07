import React, { useState, useEffect } from 'react';
import { Video, FileSearch, Sparkles, Play } from 'lucide-react';
import { useCMSContent } from '../../hooks/useCMSContent';
import api from '../../services/api';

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
    <section id="how-it-works-videos" className="py-16 sm:py-24 bg-slate-50/60 border-y border-slate-200/70 font-cairo" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 border border-teal-200/70 text-teal-800 text-xs font-semibold shadow-2xs">
            <Video className="w-3.5 h-3.5 text-teal-600" />
            <span>فيديوهات توضيحية</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
            شاهد كيف يعمل
          </h2>
          <p className="text-sm sm:text-base text-slate-600 font-tajawal leading-relaxed">
            تعرّف على كيفية تجهيز البيانات وإنشاء بحثك الأكاديمي المتكامل خطوة بخطوة من خلال الفيديوهات التالية.
          </p>
        </div>

        {/* Video Cards Grid */}
        <div className={`grid gap-6 sm:gap-8 ${hasVideo1 && hasVideo2 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 max-w-3xl mx-auto'}`}>
          {/* Video 1 Card */}
          {hasVideo1 && (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow p-6 sm:p-7 space-y-5 flex flex-col justify-between">
              <div className="space-y-4">
                {/* Responsive Video Player (Preserving Natural Aspect Ratio — No Fixed Dimensions) */}
                <div className="w-full rounded-2xl overflow-hidden bg-slate-950 shadow-inner flex items-center justify-center min-h-[220px] max-h-[420px]">
                  <video
                    controls
                    playsInline
                    className="w-full h-auto max-h-[420px] object-contain rounded-2xl"
                    src={video1Url}
                  >
                    متصفحك لا يدعم تشغيل هذا الفيديو.
                  </video>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-teal-50 border border-teal-100 text-teal-800 text-xs font-bold flex items-center gap-1">
                      <FileSearch className="w-3.5 h-3.5" />
                      <span>الفيديو الأول</span>
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-slate-900">
                      {video1Title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 font-tajawal leading-relaxed">
                    {video1Desc}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Video 2 Card */}
          {hasVideo2 && (
            <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow p-6 sm:p-7 space-y-5 flex flex-col justify-between">
              <div className="space-y-4">
                {/* Responsive Video Player (Preserving Natural Aspect Ratio — No Fixed Dimensions) */}
                <div className="w-full rounded-2xl overflow-hidden bg-slate-950 shadow-inner flex items-center justify-center min-h-[220px] max-h-[420px]">
                  <video
                    controls
                    playsInline
                    className="w-full h-auto max-h-[420px] object-contain rounded-2xl"
                    src={video2Url}
                  >
                    متصفحك لا يدعم تشغيل هذا الفيديو.
                  </video>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-teal-50 border border-teal-100 text-teal-800 text-xs font-bold flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>الفيديو الثاني</span>
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-slate-900">
                      {video2Title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 font-tajawal leading-relaxed">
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
