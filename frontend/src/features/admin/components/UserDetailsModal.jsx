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

const UserDetailsModal = ({
  user,
  isOpen,
  onClose
}) => {
  const [researches, setResearches] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUserResearches = async () => {
      if (!user?._id) return;
      setLoading(true);
      try {
        const res = await api.get(`/admin/users/${user._id}`);
        if (res.data?.success && res.data.data?.researches) {
          setResearches(res.data.data.researches);
        } else {
          setResearches(user.userResearches || []);
        }
      } catch (err) {
        // Fallback to preloaded researches if any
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
      return new Date(d).toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (_) {
      return '—';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs font-cairo animate-fadeIn"
      dir="rtl"
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-details-title"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83] font-black text-lg">
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div>
              <h2 id="user-details-title" className="text-base font-black text-slate-900">
                {user.name || 'مستخدم غير مسمى'}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <RoleBadge role={user.role} size="xs" />
                <StatusBadge status={user.status} size="xs" />
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="إغلاق النافذة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Basic User Information Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50/70 border border-slate-100 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-tajawal text-slate-500">البريد الإلكتروني:</span>
              <span className="font-bold text-slate-800 truncate select-all">{user.email}</span>
            </div>

            <div className="flex items-center gap-2 text-slate-600">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-tajawal text-slate-500">تاريخ الانضمام:</span>
              <span className="font-bold text-slate-800">{formatDate(user.createdAt)}</span>
            </div>

            <div className="flex items-center gap-2 text-slate-600">
              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-tajawal text-slate-500">آخر نشاط:</span>
              <span className="font-bold text-slate-800">{formatDate(user.updatedAt || user.createdAt)}</span>
            </div>

            <div className="flex items-center gap-2 text-slate-600">
              <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-tajawal text-slate-500">إجمالي الأبحاث:</span>
              <span className="font-bold text-[#0F8F83]">{user.researchCount ?? researches.length} بحثاً</span>
            </div>
          </div>

          {/* Academic Researches Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#0F8F83]" />
                <span>الأبحاث الأكاديمية الخاصة بالمستخدم</span>
              </h3>
              <span className="text-[11px] text-slate-400 font-tajawal">
                ({researches.length}) أبحاث مسجلة
              </span>
            </div>

            {loading ? (
              <div className="py-8 text-center text-slate-400 flex items-center justify-center gap-2 text-xs">
                <Loader2 className="w-4 h-4 animate-spin text-[#0F8F83]" />
                <span>جاري تحميل قائمة الأبحاث...</span>
              </div>
            ) : researches.length === 0 ? (
              <div className="py-8 text-center bg-slate-50/50 rounded-xl border border-dashed border-slate-200 p-4">
                <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600">لم يبدأ هذا الباحث أي بحث أكاديمي بعد</p>
                <p className="text-[11px] text-slate-400 font-tajawal mt-0.5">ستظهر هنا تفاصيل الأبحاث المنشأة فور بدئها.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {researches.map((r, idx) => (
                  <div
                    key={r._id || idx}
                    className="p-3.5 rounded-xl border border-slate-100 hover:border-slate-200 bg-white transition-all flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-800 truncate mb-1">
                        {r.title || r.topic || 'بحث أكاديمي بدون عنوان'}
                      </h4>
                      <div className="flex items-center gap-3 text-[11px] text-slate-400 font-tajawal">
                        <span>{formatDate(r.createdAt)}</span>
                        <span>•</span>
                        <span>الخطوة: {r.currentStep || '1'}</span>
                        {r.academicLevel && (
                          <>
                            <span>•</span>
                            <span>{r.academicLevel}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <StatusBadge
                      status={r.status === 'completed' ? 'completed' : 'in_progress'}
                      size="xs"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserDetailsModal;
