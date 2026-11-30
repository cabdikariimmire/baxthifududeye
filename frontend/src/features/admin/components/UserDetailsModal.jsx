import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Mail,
  Calendar,
  Clock,
  BookOpen,
  FileText,
  Shield,
  ExternalLink,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import RoleBadge from './RoleBadge';
import StatusBadge from './StatusBadge';
import api from '../../../services/api';
import { useAdminLang } from '../context/AdminLanguageContext';

const UserDetailsModal = ({
  user,
  isOpen,
  onClose
}) => {
  const { isRtl, t } = useAdminLang();
  const [researches, setResearches] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUserResearches = async () => {
      if (!user?._id && !user?.id) return;
      setLoading(true);
      try {
        const uid = user._id || user.id;
        const res = await api.get(`/admin/users/${uid}`);
        if (res.data?.success && res.data.data?.researches) {
          setResearches(res.data.data.researches);
        } else {
          setResearches(user.userResearches || []);
        }
      } catch (err) {
        setResearches(user.userResearches || []);
      } finally {
        setLoading(false);
      }
    };

    if (isOpen && user) {
      fetchUserResearches();
    }
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  const formatDate = (d) => {
    if (!d) return '—';
    try {
      const dateObj = new Date(d);
      return isRtl
        ? dateObj.toLocaleDateString('ar-EG-u-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' })
        : dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return '—';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div
        className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-details-title"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#8B5CF6] to-[#7C3AED] text-white flex items-center justify-center font-bold text-lg shadow-md shadow-purple-500/20">
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <h2 id="user-details-title" className="text-base font-bold text-slate-900">
                {user.name || t('Unnamed User', 'مستخدم غير مسمى')}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <RoleBadge role={user.role} size="xs" />
                <StatusBadge status={user.status} size="xs" />
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label={t('Close', 'إغلاق')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Basic User Information Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-slate-500">{t('Email:', 'البريد الإلكتروني:')}</span>
              <span className="font-bold text-slate-800 truncate select-all">{user.email}</span>
            </div>

            <div className="flex items-center gap-2 text-slate-600">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-slate-500">{t('Joined:', 'تاريخ الانضمام:')}</span>
              <span className="font-bold text-slate-800">{formatDate(user.createdAt)}</span>
            </div>

            <div className="flex items-center gap-2 text-slate-600">
              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-slate-500">{t('Last Activity:', 'آخر نشاط:')}</span>
              <span className="font-bold text-slate-800">{formatDate(user.updatedAt || user.createdAt)}</span>
            </div>

            <div className="flex items-center gap-2 text-slate-600">
              <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-slate-500">{t('Total Researches:', 'إجمالي الأبحاث:')}</span>
              <span className="font-bold text-slate-800">
                {researches.length || user.researchCount || 0} {t('projects', 'أبحاث')}
              </span>
            </div>
          </div>

          {/* User's Researches List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-teal-600" />
                <span>{t('Research Projects by Scholar', 'أبحاث ومسودات الباحث')}</span>
              </h3>
              <span className="text-xs text-slate-400">
                ({researches.length}) {t('documents', 'وثيقة')}
              </span>
            </div>

            {loading ? (
              <div className="flex items-center justify-center p-8 bg-slate-50 rounded-2xl border border-slate-100">
                <Loader2 className="w-6 h-6 animate-spin text-teal-600" />
                <span className="text-xs font-bold text-slate-500 mr-2 ml-2">
                  {t('Loading research records...', 'جاري جلب أبحاث الباحث...')}
                </span>
              </div>
            ) : researches.length === 0 ? (
              <div className="text-center py-8 bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-400">
                {t('This user has not created any research projects yet.', 'لم يقم هذا المستخدم بإنشاء أي أبحاث حتى الآن.')}
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden bg-white">
                {researches.map((r) => {
                  const title = r.title || r.cover?.title || t('Untitled Research', 'بحث غير معنون');
                  return (
                    <div
                      key={r._id || r.id}
                      className="p-3.5 hover:bg-slate-50/80 transition-colors flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-amber-500 shrink-0" />
                        <span className="font-bold text-slate-800 truncate max-w-xs" title={title}>
                          {title}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <StatusBadge status={r.status || 'draft'} size="xs" />
                        <span className="text-slate-400 text-[11px] whitespace-nowrap">
                          {formatDate(r.createdAt)}
                        </span>
                        <a
                          href={`/research/${r._id || r.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 rounded-md text-slate-400 hover:text-teal-600 hover:bg-slate-100 transition-colors"
                          title={t('Open Research in Editor', 'فتح البحث في المحرر')}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            {t('Close', 'إغلاق')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserDetailsModal;
