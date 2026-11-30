import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, ArrowDownRight, TrendingUp } from 'lucide-react';
import gsap from 'gsap';
import { useAdminLang } from '../context/AdminLanguageContext';

const COLOR_CONFIG = {
  teal: {
    bg: 'bg-teal-50 dark:bg-teal-950/40',
    text: 'text-[#0F8F83] dark:text-teal-400',
    border: 'border-teal-200/60 dark:border-teal-800/50',
    iconBg: 'bg-teal-500 text-white shadow-teal-500/20',
    pillBg: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
  },
  blue: {
    bg: 'bg-blue-50 dark:bg-blue-950/40',
    text: 'text-blue-600 dark:text-blue-400',
    border: 'border-blue-200/60 dark:border-blue-800/50',
    iconBg: 'bg-blue-600 text-white shadow-blue-500/20',
    pillBg: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
  },
  purple: {
    bg: 'bg-purple-50 dark:bg-purple-950/40',
    text: 'text-purple-600 dark:text-purple-400',
    border: 'border-purple-200/60 dark:border-purple-800/50',
    iconBg: 'bg-purple-600 text-white shadow-purple-500/20',
    pillBg: 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
  },
  amber: {
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    text: 'text-amber-600 dark:text-amber-400',
    border: 'border-amber-200/60 dark:border-amber-800/50',
    iconBg: 'bg-amber-500 text-white shadow-amber-500/20',
    pillBg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
  },
  emerald: {
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    text: 'text-emerald-600 dark:text-emerald-400',
    border: 'border-emerald-200/60 dark:border-emerald-800/50',
    iconBg: 'bg-emerald-600 text-white shadow-emerald-500/20',
    pillBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
  }
};

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend = '+12%',
  trendLabel = 'from last month',
  trendUp = true,
  color = 'teal',
  loading = false,
  className = '',
  index = 0
}) => {
  const { isRtl } = useAdminLang();
  const theme = COLOR_CONFIG[color] || COLOR_CONFIG.teal;
  const numRef = useRef(null);

  // GSAP Counter Animation
  useEffect(() => {
    if (loading || !numRef.current) return;
    const targetVal = typeof value === 'number' ? value : parseFloat(String(value).replace(/[^0-9.-]/g, '')) || 0;

    const counterObj = { val: 0 };
    const tween = gsap.to(counterObj, {
      val: targetVal,
      duration: 1.1,
      ease: 'power2.out',
      onUpdate: () => {
        if (numRef.current) {
          const current = Math.round(counterObj.val);
          numRef.current.textContent = current.toLocaleString('en-US');
        }
      }
    });

    return () => {
      tween.kill();
    };
  }, [value, loading, isRtl]);

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs animate-pulse">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
          <div className="w-12 sm:w-16 h-4 sm:h-5 rounded-full bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="w-20 sm:w-24 h-3.5 sm:h-4 rounded bg-slate-100 dark:bg-slate-800 mb-2" />
        <div className="w-16 sm:w-20 h-6 sm:h-7 rounded bg-slate-100 dark:bg-slate-800 mb-2" />
        <div className="w-24 sm:w-32 h-3 sm:h-3.5 rounded bg-slate-100 dark:bg-slate-800" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.06 }}
      whileHover={{ y: -3, transition: { duration: 0.2 } }}
      className={`bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between group relative overflow-hidden ${className}`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Top Row: Icon + Trend Badge */}
      <div className="flex items-start justify-between gap-2 sm:gap-3 mb-2.5 sm:mb-3">
        <div
          className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center ${theme.iconBg} shadow-md shrink-0 transition-transform group-hover:scale-105`}
        >
          {Icon ? (
            <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
          ) : (
            <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
          )}
        </div>

        {trend && (
          <div
            className={`inline-flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold ${
              trendUp
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/40'
                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/50 dark:border-rose-800/40'
            }`}
          >
            {trendUp ? (
              <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            ) : (
              <ArrowDownRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            )}
            <span>{trend}</span>
          </div>
        )}
      </div>

      {/* Middle: Title & Main Number */}
      <div className="space-y-0.5 sm:space-y-1">
        <span className="text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 block leading-tight truncate">
          {title}
        </span>
        <div className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
          <span ref={numRef}>
            {typeof value === 'number'
              ? value.toLocaleString('en-US')
              : (value || '0')}
          </span>
        </div>
      </div>

      {/* Bottom Subtitle / Comparison Label */}
      <div className="pt-2 sm:pt-3 mt-2 sm:mt-3 border-t border-slate-100 dark:border-slate-800/70 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-medium">
        <span className="truncate">{subtitle || trendLabel}</span>
      </div>
    </motion.div>
  );
};

export default StatCard;
