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
  UserPlus
} from 'lucide-react';
import api from '../../../services/api';
import { useAuth } from '../../auth/AuthContext';
import { useAdminLang } from '../context/AdminLanguageContext';
import AdminHeader from '../components/AdminHeader';
import DataTable from '../components/DataTable';
import RoleBadge from '../components/RoleBadge';
import StatusBadge from '../components/StatusBadge';
import Pagination from '../components/Pagination';
import UserDetailsModal from '../components/UserDetailsModal';
import RoleManagementModal from '../components/RoleManagementModal';
import ConfirmationDialog from '../components/ConfirmationDialog';

const UsersPage = () => {
  const { user: currentUser, isSuperAdmin } = useAuth();
  const { isRtl, t } = useAdminLang();
  const location = useLocation();

  // State
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('role') === 'user') {
      setRoleFilter('user');
    }
  }, [location.search]);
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
      showNotification('error', err.friendlyMessage || t('Failed to load user list', 'تعذر تحميل قائمة المستخدمين'));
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
      const d = new Date(dateString);
      return isRtl
        ? d.toLocaleDateString('ar-EG-u-nu-latn', { year: 'numeric', month: 'short', day: 'numeric' })
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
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
        showNotification('success', t('User role and permissions updated successfully', 'تم تعديل رتبة وصلاحية المستخدم بنجاح'));
        setRoleModalOpen(false);
        setSelectedUserRole(null);
        fetchUsers();
      }
    } catch (err) {
      showNotification('error', err.friendlyMessage || err.response?.data?.message || t('Failed to update user role', 'فشل تحديث الصلاحية'));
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
          newStatus === 'active'
            ? t('Account activated successfully', 'تم تنشيط حساب المستخدم بنجاح')
            : t('Account suspended successfully', 'تم تجميد حساب المستخدم بنجاح')
        );
        setStatusDialogOpen(false);
        setStatusDialogUser(null);
        fetchUsers();
      }
    } catch (err) {
      showNotification('error', err.friendlyMessage || err.response?.data?.message || t('Failed to change account status', 'فشل تغيير حالة الحساب'));
    } finally {
      setStatusToggling(false);
    }
  };

  // Table Columns
  const columns = [
    {
      key: 'name',
      label: t('User', 'المستخدم'),
      render: (val, row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#8B5CF6] to-[#7C3AED] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
            {val ? val.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-slate-900 truncate max-w-[170px]">{val || t('Researcher', 'باحث')}</span>
            <span className="text-xs text-slate-400 truncate max-w-[170px]">{row.email}</span>
          </div>
        </div>
      )
    },
    {
      key: 'email',
      label: t('Email Address', 'البريد الإلكتروني'),
      render: (val) => (
        <span className="text-slate-600 select-all text-xs font-medium">
          {val}
        </span>
      )
    },
    {
      key: 'role',
      label: t('Role', 'الرتبة'),
      render: (val) => <RoleBadge role={val} size="xs" />
    },
    {
      key: 'status',
      label: t('Status', 'الحالة'),
      render: (val) => <StatusBadge status={val} size="xs" />
    },
    {
      key: 'createdAt',
      label: t('Joined Date', 'تاريخ التسجيل'),
      render: (val) => (
        <span className="text-slate-500 text-xs">
          {formatDate(val)}
        </span>
      )
    },
    {
      key: 'actions',
      label: t('Actions', 'الإجراءات'),
      align: 'center',
      render: (_, row) => {
        const isSelf = currentUser?.id === row._id || currentUser?.clerkId === row.clerkId;
        const isTargetActive = row.status === 'active';

        return (
          <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            {/* View Details */}
            <button
              onClick={() => handleOpenDetails(row)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50 transition-colors cursor-pointer"
              title={t('View Details', 'عرض التفاصيل')}
            >
              <Eye className="w-4 h-4" />
            </button>

            {/* Change Role (SuperAdmin only) */}
            {isSuperAdmin && (
              <button
                onClick={() => handleOpenRoleModal(row)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 transition-colors cursor-pointer"
                title={t('Change Role', 'تعديل الصلاحية')}
              >
                <ShieldCheck className="w-4 h-4" />
              </button>
            )}

            {/* Toggle Status (Active / Suspended) */}
            {isSuperAdmin && !isSelf && (
              <button
                onClick={() => handlePromptToggleStatus(row)}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isTargetActive
                    ? 'text-slate-500 hover:text-rose-700 hover:bg-rose-50'
                    : 'text-slate-500 hover:text-emerald-700 hover:bg-emerald-50'
                }`}
                title={isTargetActive ? t('Suspend Account', 'تجميد الحساب') : t('Activate Account', 'تنشيط الحساب')}
              >
                {isTargetActive ? <UserX className="w-4 h-4 text-rose-500" /> : <UserCheck className="w-4 h-4 text-emerald-600" />}
              </button>
            )}
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-2xl shadow-lg border flex items-center gap-3 animate-in fade-in duration-200 ${
            notification.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="text-xs sm:text-sm font-bold">{notification.message}</span>
        </div>
      )}

      {/* Page Header */}
      <AdminHeader
        title={t('Users & Researchers', 'المستخدمين والباحثين')}
        subtitle={t('Manage user accounts, roles, and access permissions across the platform.', 'إدارة حسابات وصلاحيات الباحثين والطلاب عبر المنصة')}
        badge={
          <span className="px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 border border-teal-200/80 dark:border-teal-800/80 text-xs font-bold text-[#0F8F83] dark:text-teal-400">
            {total} {t('Scholars', 'باحث')}
          </span>
        }
      />

      <div className="space-y-6">
          {/* Filter Bar Card */}
          <div className="bg-white dark:bg-[#0B132B] rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
              {/* Search Box */}
              <div className="relative flex-1 max-w-md">
                <Search className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 ${isRtl ? 'right-3.5' : 'left-3.5'}`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={t('Search by name or email...', 'ابحث بالاسم أو البريد الإلكتروني...')}
                  className={`w-full h-11 ${isRtl ? 'pr-10 pl-4' : 'pl-10 pr-4'} rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:border-teal-500 font-medium`}
                />
              </div>

              {/* Role Filter */}
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(1);
                }}
                className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="">{t('All Roles', 'جميع الرتب')}</option>
                <option value="user">{t('Researcher / Student', 'باحث / طالب')}</option>
                <option value="editor">{t('Editor', 'محرر')}</option>
                <option value="admin">{t('Administrator', 'مسؤول')}</option>
                <option value="super_admin">{t('Super Admin', 'مدير عام')}</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-teal-500 cursor-pointer"
              >
                <option value="">{t('All Statuses', 'جميع الحالات')}</option>
                <option value="active">{t('Active', 'نشط')}</option>
                <option value="suspended">{t('Suspended', 'موقوف')}</option>
              </select>
            </div>

            {/* Actions: Reset & Refresh */}
            <div className="flex items-center gap-2 shrink-0">
              {(searchQuery || roleFilter || statusFilter) && (
                <button
                  onClick={handleResetFilters}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('Reset', 'إعادة ضبط')}</span>
                </button>
              )}

              <button
                onClick={fetchUsers}
                disabled={loading}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title={t('Refresh', 'تحديث')}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Data Table */}
          <DataTable
            columns={columns}
            data={users}
            loading={loading}
            keyField="_id"
            onRowClick={(row) => handleOpenDetails(row)}
            footer={
              <Pagination
                page={page}
                totalPages={totalPages}
                totalItems={total}
                pageSize={limit}
                onPageChange={(p) => setPage(p)}
              />
            }
          />
        </div>

      {/* User Details Modal */}
      {detailsModalOpen && selectedUserDetails && (
        <UserDetailsModal
          user={selectedUserDetails}
          isOpen={detailsModalOpen}
          onClose={() => {
            setDetailsModalOpen(false);
            setSelectedUserDetails(null);
          }}
        />
      )}

      {/* Role Management Modal */}
      {roleModalOpen && selectedUserRole && (
        <RoleManagementModal
          user={selectedUserRole}
          isOpen={roleModalOpen}
          onClose={() => {
            setRoleModalOpen(false);
            setSelectedUserRole(null);
          }}
          onSave={handleSaveRole}
          saving={roleSaving}
        />
      )}

      {/* Status Confirmation Dialog */}
      {statusDialogOpen && statusDialogUser && (
        <ConfirmationDialog
          isOpen={statusDialogOpen}
          onClose={() => {
            setStatusDialogOpen(false);
            setStatusDialogUser(null);
          }}
          onConfirm={handleConfirmToggleStatus}
          loading={statusToggling}
          title={statusDialogUser.status === 'active' ? t('Suspend User Account', 'تجميد حساب المستخدم') : t('Activate User Account', 'تنشيط حساب المستخدم')}
          message={
            statusDialogUser.status === 'active'
              ? t(
                  `Are you sure you want to suspend account for (${statusDialogUser.name})? The user will be prevented from accessing the platform.`,
                  `هل أنت متأكد من تجميد حساب (${statusDialogUser.name})؟ سيتم منع المستخدم من الدخول للمنصة.`
                )
              : t(
                  `Are you sure you want to activate account for (${statusDialogUser.name})?`,
                  `هل أنت متأكد من تنشيط حساب (${statusDialogUser.name})؟`
                )
          }
          confirmText={statusDialogUser.status === 'active' ? t('Suspend Account', 'تجميد الحساب') : t('Activate Account', 'تنشيط الحساب')}
          confirmVariant={statusDialogUser.status === 'active' ? 'danger' : 'primary'}
        />
      )}
    </div>
  );
};

export default UsersPage;
