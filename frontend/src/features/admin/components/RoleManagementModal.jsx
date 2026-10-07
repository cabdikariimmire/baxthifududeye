import React, { useState } from 'react';
import {
  X,
  ShieldAlert,
  ShieldCheck,
  Edit3,
  User,
  AlertTriangle,
  Info
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';

const AVAILABLE_ROLES = [
  {
    id: 'user',
    name: 'باحث / مستخدم عادي',
    badge: 'user',
    icon: User,
    description: 'يستطيع إنشاء وإدارة أبحاثه الأكاديمية الخاصة وتصدير ملفات PDF.',
    requiresSuperAdmin: false
  },
  {
    id: 'editor',
    name: 'محرر محتوى',
    badge: 'editor',
    icon: Edit3,
    description: 'يستطيع تعديل نصوص وصفحات الموقع وإدارة مكتبة الوسائط والصور.',
    requiresSuperAdmin: false
  },
  {
    id: 'admin',
    name: 'مسؤول لوحة الإدارة',
    badge: 'admin',
    icon: ShieldCheck,
    description: 'يستطيع إدارة حسابات المستخدمين ومراجعة كافة الأبحاث واستعراض الإحصائيات.',
    requiresSuperAdmin: false
  },
  {
    id: 'super_admin',
    name: 'مدير عام النظام (Super Admin)',
    badge: 'super_admin',
    icon: ShieldAlert,
    description: 'تحكم مطلق في الهوية، وضع الصيانة، إعدادات النظام وتعيين وإلغاء المشرفين.',
    requiresSuperAdmin: true
  }
];

const RoleManagementModal = ({
  user,
  isOpen,
  onClose,
  onSaveRole,
  saving = false
}) => {
  const { isSuperAdmin, user: currentUser } = useAuth();
  const [selectedRole, setSelectedRole] = useState(user?.role || 'user');

  if (!isOpen || !user) return null;

  const isSelf = currentUser?.id === user._id || currentUser?.clerkId === user.clerkId;
  const isTargetSuperAdmin = user.role === 'super_admin';

  const handleConfirm = () => {
    if (selectedRole === user.role) {
      onClose();
      return;
    }
    onSaveRole(user._id, selectedRole);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs font-cairo animate-fadeIn"
      dir="rtl"
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-100 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="role-modal-title"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h3 id="role-modal-title" className="text-base font-black text-slate-900">
                تعديل صلاحيات ورتبة المستخدم
              </h3>
              <p className="text-xs text-slate-500 font-tajawal mt-0.5">
                تحديد مستوى الوصول الإداري للحساب: <span className="font-bold text-slate-700">{user.name}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={saving}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {isSelf && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="font-tajawal leading-relaxed">
                تنبيه: أنت تقوم بتعديل صلاحيات حسابك الشخصي الحالي. تخفيض رتبتك قد يمنعك فوراً من الوصول إلى لوحة الإدارة.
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
                  className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#0F8F83] bg-teal-50/30 shadow-xs'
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
                    className="mt-1 text-[#0F8F83] focus:ring-[#0F8F83] accent-[#0F8F83]"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Icon className="w-4 h-4 text-slate-600 shrink-0" />
                      <span className="text-xs font-bold text-slate-900">
                        {role.name}
                      </span>
                      {role.id === user.role && (
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-tajawal">
                          الحالي
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 font-tajawal leading-normal">
                      {role.description}
                    </p>
                    {isDisabled && (
                      <p className="text-[10px] text-rose-500 font-tajawal mt-1 font-bold">
                        يتطلب صلاحية مدير عام (Super Admin) لتعيين هذه الرتبة.
                      </p>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={saving || selectedRole === user.role}
            className="px-5 py-2 rounded-xl bg-[#0F8F83] hover:bg-[#0d7b70] text-white font-bold text-xs shadow-md shadow-[#0F8F83]/20 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
          >
            {saving ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>جاري الحفظ...</span>
              </>
            ) : (
              <span>تطبيق التعديل</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RoleManagementModal;
