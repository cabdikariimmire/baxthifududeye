import React, { useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Users,
  Search,
  Filter,
  Eye,
  ShieldCheck,
  UserCheck,
  UserX,
  RefreshCw,
  X,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Clock,
  RotateCcw,
  Headphones
} from 'lucide-react';
import api from '../../../services/api';
import { useAuth } from '../../auth/AuthContext';
import AdminHeader from '../components/AdminHeader';
import DataTable from '../components/DataTable';
import RoleBadge from '../components/RoleBadge';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import UserDetailsModal from '../components/UserDetailsModal';
import RoleManagementModal from '../components/RoleManagementModal';
import ConfirmationDialog from '../components/ConfirmationDialog';
import AdminSupportSection from '../components/AdminSupportSection';

const UsersPage = () => {
  const { user: currentUser, isSuperAdmin } = useAuth();
  const location = useLocation();

  // State
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  // Sub-view: 'users' or 'support'
  const [activeSubView, setActiveSubView] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('tab') === 'support' ? 'support' : 'users';
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('tab') === 'support') {
      setActiveSubView('support');
    }
  }, [location.search]);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Notifications
  const [notification, setNotification] = useState(null);

  // Modals state
  const [selectedUserDetails, setSelectedUserDetails] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const [selectedUserRole, setSelectedUserRole] = useState(null);
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [roleSaving, setRoleSaving] = useState(false);

  const [statusDialogUser, setStatusDialogUser] = useState(null);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [statusToggling, setStatusToggling] = useState(false);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit,
        q: searchQuery.trim(),
        role: roleFilter || undefined,
        status: statusFilter || undefined
      };

      const res = await api.get('/admin/users', { params });
      if (res.data?.success) {
        setUsers(res.data.data.users || []);
        setTotal(res.data.data.total || 0);
        setTotalPages(res.data.data.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
      showNotification('error', err.friendlyMessage || 'تعذر تحميل قائمة المستخدمين');
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchQuery, roleFilter, statusFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setRoleFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    try {
      return new Date(dateString).toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (_) {
      return '—';
    }
  };

  // Open User Details
  const handleOpenDetails = (user) => {
    setSelectedUserDetails(user);
    setDetailsModalOpen(true);
  };

  // Open Role Modal
  const handleOpenRoleModal = (user) => {
    setSelectedUserRole(user);
    setRoleModalOpen(true);
  };

  // Submit Role Change
  const handleSaveRole = async (userId, newRole) => {
    setRoleSaving(true);
    try {
      const res = await api.patch(`/admin/users/${userId}/role`, { role: newRole });
      if (res.data?.success) {
        showNotification('success', 'تم تعديل رتبة وصلاحية المستخدم بنجاح');
        setRoleModalOpen(false);
        setSelectedUserRole(null);
        fetchUsers();
      }
    } catch (err) {
      showNotification('error', err.friendlyMessage || err.response?.data?.message || 'فشل تحديث الصلاحية');
    } finally {
      setRoleSaving(false);
    }
  };

  // Prompt Status Confirmation Dialog
  const handlePromptToggleStatus = (user) => {
    setStatusDialogUser(user);
    setStatusDialogOpen(true);
  };

  // Confirm Status Toggle
  const handleConfirmToggleStatus = async () => {
    if (!statusDialogUser) return;
    setStatusToggling(true);
    const newStatus = statusDialogUser.status === 'active' ? 'suspended' : 'active';

    try {
      const res = await api.patch(`/admin/users/${statusDialogUser._id}/status`, { status: newStatus });
      if (res.data?.success) {
        showNotification(
          'success',
          `تم ${newStatus === 'active' ? 'تنشيط' : 'تجميد'} حساب المستخدم بنجاح`
        );
        setStatusDialogOpen(false);
        setStatusDialogUser(null);
        fetchUsers();
      }
    } catch (err) {
      showNotification('error', err.friendlyMessage || err.response?.data?.message || 'فشل تغيير حالة الحساب');
    } finally {
      setStatusToggling(false);
    }
  };

  // Table Columns
  const columns = [
    {
      key: 'name',
      label: 'المستخدم',
      render: (val, row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs shrink-0">
            {val ? val.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-slate-900 truncate max-w-[150px]">{val || 'باحث'}</span>
            <span className="text-[11px] text-slate-400 font-tajawal truncate max-w-[150px]">{row.email}</span>
          </div>
        </div>
      )
    },
    {
      key: 'email',
      label: 'البريد الإلكتروني',
      render: (val) => (
        <span className="text-slate-600 font-tajawal select-all text-xs">
          {val}
        </span>
      )
    },
    {
      key: 'role',
      label: 'الدور',
      render: (val) => <RoleBadge role={val} size="xs" />
    },
    {
      key: 'status',
      label: 'الحالة',
      render: (val) => <StatusBadge status={val} size="xs" />
    },
    {
      key: 'createdAt',
      label: 'تاريخ التسجيل',
      render: (val) => (
        <span className="text-slate-500 font-tajawal text-xs">
          {formatDate(val)}
        </span>
      )
    },
    {
      key: 'updatedAt',
      label: 'آخر نشاط',
      render: (val, row) => (
        <span className="text-slate-400 font-tajawal text-[11px]">
          {formatDate(val || row.createdAt)}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'الإجراءات',
      align: 'center',
      render: (_, row) => {
        const isSelf = currentUser?.id === row._id || currentUser?.clerkId === row.clerkId;
        const isTargetActive = row.status === 'active';

        return (
          <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => handleOpenDetails(row)}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-[#0F8F83] hover:bg-slate-50 transition-colors cursor-pointer"
              title="عرض التفاصيل والأبحاث"
              aria-label="عرض التفاصيل والأبحاث"
            >
              <Eye className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleOpenRoleModal(row)}
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/50 transition-colors cursor-pointer"
              title="تعديل الصلاحية والرتبة"
              aria-label="تعديل الصلاحية والرتبة"
            >
              <ShieldCheck className="w-4 h-4" />
            </button>

            {!isSelf && (
              <button
                onClick={() => handlePromptToggleStatus(row)}
                className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  isTargetActive
                    ? 'border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50/50'
                    : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                }`}
                title={isTargetActive ? 'تجميد الحساب' : 'إعادة تنشيط الحساب'}
                aria-label={isTargetActive ? 'تجميد الحساب' : 'إعادة تنشيط الحساب'}
              >
                {isTargetActive ? (
                  <UserX className="w-4 h-4" />
                ) : (
                  <UserCheck className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-6 font-cairo" dir="rtl">
      {/* 1. Page Header */}
      <AdminHeader
        title="المستخدمين والإدارة"
        subtitle="إدارة حسابات الباحثين، مراجعة الصلاحيات والأدوار، وحالة الحسابات"
        badge={
          <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-full font-bold">
            {total} مستخدم مسجل
          </span>
        }
        actions={
          <button
            onClick={fetchUsers}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#0F8F83] ${loading ? 'animate-spin' : ''}`} />
            <span>تحديث القائمة</span>
          </button>
        }
      />

      {/* Notification Toast */}
      {notification && (
        <div
          className={`p-4 rounded-xl text-xs font-bold flex items-center gap-2.5 shadow-sm transition-all ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Sub-view Switcher: Users Management vs Support Conversations */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setActiveSubView('users')}
          className={`flex items-center gap-2.5 px-4 sm:px-5 py-3 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold transition-all duration-150 shrink-0 cursor-pointer select-none shadow-xs ${
            activeSubView === 'users'
              ? 'bg-[#E6F4F1] border border-[#0F8F83] text-[#0F8F83] font-black'
              : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>إدارة حسابات الباحثين</span>
        </button>

        <button
          onClick={() => setActiveSubView('support')}
          className={`flex items-center gap-2.5 px-4 sm:px-5 py-3 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold transition-all duration-150 shrink-0 cursor-pointer select-none shadow-xs ${
            activeSubView === 'support'
              ? 'bg-[#E6F4F1] border border-[#0F8F83] text-[#0F8F83] font-black'
              : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Headphones className="w-4 h-4" />
          <span>محادثات الدعم وتصعيد المساعد</span>
        </button>
      </div>

      {/* RENDER SUPPORT CONVERSATIONS VIEW */}
      {activeSubView === 'support' && <AdminSupportSection />}

      {/* RENDER USERS MANAGEMENT VIEW */}
      {activeSubView === 'users' && (
        <>
          {/* 2. Search & Filter Bar */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          {/* Search Input */}
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="البحث بالاسم أو البريد الإلكتروني..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full pr-10 pl-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:outline-none focus:border-[#0F8F83] transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Role Filter */}
          <div className="sm:col-span-3">
            <select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-bold focus:bg-white focus:outline-none focus:border-[#0F8F83] cursor-pointer"
            >
              <option value="">كافة الأدوار والصلاحيات</option>
              <option value="super_admin">مدير عام (Super Admin)</option>
              <option value="admin">مسؤول (Admin)</option>
              <option value="editor">محرر (Editor)</option>
              <option value="user">باحث / مستخدم عادي</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="sm:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-bold focus:bg-white focus:outline-none focus:border-[#0F8F83] cursor-pointer"
            >
              <option value="">كافة الحالات</option>
              <option value="active">نشط</option>
              <option value="suspended">موقوف / مجمّد</option>
            </select>
          </div>

          {/* Reset Filters */}
          <div className="sm:col-span-1 flex justify-end">
            <button
              onClick={handleResetFilters}
              disabled={!searchQuery && !roleFilter && !statusFilter}
              className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title="إعادة تعيين الفلاتر"
              aria-label="إعادة تعيين الفلاتر"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Main Users Data Table */}
      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        emptyTitle="لم يتم العثور على أي مستخدمين"
        emptyDescription="جرّب تعديل كلمات البحث أو تغيير محددات التصفية."
        footer={
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={total}
            pageSize={limit}
            onPageChange={(newPage) => setPage(newPage)}
          />
        }
      />

      {/* 4. User Details Modal */}
      <UserDetailsModal
        user={selectedUserDetails}
        isOpen={detailsModalOpen}
        onClose={() => {
          setDetailsModalOpen(false);
          setSelectedUserDetails(null);
        }}
      />

      {/* 5. Role Management Modal */}
      <RoleManagementModal
        user={selectedUserRole}
        isOpen={roleModalOpen}
        onClose={() => {
          setRoleModalOpen(false);
          setSelectedUserRole(null);
        }}
        onSaveRole={handleSaveRole}
        saving={roleSaving}
      />

      {/* 6. Status Confirmation Dialog (Custom Modal) */}
      <ConfirmationDialog
        isOpen={statusDialogOpen}
        onClose={() => {
          setStatusDialogOpen(false);
          setStatusDialogUser(null);
        }}
        onConfirm={handleConfirmToggleStatus}
        title={
          statusDialogUser?.status === 'active'
            ? 'تأكيد تجميد حساب المستخدم'
            : 'تأكيد تنشيط حساب المستخدم'
        }
        message={
          statusDialogUser?.status === 'active'
            ? `هل أنت متأكد من تجميد حساب (${statusDialogUser?.name})؟ سيتم منع المستخدم من تسجيل الدخول أو تصدير الأبحاث حتى يتم إعادة التنشيط.`
            : `هل أنت متأكد من إعادة تنشيط حساب (${statusDialogUser?.name})؟ سيستعيد المستخدم القدرة الكاملة على الدخول للمنصة.`
        }
        confirmText={
          statusDialogUser?.status === 'active' ? 'تجميد الحساب' : 'إعادة التنشيط'
        }
        cancelText="إلغاء الأمر"
        type={statusDialogUser?.status === 'active' ? 'danger' : 'primary'}
        loading={statusToggling}
      />
        </>
      )}
    </div>
  );
};

export default UsersPage;
