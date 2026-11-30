import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';

const WHATSAPP_PHONE = '+252618277158';
const WHATSAPP_PHONE_CLEAN = '252618277158';
const DEFAULT_MESSAGE = 'مرحباً، أود الاستفسار بخصوص منصة مساعد البحث الأكاديمي';

// Authentic Official WhatsApp Vector Icon
const WhatsAppIcon = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="currentColor"
    className={className}
    xmlns="http://www.w3.org/2000/svg"
  >
    <path d="M16.002 0.003C7.165 0.003 0 7.168 0 16.005c0 2.822 0.738 5.577 2.138 8.005L0.1 32l8.225-2.028c2.345 1.28 4.99 1.954 7.677 1.954 8.835 0 15.998-7.165 15.998-16.002 0-4.275-1.665-8.293-4.693-11.32C24.28 1.576 20.265 0.003 16.002 0.003zM16 29.27c-2.4 0-4.755-0.638-6.815-1.848l-0.488-0.288-5.068 1.248 1.353-4.945-0.315-0.505C3.345 20.978 2.66 18.528 2.66 16.005 2.66 8.647 8.647 2.66 16.002 2.66c3.565 0 6.917 1.388 9.438 3.91 2.52 2.52 3.908 5.872 3.908 9.435C29.348 23.363 23.36 29.27 16 29.27zm7.848-10.428c-0.43-0.215-2.548-1.258-2.943-1.403-0.395-0.143-0.683-0.215-0.97 0.215-0.288 0.43-1.113 1.403-1.365 1.69-0.252 0.288-0.503 0.323-0.933 0.108-0.43-0.215-1.815-0.67-3.458-2.135-1.278-1.14-2.14-2.548-2.39-2.98-0.252-0.43-0.027-0.663 0.188-0.877 0.193-0.193 0.43-0.503 0.645-0.755 0.215-0.252 0.288-0.43 0.43-0.718 0.143-0.288 0.072-0.538-0.035-0.755-0.108-0.215-0.97-2.34-1.33-3.203-0.35-0.84-0.708-0.725-0.97-0.738-0.252-0.012-0.54-0.015-0.828-0.015s-0.755 0.108-1.15 0.538c-0.395 0.43-1.508 1.473-1.508 3.593s1.543 4.168 1.76 4.455c0.215 0.288 3.037 4.638 7.358 6.505 1.028 0.445 1.83 0.71 2.455 0.91 1.033 0.328 1.973 0.282 2.715 0.17 0.828-0.123 2.548-1.042 2.908-2.048 0.358-1.005 0.358-1.868 0.252-2.048-0.108-0.18-0.395-0.288-0.825-0.503z" />
  </svg>
);

const FloatingChatbot = () => {
  const location = useLocation();
  const [showTooltip, setShowTooltip] = useState(false);

  // Only appear on the home page ('/'). Never show on editor/research or other pages.
  if (location.pathname !== '/') {
    return null;
  }

  const whatsappUrl = `https://wa.me/${WHATSAPP_PHONE_CLEAN}?text=${encodeURIComponent(DEFAULT_MESSAGE)}`;

  return (
    <div className="fixed bottom-3 left-3 sm:bottom-6 sm:left-6 z-40 flex items-center gap-2.5 font-cairo max-w-[calc(100vw-1.5rem)]" dir="ltr">
      {/* WhatsApp Floating Action Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className="group relative flex items-center justify-center w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-[0_6px_18px_rgba(37,211,102,0.38)] hover:shadow-[0_12px_32px_rgba(37,211,102,0.6)] transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer shrink-0"
        aria-label={`تواصل معنا عبر واتساب ${WHATSAPP_PHONE}`}
        title={`تواصل معنا عبر واتساب: ${WHATSAPP_PHONE}`}
      >
        {/* Subtle Pulse Animation on desktop */}
        <span className="hidden sm:block absolute inset-0 rounded-full bg-[#25D366] opacity-35 animate-ping -z-10 duration-1000" />

        {/* WhatsApp Icon */}
        <WhatsAppIcon className="w-5 h-5 sm:w-7 sm:h-7" />

        {/* Online Indicator Badge */}
        <span className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 w-3 h-3 sm:w-3.5 sm:h-3.5 bg-emerald-300 border-2 border-white rounded-full shadow-sm" />
      </a>

      {/* Helpful Quick Tooltip Card (Extends inward toward center on desktop/tablet) */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        dir="rtl"
        className="hidden md:flex flex-col bg-white text-slate-800 border border-slate-200/90 shadow-xl rounded-2xl px-4 py-2 hover:bg-slate-50 transition-all cursor-pointer group text-right"
      >
        <span className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
          تواصل معنا عبر واتساب
        </span>
        <span className="text-xs font-semibold text-emerald-600 tracking-wider font-mono" dir="ltr">
          {WHATSAPP_PHONE}
        </span>
      </a>
    </div>
  );
};

export default FloatingChatbot;
