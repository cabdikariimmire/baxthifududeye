import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FolderKanban, Home, MessageSquare, PlusCircle, User } from 'lucide-react';
import { useAuth } from '../../features/auth/AuthContext';

const NativeBottomNav = () => {
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const items = [
    { to: '/', label: 'الرئيسية', icon: Home, match: (p) => p === '/' },
    {
      to: isAuthenticated ? '/dashboard' : '/login',
      label: 'أبحاثي',
      icon: FolderKanban,
      match: (p) => p === '/dashboard'
    },
    {
      to: isAuthenticated ? '/research/new' : '/login?redirect=/research/new',
      label: 'جديد',
      icon: PlusCircle,
      primary: true,
      match: (p) => p.startsWith('/research')
    },
    {
      to: isAuthenticated ? '/account' : '/login',
      label: 'حسابي',
      icon: User,
      match: (p) => p === '/account'
    },
    { to: '/contact', label: 'تواصل', icon: MessageSquare, match: (p) => p === '/contact' }
  ];

  return (
    <nav
      dir="rtl"
      aria-label="التنقل السريع"
      className="no-print fixed bottom-0 inset-x-0 z-50 bg-[#061513]/96 backdrop-blur-md border-t border-[#d9b56c]/25 px-2 py-1.5 font-cairo shadow-[0_-8px_24px_rgba(0,0,0,0.2)]"
    >
      <div className="grid grid-cols-5 items-center max-w-md mx-auto">
        {items.map(({ to, label, icon: Icon, primary, match }) => {
          const active = match(location.pathname);
          if (primary) {
            return (
              <Link
                key={label}
                to={to}
                className="flex flex-col items-center justify-center -mt-4"
              >
                <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#ecd29a] to-[#d9b56c] text-[#061513] flex items-center justify-center shadow-lg border-2 border-[#061513]">
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[10px] font-extrabold text-[#ecd29a] mt-0.5">{label}</span>
              </Link>
            );
          }
          return (
            <Link
              key={label}
              to={to}
              className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors ${
                active ? 'text-[#ecd29a]' : 'text-[#9bb5ac] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-bold mt-0.5">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default NativeBottomNav;
