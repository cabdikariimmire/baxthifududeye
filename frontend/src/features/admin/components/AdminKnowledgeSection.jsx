import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Search,
  Plus,
  Edit2,
  Trash2,
  Video,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Tag,
  BookOpen,
  Filter,
  RefreshCw,
  AlertCircle,
  X,
  Save,
  Layers,
  ArrowUpDown
} from 'lucide-react';
import api from '../../../services/api';
import ConfirmationDialog from '../components/ConfirmationDialog';

const CATEGORIES = [
  { id: 'all', label: 'كافة التصنيفات' },
  { id: 'خطوات البحث', label: 'خطوات البحث (1-9)' },
  { id: 'الحواشي والتوثيق', label: 'الحواشي والتوثيق' },
  { id: 'إرشادات المنصة', label: 'إرشادات المنصة' },
  { id: 'الهيكلية الأكاديمية', label: 'الهيكلية الأكاديمية' },
  { id: 'الأسئلة الشائعة', label: 'الأسئلة الشائعة' },
  { id: 'استكشاف الأخطاء', label: 'استكشاف الأخطاء' }
];

const AdminKnowledgeSection = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [notification, setNotification] = useState(null);

  // Modal State for Add / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [modalSaving, setModalSaving] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    category: 'خطوات البحث',
    question: '',
    answer: '',
    keywords: '',
    relatedVideo: 'none',
    priority: 50,
    isActive: true
  });

  // Delete State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [targetDeleteId, setTargetDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchKnowledge = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (selectedCategory && selectedCategory !== 'all') {
        params.category = selectedCategory;
      }
      if (searchQuery.trim()) {
        params.q = searchQuery.trim();
      }

      const res = await api.get('/admin/knowledge', { params });
      if (res.data?.success) {
        setEntries(res.data.data.entries || []);
      }
    } catch (err) {
      console.error('Failed to fetch knowledge entries:', err);
      showNotification('error', err.friendlyMessage || 'تعذر تحميل قاعدة المعرفة');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    fetchKnowledge();
  }, [fetchKnowledge]);

  // Open modal for Create
  const handleOpenCreate = () => {
    setEditingEntry(null);
    setFormData({
      title: '',
      category: 'خطوات البحث',
      question: '',
      answer: '',
      keywords: '',
      relatedVideo: 'none',
      priority: 50,
      isActive: true
    });
    setIsModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEdit = (entry) => {
    setEditingEntry(entry);
    setFormData({
      title: entry.title || '',
      category: entry.category || 'خطوات البحث',
      question: entry.question || '',
      answer: entry.answer || '',
      keywords: Array.isArray(entry.keywords) ? entry.keywords.join(', ') : '',
      relatedVideo: entry.relatedVideo || 'none',
      priority: entry.priority || 50,
      isActive: entry.isActive !== false
    });
    setIsModalOpen(true);
  };

  // Save entry (Create or Update)
  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.question.trim() || !formData.answer.trim()) {
      showNotification('error', 'يرجى ملء جميع الحقول الإلزامية (العنوان، السؤال، الإجابة)');
      return;
    }

    setModalSaving(true);
    try {
      const payload = {
        ...formData,
        keywords: formData.keywords
          ? formData.keywords.split(/[,،]/).map((k) => k.trim()).filter(Boolean)
          : []
      };

      if (editingEntry) {
        await api.put(`/admin/knowledge/${editingEntry._id}`, payload);
        showNotification('success', 'تم تحديث المعرفة بنجاح');
      } else {
        await api.post('/admin/knowledge', payload);
        showNotification('success', 'تمت إضافة المعرفة الجديدة بنجاح');
      }

      setIsModalOpen(false);
      fetchKnowledge();
    } catch (err) {
      console.error('Save knowledge error:', err);
      showNotification('error', err.friendlyMessage || 'تعذر حفظ المعرفة');
    } finally {
      setModalSaving(false);
    }
  };

  // Toggle active status switch
  const handleToggleActive = async (entry) => {
    try {
      const updatedStatus = !entry.isActive;
      await api.put(`/admin/knowledge/${entry._id}`, { isActive: updatedStatus });
      setEntries((prev) =>
        prev.map((item) =>
          item._id === entry._id ? { ...item, isActive: updatedStatus } : item
        )
      );
      showNotification(
        'success',
        updatedStatus ? 'تم تفعيل المعرفة' : 'تم تعطيل المعرفة مؤقتاً'
      );
    } catch (err) {
      showNotification('error', 'فشل تغيير حالة التفعيل');
    }
  };

  // Confirm delete
  const handleConfirmDelete = async () => {
    if (!targetDeleteId) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/knowledge/${targetDeleteId}`);
      showNotification('success', 'تم حذف المعرفة بنجاح');
      setDeleteModalOpen(false);
      setTargetDeleteId(null);
      fetchKnowledge();
    } catch (err) {
      showNotification('error', 'فشل حذف المعرفة');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 font-cairo" dir="rtl">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-xl flex items-center gap-3 text-xs sm:text-sm font-bold shadow-xs ${
            notification.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Header & Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              قاعدة معرفة مساعد الذكاء الاصطناعي
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-tajawal mt-1 pr-11">
            إدارة وتدريب المساعد الأكاديمي على معلومات الموقع، خطوات إعداد البحث، الحواشي، والفيديوهات التعليمية
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F8F83] hover:bg-[#0c746a] text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-md cursor-pointer transition-all shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة معرفة جديدة</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col sm:flex-row items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالعنوان، السؤال، الكلمات المفتاحية..."
            className="w-full h-10 pr-9 pl-4 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-800 font-medium focus:outline-none focus:border-[#0F8F83] focus:bg-white focus:ring-1 focus:ring-[#0F8F83]"
          />
        </div>

        {/* Category Pills Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto [scrollbar-width:none]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#E6F4F1] border border-[#0F8F83] text-[#0F8F83]'
                  : 'bg-slate-50 border border-slate-200/70 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Entries List Cards */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400 text-xs sm:text-sm font-medium flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-[#0F8F83]" />
          <span>جاري تحميل قاعدة المعرفة...</span>
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400 space-y-2">
          <HelpCircle className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-600">لا توجد معارف مطابقة للبحث</p>
          <p className="text-xs text-slate-400 font-tajawal">
            يمكنك إضافة معرفة جديدة أو تغيير فلاتر التصنيف.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <div
              key={entry._id}
              className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-xs transition-all hover:shadow-md ${
                entry.isActive
                  ? 'border-slate-200/80'
                  : 'border-slate-200/60 bg-slate-50/50 opacity-75'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-black text-[#0F8F83] bg-teal-50 border border-teal-100 px-2.5 py-0.5 rounded-lg">
                      {entry.category}
                    </span>
                    <h4 className="text-sm sm:text-base font-black text-slate-900">
                      {entry.title}
                    </h4>
                    {entry.relatedVideo && entry.relatedVideo !== 'none' && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                        <Video className="w-3 h-3" />
                        {entry.relatedVideo === 'video1'
                          ? 'فيديو 1: البحث عن المعلومات'
                          : 'فيديو 2: استخدام الموقع'}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-slate-600">
                    السؤال الشائع: <span className="text-slate-800 font-medium">"{entry.question}"</span>
                  </p>
                </div>

                {/* Status Switch & Actions */}
                <div className="flex items-center gap-2 self-end sm:self-center">
                  {/* Active Toggle */}
                  <button
                    onClick={() => handleToggleActive(entry)}
                    title={entry.isActive ? 'تعطيل المعرفة' : 'تفعيل المعرفة'}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                      entry.isActive
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                        : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        entry.isActive ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    ></span>
                    <span>{entry.isActive ? 'مفعل' : 'معطل'}</span>
                  </button>

                  {/* Edit */}
                  <button
                    onClick={() => handleOpenEdit(entry)}
                    className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
                    title="تعديل"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => {
                      setTargetDeleteId(entry._id);
                      setDeleteModalOpen(true);
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Answer Preview */}
              <div className="pt-3 text-xs sm:text-sm text-slate-700 font-tajawal leading-relaxed">
                <p className="line-clamp-3">{entry.answer}</p>
              </div>

              {/* Keywords Tag List */}
              {Array.isArray(entry.keywords) && entry.keywords.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-3 mt-3 border-t border-slate-100/70">
                  <span className="text-[11px] font-bold text-slate-400">الكلمات المفتاحية:</span>
                  {entry.keywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] sm:text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Knowledge Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83]">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h3 className="text-base font-black text-slate-900">
                  {editingEntry ? 'تعديل المعرفة' : 'إضافة معرفة جديدة للمساعد'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveEntry} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
              {/* Field 1: Title */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-bold text-slate-800 block">
                  عنوان المعرفة *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="مثال: توثيق وإضافة الحواشي في الخطوة 4"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 font-medium focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                />
              </div>

              {/* Field 2 & 3: Category & Related Video */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs sm:text-sm font-bold text-slate-800 block">
                    التصنيف *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 font-medium focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                  >
                    <option value="خطوات البحث">خطوات البحث (1-9)</option>
                    <option value="الحواشي والتوثيق">الحواشي والتوثيق</option>
                    <option value="إرشادات المنصة">إرشادات المنصة</option>
                    <option value="الهيكلية الأكاديمية">الهيكلية الأكاديمية</option>
                    <option value="الأسئلة الشائعة">الأسئلة الشائعة</option>
                    <option value="استكشاف الأخطاء">استكشاف الأخطاء</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs sm:text-sm font-bold text-slate-800 block">
                    ربط فيديو تعليمي (اختياري)
                  </label>
                  <select
                    value={formData.relatedVideo}
                    onChange={(e) => setFormData({ ...formData, relatedVideo: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 font-medium focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                  >
                    <option value="none">بدون فيديو</option>
                    <option value="video1">فيديو 1: كيفية البحث عن المعلومات</option>
                    <option value="video2">فيديو 2: كيفية استخدام الموقع</option>
                  </select>
                </div>
              </div>

              {/* Field 4: Question / Topic */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-bold text-slate-800 block">
                  السؤال الشائع أو الموضوع المتوقع *
                </label>
                <input
                  type="text"
                  required
                  value={formData.question}
                  onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                  placeholder="مثال: كيف أضيف حاشية أو هامش في المطلب؟"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 font-medium focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                />
              </div>

              {/* Field 5: Approved Answer */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-bold text-slate-800 block">
                  الإجابة المعتمدة (سيستخدمها الذكاء الاصطناعي للإجابة على الباحثين) *
                </label>
                <textarea
                  rows={5}
                  required
                  value={formData.answer}
                  onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
                  placeholder="اكتب الإجابة الدقيقة المعتمدة هنا. يدعم المساعد التنسيق والتنقيط."
                  className="w-full p-3.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 font-tajawal leading-relaxed focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                />
              </div>

              {/* Field 6: Keywords */}
              <div className="space-y-1.5">
                <label className="text-xs sm:text-sm font-bold text-slate-800 block">
                  الكلمات المفتاحية (مفصولة بفواصل)
                </label>
                <input
                  type="text"
                  value={formData.keywords}
                  onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                  placeholder="حاشية، footnote، هامش، توثيق، مصدر، رقم"
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-800 font-medium focus:outline-none focus:border-[#0F8F83] focus:ring-1 focus:ring-[#0F8F83]"
                />
                <p className="text-[11px] text-slate-400 font-tajawal">
                  تساعد الكلمات المفتاحية في مطابقة استفسارات الباحثين بالعربية والصومالية والإنجليزية.
                </p>
              </div>

              {/* Field 7: Active status toggle */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <div>
                  <span className="text-xs sm:text-sm font-bold text-slate-800 block">
                    تفعيل المعرفة
                  </span>
                  <span className="text-xs text-slate-500 font-tajawal">
                    هل ترغب في أن يعتمد المساعد الذكي على هذه المعرفة فوراً؟
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                  className={`w-12 h-7 rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                    formData.isActive ? 'bg-[#0F8F83]' : 'bg-slate-300'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform duration-200 ${
                      formData.isActive ? '-translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs sm:text-sm font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="px-5 py-2.5 rounded-xl bg-[#0F8F83] hover:bg-[#0c746a] text-white text-xs sm:text-sm font-bold shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {modalSaving ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>{editingEntry ? 'حفظ التعديلات' : 'إضافة المعرفة'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setTargetDeleteId(null);
        }}
        onConfirm={handleConfirmDelete}
        title="تأكيد حذف المعرفة"
        message="هل أنت متأكد من رغبتك في حذف هذا العنصر نهائياً من قاعدة المعرفة؟ لن يتمكن المساعد من استخدامه بعد الحذف."
        confirmText="حذف نهائي"
        cancelText="إلغاء"
        type="danger"
        loading={deleting}
      />
    </div>
  );
};

export default AdminKnowledgeSection;
