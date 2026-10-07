import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Headphones,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Send,
  User,
  Bot,
  ShieldCheck,
  RefreshCw,
  Mail,
  ExternalLink,
  MessageSquare,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  FolderOpen
} from 'lucide-react';
import api from '../../../services/api';
import EmptyState from '../components/EmptyState';

const STATUS_FILTERS = [
  { id: 'all', label: 'كافة المحادثات' },
  { id: 'waiting_admin', label: 'بانتظار رد الإدارة' },
  { id: 'active', label: 'محادثات جارية' },
  { id: 'resolved', label: 'المحادثات المحلولة' }
];

const AdminSupportSection = () => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('waiting_admin');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedConv, setSelectedConv] = useState(null);
  const [loadingConvDetail, setLoadingConvDetail] = useState(false);

  // Admin reply state
  const [replyText, setReplyText] = useState('');
  const [sendEmailNotification, setSendEmailNotification] = useState(true);
  const [sendingReply, setSendingReply] = useState(false);
  const [notification, setNotification] = useState(null);

  const messagesEndRef = useRef(null);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchConversations = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (statusFilter && statusFilter !== 'all') {
        params.status = statusFilter;
      }
      if (searchQuery.trim()) {
        params.q = searchQuery.trim();
      }

      const res = await api.get('/admin/support/conversations', { params });
      if (res.data?.success) {
        const convList = res.data.data.conversations || [];
        setConversations(convList);

        // If selected conversation is in list, update it; otherwise select first if available
        if (selectedConv) {
          const updated = convList.find((c) => c._id === selectedConv._id);
          if (updated) setSelectedConv(updated);
        } else if (convList.length > 0) {
          setSelectedConv(convList[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch support conversations:', err);
      showNotification('error', err.friendlyMessage || 'تعذر تحميل محادثات الدعم');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, selectedConv]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Load complete conversation details when selection changes
  const handleSelectConversation = async (conv) => {
    setSelectedConv(conv);
    try {
      setLoadingConvDetail(true);
      const res = await api.get(`/admin/support/conversations/${conv._id}`);
      if (res.data?.success && res.data.data?.conversation) {
        setSelectedConv(res.data.data.conversation);
      }
    } catch (err) {
      console.error('Failed to load conversation details:', err);
    } finally {
      setLoadingConvDetail(false);
    }
  };

  // Scroll to bottom of chat
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [selectedConv?.messages]);

  // Send admin reply
  const handleSendAdminReply = async (e) => {
    e.preventDefault();
    if (!selectedConv || !replyText.trim() || sendingReply) return;

    setSendingReply(true);
    try {
      const res = await api.post(`/admin/support/conversations/${selectedConv._id}/reply`, {
        text: replyText.trim(),
        sendEmail: sendEmailNotification
      });

      if (res.data?.success) {
        setReplyText('');
        showNotification('success', 'تم إرسال رد الإدارة بنجاح');
        // Refresh conversation detail
        const updatedRes = await api.get(`/admin/support/conversations/${selectedConv._id}`);
        if (updatedRes.data?.success && updatedRes.data.data?.conversation) {
          setSelectedConv(updatedRes.data.data.conversation);
        }
        fetchConversations();
      }
    } catch (err) {
      console.error('Failed to send admin reply:', err);
      showNotification('error', err.friendlyMessage || 'تعذر إرسال الرد');
    } finally {
      setSendingReply(false);
    }
  };

  // Update status (e.g. resolve or reopen)
  const handleUpdateStatus = async (newStatus) => {
    if (!selectedConv) return;
    try {
      const res = await api.patch(`/admin/support/conversations/${selectedConv._id}/status`, {
        status: newStatus
      });

      if (res.data?.success) {
        setSelectedConv((prev) => ({ ...prev, status: newStatus }));
        showNotification(
          'success',
          newStatus === 'resolved' ? 'تم تعليم المحادثة كمحلولة' : 'تم تغيير حالة المحادثة'
        );
        fetchConversations();
      }
    } catch (err) {
      showNotification('error', 'تعذر تحديث حالة المحادثة');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'waiting_admin':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
            <Clock className="w-3 h-3 text-amber-600" />
            بانتظار الرد
          </span>
        );
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-lg">
            <MessageSquare className="w-3 h-3 text-teal-600" />
            جارية
          </span>
        );
      case 'resolved':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-lg">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            محلولة
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-lg">
            مفتوحة
          </span>
        );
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

      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#0F8F83] shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              محادثات الدعم الفني وتصعيد المساعد الذكي
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 font-tajawal mt-1 pr-11">
            متابعة استفسارات الباحثين التي تم تصعيدها من المساعد، ومعاينة سياق خطوة البحث والرد المباشر
          </p>
        </div>

        <button
          onClick={fetchConversations}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-bold shadow-2xs cursor-pointer transition-all shrink-0"
        >
          <RefreshCw className="w-4 h-4 text-slate-500" />
          <span>تحديث المحادثات</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم المستخدم، البريد، أو نص الرسالة..."
            className="w-full h-10 pr-9 pl-4 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-800 font-medium focus:outline-none focus:border-[#0F8F83] focus:bg-white focus:ring-1 focus:ring-[#0F8F83]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto [scrollbar-width:none]">
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.id}
              onClick={() => setStatusFilter(filter.id)}
              className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                statusFilter === filter.id
                  ? 'bg-[#E6F4F1] border border-[#0F8F83] text-[#0F8F83]'
                  : 'bg-slate-50 border border-slate-200/70 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 2-Column Split: Conversations List (Right) & Chat Detail (Left) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Conversations List Column (~40% on Desktop) */}
        <div className="lg:col-span-5 space-y-3">
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center text-slate-400 text-xs sm:text-sm font-medium flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-[#0F8F83]" />
              <span>جاري تحميل المحادثات...</span>
            </div>
          ) : conversations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-slate-400 space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-slate-600">لا توجد محادثات مطابقة</p>
              <p className="text-xs text-slate-400 font-tajawal">
                عندما يطلب أي باحث التواصل مع المشرف ستظهر المحادثة هنا فوراً.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {conversations.map((conv) => {
                const isSelected = selectedConv?._id === conv._id;
                return (
                  <div
                    key={conv._id}
                    onClick={() => handleSelectConversation(conv)}
                    className={`bg-white rounded-2xl border p-4 cursor-pointer transition-all duration-150 ${
                      isSelected
                        ? 'border-[#0F8F83] ring-2 ring-[#0F8F83]/15 shadow-sm'
                        : 'border-slate-200/80 hover:border-slate-300 shadow-2xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-teal-50 text-[#0F8F83] flex items-center justify-center font-bold text-xs shrink-0">
                          <User className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                            {conv.userName || 'باحث'}
                          </h4>
                          <span className="text-[11px] text-slate-400 font-medium truncate block">
                            {conv.userEmail || 'غير مسجل'}
                          </span>
                        </div>
                      </div>
                      {getStatusBadge(conv.status)}
                    </div>

                    {/* Step Context Pill */}
                    {conv.currentStep && (
                      <div className="my-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md truncate max-w-full">
                          <BookOpen className="w-3 h-3 text-slate-500 shrink-0" />
                          <span className="truncate">{conv.currentStep}</span>
                        </span>
                      </div>
                    )}

                    {/* Last message preview */}
                    <p className="text-xs text-slate-600 line-clamp-2 font-tajawal mt-1">
                      {conv.lastMessagePreview || 'بدء محادثة جديدة'}
                    </p>

                    <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-100 text-[10px] text-slate-400 font-medium">
                      <span>
                        {conv.updatedAt
                          ? new Date(conv.updatedAt).toLocaleDateString('ar-SA', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : ''}
                      </span>
                      <span>{conv.messages?.length || 0} رسائل</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Conversation Detail & Reply View (~60% on Desktop) */}
        <div className="lg:col-span-7">
          {selectedConv ? (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col h-[650px] overflow-hidden">
              {/* Detail Header with User & Step Context */}
              <div className="p-4 bg-slate-50/90 border-b border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-teal-100/70 text-[#0F8F83] flex items-center justify-center shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">
                          {selectedConv.userName || 'الباحث'}
                        </h3>
                        {getStatusBadge(selectedConv.status)}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-tajawal">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{selectedConv.userEmail || 'لا يوجد بريد مسجل'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Status Toggle Button */}
                  <div>
                    {selectedConv.status === 'resolved' ? (
                      <button
                        onClick={() => handleUpdateStatus('active')}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer transition-colors shadow-2xs"
                      >
                        إعادة فتح المحادثة
                      </button>
                    ) : (
                      <button
                        onClick={() => handleUpdateStatus('resolved')}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors shadow-2xs flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>تعليم كمحلولة</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Research & Step Context Banner */}
                <div className="bg-white rounded-xl border border-slate-200/70 p-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-600 font-medium">
                  {selectedConv.currentStep && (
                    <span className="font-bold text-slate-800">
                      📍 الخطوة: {selectedConv.currentStep}
                    </span>
                  )}
                  {selectedConv.currentContext?.mabhath && (
                    <span className="text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md font-bold text-[11px]">
                      {selectedConv.currentContext.mabhath}
                    </span>
                  )}
                  {selectedConv.currentContext?.matlab && (
                    <span className="text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md text-[11px]">
                      {selectedConv.currentContext.matlab}
                    </span>
                  )}
                  {selectedConv.researchId && (
                    <a
                      href={`/research/${selectedConv.researchId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mr-auto inline-flex items-center gap-1 text-[11px] font-bold text-[#0F8F83] hover:underline"
                    >
                      <span>معاينة مشروع البحث</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>

              {/* Messages History Stream */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50 [scrollbar-width:thin]">
                {selectedConv.messages?.map((msg, idx) => {
                  const isUser = msg.sender === 'user';
                  const isAdmin = msg.sender === 'admin';

                  return (
                    <div
                      key={idx}
                      className={`flex flex-col ${
                        isUser ? 'items-start' : 'items-end'
                      } space-y-1`}
                    >
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 pr-1">
                        {isUser ? (
                          <span className="text-slate-600">{selectedConv.userName || 'الباحث'}</span>
                        ) : isAdmin ? (
                          <span className="text-emerald-700 font-black flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3" />
                            {msg.senderName || 'رد المشرف الأكاديمي'}
                          </span>
                        ) : (
                          <span className="text-[#0F8F83] flex items-center gap-1">
                            <Bot className="w-3 h-3" />
                            مساعد البحث الذكي
                          </span>
                        )}
                        <span className="text-[10px]">
                          {msg.timestamp
                            ? new Date(msg.timestamp).toLocaleTimeString('ar-SA', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })
                            : ''}
                        </span>
                      </div>

                      <div
                        className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed shadow-2xs ${
                          isUser
                            ? 'bg-white border border-slate-200 text-slate-800 rounded-br-xs'
                            : isAdmin
                            ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-bl-xs'
                            : 'bg-teal-50/70 border border-teal-200/70 text-teal-950 rounded-bl-xs'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Admin Reply Composer Form */}
              <form
                onSubmit={handleSendAdminReply}
                className="p-3.5 bg-white border-t border-slate-200 space-y-2.5"
              >
                {/* Optional Email Notification Toggle */}
                {selectedConv.userEmail && (
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={sendEmailNotification}
                      onChange={(e) => setSendEmailNotification(e.target.checked)}
                      className="w-4 h-4 rounded text-[#0F8F83] border-slate-300 focus:ring-[#0F8F83]"
                    />
                    <span className="text-xs text-slate-600 font-medium">
                      إرسال إشعار فوري إلى بريد المستخدم المسجل ({selectedConv.userEmail})
                    </span>
                  </label>
                )}

                <div className="flex items-center gap-2">
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="اكتب ردك كإدارة ومشرف أكاديمي هنا (سيظهر فوراً للباحث داخل المساعد)..."
                    className="flex-1 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-800 font-medium focus:outline-none focus:border-[#0F8F83] focus:bg-white focus:ring-1 focus:ring-[#0F8F83] transition-all resize-none"
                  />
                  <button
                    type="submit"
                    disabled={!replyText.trim() || sendingReply}
                    className="px-5 py-3 rounded-xl bg-[#0F8F83] hover:bg-[#0c746a] text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs shrink-0 self-stretch justify-center"
                  >
                    {sendingReply ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4 rotate-180" />
                    )}
                    <span>إرسال الرد</span>
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-16 text-center text-slate-400 space-y-2 h-[650px] flex flex-col items-center justify-center">
              <Headphones className="w-10 h-10 text-slate-300" />
              <p className="text-sm font-bold text-slate-600">اختر محادثة لمعاينتها</p>
              <p className="text-xs text-slate-400 font-tajawal">
                يمكنك الرد المباشر على الباحث ومتابعة سياق بحثه بدقة.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSupportSection;
