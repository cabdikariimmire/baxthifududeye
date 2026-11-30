import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ShieldCheck, Mail, Globe, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCMSContent } from '../../hooks/useCMSContent';

const Footer = () => {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();
  const { content: footerContent, tField } = useCMSContent('footer');

  const copyrightText = tField(footerContent?.copyrightText) || `جميع الحقوق محفوظة © ${currentYear} مساعد البحث الأكاديمي (baxthifududeye.online)`;

  return (
    <footer className="no-print w-full overflow-x-clip bg-[#011410] border-t border-white/10 text-slate-400 py-10 font-cairo">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Main Footer Row */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-white/5">
          
          {/* Brand Logo & Description */}
          <div className="flex flex-col items-center md:items-start text-center md:text-start gap-2">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-slate-950 shadow-md group-hover:scale-105 transition-all">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div className="flex flex-col text-start">
                <span className="font-extrabold text-base text-white leading-tight">
                  {t('common.appName', 'مساعد البحث الأكاديمي')}
                </span>
                <span className="text-xs text-emerald-400">
                  {t('common.appSubtitle', 'المنصة الذكية لإعداد وتنسيق البحوث الجامعية')}
                </span>
              </div>
            </Link>
            <p className="text-xs text-slate-400 max-w-sm mt-1">
              منصة تعليمية معتمدة لمساعدة الطلاب والباحثين في بناء وتنسيق أبحاث التخرج والرسائل العلمية وفق المعايير الأكاديمية القياسية A4.
            </p>
          </div>

          {/* Trust & Legal Navigation Links (High SEO & Trust Rank Crawlability) */}
          <div className="grid grid-cols-2 min-[400px]:grid-cols-3 sm:flex sm:flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-2.5 text-xs sm:text-sm font-medium text-slate-300 w-full md:w-auto text-center">
            <Link to="/about" className="hover:text-emerald-400 transition-colors">
              من نحن
            </Link>
            <Link to="/how-it-works" className="hover:text-emerald-400 transition-colors">
              كيف يعمل
            </Link>
            <Link to="/features" className="hover:text-emerald-400 transition-colors">
              المميزات
            </Link>
            <Link to="/privacy" className="hover:text-emerald-400 transition-colors flex items-center gap-1.5 text-emerald-400/90 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>سياسة الخصوصية</span>
            </Link>
            <Link to="/terms" className="hover:text-emerald-400 transition-colors">
              شروط الاستخدام
            </Link>
            <Link to="/faq" className="hover:text-emerald-400 transition-colors">
              الأسئلة الشائعة
            </Link>
            <Link to="/contact" className="hover:text-emerald-400 transition-colors flex items-center gap-1">
              <Mail className="w-3.5 h-3.5" />
              <span>اتصل بنا</span>
            </Link>
          </div>

        </div>

        {/* Bottom Trust & Security Verification Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          
          {/* Official Domain & Support Contact */}
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap justify-center sm:justify-start max-w-full">
            <span className="inline-flex flex-wrap items-center justify-center text-center gap-1.5 bg-emerald-950/60 border border-emerald-500/20 px-2.5 py-1 rounded-md text-emerald-400 font-sans max-w-full break-words">
              <Lock className="w-3 h-3 shrink-0" />
              <span>SSL Secured & Verified Domain: baxthifududeye.online</span>
            </span>
            <a 
              href="mailto:support@baxthifududeye.online"
              className="text-slate-400 hover:text-emerald-300 transition-colors font-sans"
            >
              support@baxthifududeye.online
            </a>
          </div>

          {/* Copyright Text */}
          <div className="text-center sm:text-end">
            <p>{copyrightText}</p>
          </div>

        </div>

      </div>
    </footer>
  );
};

export default Footer;
