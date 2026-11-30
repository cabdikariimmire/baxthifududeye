import React, { useState } from 'react';
import {
  X,
  ShieldAlert,
  ShieldCheck,
  Edit3,
  User,
  AlertTriangle,
  Info,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { useAdminLang } from '../context/AdminLanguageContext';

const AVAILABLE_ROLES = [
  {
    id: 'user',
    nameEn: 'Researcher / Scholar',
    nameAr: 'باحث / مستخدم عادي',
    badge: 'user',
    icon: User,
    descEn: 'Can create and organize research projects and export PDF documents.',
    descAr: 'يستطيع إنشاء وإدارة أبحاثه الأكاديمية الخاصة وتصدير ملفات PDF.',
    requiresSuperAdmin: false
  },
  {
    id: 'editor',
    nameEn: 'Content Editor',
    nameAr: 'محرر محتوى',
    badge: 'editor',
    icon: Edit3,
    descEn: 'Can edit landing page content, tutorial videos, and media files.',
    descAr: 'يستطيع تعديل نصوص وصفحات الموقع وإدارة مكتبة الوسائط والصور.',
    requiresSuperAdmin: false
  },
  {
    id: 'admin',
    nameEn: 'Administrator',
    nameAr: 'مسؤول لوحة الإدارة',
    badge: 'admin',
    icon: ShieldCheck,
    descEn: 'Can manage user accounts, review research projects, and access analytics.',
    descAr: 'يستطيع إدارة حسابات المستخدمين ومراجعة كافة الأبحاث واستعراض الإحصائيات.',
    requiresSuperAdmin: false
  },
  {
    id: 'super_admin',
    nameEn: 'Super Administrator',
    nameAr: 'مدير عام النظام (Super Admin)',
    badge: 'super_admin',
    icon: ShieldAlert,
    descEn: 'Full system privileges including maintenance mode, platform settings, and role delegation.',
    descAr: 'تحكم مطلق في الهوية، وضع الصيانة، إعدادات النظام وتعيين وإلغاء المشرفين.',
    requiresSuperAdmin: true
  }
];

const RoleManagementModal = ({
  user,
  isOpen,
  onClose,
  onSave,
  saving = false
}) => {
  const { isSuperAdmin, user: currentUser } = useAuth();
  const { isRtl, t } = useAdminLang();
  const [selectedRole, setSelectedRole] = useState(user?.role || 'user');

  if (!isOpen || !user) return null;

  const isSelf = currentUser?.id === user._id || currentUser?.clerkId === user.clerkId;

  const handleConfirm = () => {
    if (selectedRole === user.role) {
      onClose();
      return;
    }
    onSave(user._id || user.id, selectedRole);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden animate-in zoom-in-95 duration-150"
        role="dialog"
        aria-modal="true"
        aria-labelledby="role-modal-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 id="role-modal-title" className="text-base font-bold text-slate-900">
                {t('Modify User Role & Permissions', 'تعديل صلاحيات ورتبة المستخدم')}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('Assign platform access level for: ', 'تحديد مستوى الوصول الإداري للحساب: ')}
                <span className="font-bold text-slate-700">{user.name}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={saving}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
            aria-label={t('Close', 'إغلاق')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {isSelf && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {t(
                  'Warning: You are modifying your own account role. Demoting your role may immediately revoke your admin console access.',
                  'تنبيه: أنت تقوم بتعديل صلاحيات حسابك الشخصي الحالي. تخفيض رتبتك قد يمنعك فوراً من الوصول إلى لوحة الإدارة.'
                )}
              </p>
            </div>
          )}

          <div className="space-y-2.5">
            {AVAILABLE_ROLES.map((role) => {
              const Icon = role.icon;
              const isSelected = selectedRole === role.id;
              const isDisabled = role.requiresSuperAdmin && !isSuperAdmin;

              return (
                <label
                  key={role.id}
                  className={`flex items-start gap-3.5 p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#0F9F92] bg-teal-50/40 shadow-xs ring-1 ring-teal-500/30'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  } ${isDisabled ? 'opacity-50 cursor-not-allowed bg-slate-50' : ''}`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={role.id}
                    checked={isSelected}
                    disabled={isDisabled || saving}
                    onChange={() => setSelectedRole(role.id)}
                    className="mt-1 text-[#0F9F92] focus:ring-[#0F9F92] accent-[#0F9F92]"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className="w-4 h-4 text-slate-600 shrink-0" />
                      <span className="text-xs font-bold text-slate-900">
                        {isRtl ? role.nameAr : role.nameEn}
                      </span>
                      {role.id === user.role && (
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-bold">
                          {t('Current', 'الحالي')}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 leading-normal">
                      {isRtl ? role.descAr : role.descEn}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-5 border-t border-slate-100 bg-slate-50/30">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {t('Cancel', 'إلغاء')}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0F9F92] to-[#12B8A6] hover:opacity-95 text-white font-bold text-xs shadow-md shadow-[#0F9F92]/20 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>{t('Saving...', 'جاري الحفظ...')}</span>
              </>
            ) : (
              <span>{t('Save Changes', 'حفظ التعديلات')}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoleManagementModal;
