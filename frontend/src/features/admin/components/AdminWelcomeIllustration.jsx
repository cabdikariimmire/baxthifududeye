import React from 'react';

/**
 * Modern SaaS academic research illustration matching the reference mockup
 * Renders vector books, laptop with document window, graduation mortarboard, and desk plant.
 */
const AdminWelcomeIllustration = ({ className = 'w-56 h-44 sm:w-64 sm:h-52' }) => {
  return (
    <div className={`relative flex items-center justify-center select-none pointer-events-none ${className}`}>
      <svg
        viewBox="0 0 340 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-md"
      >
        <defs>
          {/* Gradients */}
          <linearGradient id="laptopGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>

          <linearGradient id="screenGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F1F5F9" />
          </linearGradient>

          <linearGradient id="tealBookGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0F9F92" />
            <stop offset="100%" stopColor="#14B8A6" />
          </linearGradient>

          <linearGradient id="orangeBookGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FBBF24" />
          </linearGradient>

          <linearGradient id="blueBookGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>

          <linearGradient id="potGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>

          <linearGradient id="leafGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>

          <filter id="softShadow" x="-10%" y="-10%" width="120%" height="130%" filterUnits="userSpaceOnUse">
            <feDropShadow dx="0" dy="6" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.12" />
          </filter>
        </defs>

        {/* Ambient Glow */}
        <ellipse cx="170" cy="225" rx="140" ry="20" fill="#E2E8F0" fillOpacity="0.6" />

        {/* --- 1. Plant (Right side) --- */}
        <g id="plant" transform="translate(260, 115)">
          {/* Leaves */}
          <path d="M18 45 C15 25, 2 10, -5 2 C-2 15, 6 35, 14 46 Z" fill="url(#leafGrad)" />
          <path d="M19 45 C25 20, 42 12, 48 5 C43 18, 32 36, 21 46 Z" fill="#0D9488" />
          <path d="M18 45 C18 15, 28 -5, 22 -12 C14 5, 14 30, 17 46 Z" fill="#10B981" />
          <path d="M16 45 C5 32, -15 25, -20 20 C-10 28, 5 40, 15 46 Z" fill="#059669" />
          {/* Pot */}
          <path d="M6 46 L28 46 L24 82 L10 82 Z" fill="url(#potGrad)" filter="url(#softShadow)" />
          <ellipse cx="17" cy="46" rx="11" ry="3.5" fill="#94A3B8" />
          <rect x="7" y="58" width="20" height="2" fill="#0F9F92" rx="1" />
        </g>

        {/* --- 2. Laptop (Center) --- */}
        <g id="laptop" filter="url(#softShadow)">
          {/* Screen Outer Frame */}
          <rect x="95" y="55" width="150" height="105" rx="8" fill="url(#laptopGrad)" stroke="#334155" strokeWidth="2.5" />
          {/* Screen Camera */}
          <circle cx="170" cy="60" r="1.5" fill="#64748B" />
          {/* Screen Inner Display */}
          <rect x="101" y="66" width="138" height="88" rx="4" fill="url(#screenGrad)" />
          
          {/* Display Content: Web / Academic Doc window */}
          <rect x="107" y="72" width="126" height="12" rx="3" fill="#E2E8F0" />
          <circle cx="113" cy="78" r="2" fill="#F43F5E" />
          <circle cx="119" cy="78" r="2" fill="#F59E0B" />
          <circle cx="125" cy="78" r="2" fill="#10B981" />
          
          {/* Document Content Inside Screen */}
          <rect x="109" y="90" width="56" height="56" rx="4" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
          <rect x="114" y="96" width="46" height="30" rx="3" fill="#CCFBF1" stroke="#0F9F92" strokeWidth="1" />
          <rect x="114" y="131" width="34" height="4" rx="2" fill="#94A3B8" />
          <rect x="114" y="138" width="24" height="3" rx="1.5" fill="#CBD5E1" />

          {/* Right Columns Inside Screen */}
          <rect x="171" y="90" width="62" height="6" rx="3" fill="#0F9F92" />
          <rect x="171" y="100" width="58" height="4" rx="2" fill="#94A3B8" />
          <rect x="171" y="107" width="52" height="4" rx="2" fill="#CBD5E1" />
          <rect x="171" y="114" width="60" height="4" rx="2" fill="#CBD5E1" />
          <rect x="171" y="123" width="38" height="8" rx="3" fill="#3B82F6" />

          {/* Laptop Base */}
          <path d="M80 160 L260 160 L248 174 L92 174 Z" fill="#334155" />
          <rect x="80" y="160" width="180" height="4" rx="2" fill="#64748B" />
          <rect x="155" y="162" width="30" height="2" rx="1" fill="#94A3B8" />
        </g>

        {/* --- 3. Stack of Academic Books (Left Side) --- */}
        <g id="books" transform="translate(25, 115)" filter="url(#softShadow)">
          {/* Bottom Book (Teal) */}
          <g transform="translate(0, 52)">
            <rect x="12" y="0" width="76" height="15" rx="3" fill="url(#tealBookGrad)" />
            <rect x="16" y="2" width="68" height="11" rx="2" fill="#FFFFFF" opacity="0.9" />
            <path d="M8 0 Q12 7.5 8 15 L14 15 Q18 7.5 14 0 Z" fill="#0D9488" />
            <line x1="20" y1="4" x2="80" y2="4" stroke="#F1F5F9" strokeWidth="1" />
            <line x1="20" y1="8" x2="80" y2="8" stroke="#F1F5F9" strokeWidth="1" />
            <line x1="20" y1="12" x2="80" y2="12" stroke="#F1F5F9" strokeWidth="1" />
          </g>

          {/* Middle Book (Amber / Orange) */}
          <g transform="translate(4, 34)">
            <rect x="12" y="0" width="70" height="14" rx="3" fill="url(#orangeBookGrad)" />
            <rect x="16" y="2" width="62" height="10" rx="2" fill="#FFFFFF" opacity="0.9" />
            <path d="M8 0 Q12 7 8 14 L14 14 Q18 7 14 0 Z" fill="#D97706" />
            {/* Bookmark ribbon */}
            <path d="M45 10 L52 10 L52 24 L48.5 20 L45 24 Z" fill="#EF4444" />
          </g>

          {/* Top Book (Navy / Blue) */}
          <g transform="translate(8, 16)">
            <rect x="12" y="0" width="64" height="14" rx="3" fill="url(#blueBookGrad)" />
            <rect x="16" y="2" width="56" height="10" rx="2" fill="#FFFFFF" opacity="0.9" />
            <path d="M8 0 Q12 7 8 14 L14 14 Q18 7 14 0 Z" fill="#1D4ED8" />
          </g>
        </g>

        {/* --- 4. Graduation Cap (Mortarboard) on Books / Laptop --- */}
        <g id="grad-cap" transform="translate(200, 20)" filter="url(#softShadow)">
          {/* Skull cap beneath */}
          <path d="M30 40 Q45 52 60 40 L60 45 Q45 57 30 45 Z" fill="#0F172A" />
          
          {/* Diamond top */}
          <polygon points="45,15 85,32 45,46 5,30" fill="#1E293B" stroke="#0F9F92" strokeWidth="1" />
          
          {/* Button in center */}
          <circle cx="45" cy="30" r="3" fill="#F59E0B" />
          
          {/* Tassel */}
          <path d="M45 30 Q65 35 68 50 L68 62" stroke="#F59E0B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          {/* Tassel brush */}
          <polygon points="65,62 71,62 73,72 63,72" fill="#F59E0B" />
        </g>

        {/* Decorative Floating Sparkles */}
        <circle cx="280" cy="65" r="3" fill="#F59E0B" opacity="0.7" />
        <circle cx="70" cy="80" r="2.5" fill="#0F9F92" opacity="0.8" />
        <circle cx="160" cy="30" r="2" fill="#3B82F6" opacity="0.6" />
      </svg>
    </div>
  );
};

export default AdminWelcomeIllustration;
