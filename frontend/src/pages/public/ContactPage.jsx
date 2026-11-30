import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  Mail,
  User,
  MessageSquare,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  Shield,
  HelpCircle,
  ArrowLeft,
  ArrowRight,
  Phone
} from 'lucide-react';
import api from '../../services/api';
import Footer from '../../components/common/Footer';
import '../../styles/contact.css';

const ContactPage = () => {
  const { i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setErrorMessage('يرجى تعبئة جميع الحقول المطلوبة');
      return;
    }

    if (message.trim().length < 10) {
      setErrorMessage('يرجى كتابة رسالة توضيحية لا تقل عن ١٠ أحرف');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/public/contact', {
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim()
      });

      setSuccessMessage(res.data?.message || 'تم إرسال رسالتك بنجاح. شكراً لتواصلك معنا.');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      const resp = err.response?.data;
      setErrorMessage(resp?.message || 'تعذر إرسال الرسالة، يرجى المحاولة في وقت لاحق');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bax-contact" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* 1. Panoramic Campus Hero Header */}
      <section className="bax-contact-hero">
        <img
          src="/images/campus-hero-panorama.jpg"
          alt="الحرم الجامعي — تواصل معنا"
          className="bax-contact-hero-bg"
        />
        <div className="bax-contact-hero-overlay" aria-hidden="true" />

        <motion.div
          className="bax-contact-hero-inner"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="bax-contact-breadcrumb">
            <Link to="/">الرئيسية</Link>
            <span>/</span>
            <span>تواصل معنا</span>
          </div>

          <div className="bax-contact-emblem">
            <MessageSquare className="w-7 h-7" />
          </div>

          <h1 className="bax-contact-title">يسعدنا الاستماع إليك</h1>
          <p className="bax-contact-subtitle">
            لديك استفسار حول استخدام المنصة، اقتراح لتطوير الأدوات، أو ترغب في تنسيق شراكة أكاديمية؟ لا تتردد في مراسلتنا.
          </p>
        </motion.div>
      </section>

      {/* 2. Main 12-Column Asymmetric Content */}
      <main className="bax-contact-container">
        <div className="bax-contact-grid">
          {/* Start Column: Support Info Card (5 cols) */}
          <motion.aside
            className="bax-contact-info-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
          >
            <div className="bax-contact-accent-rail" />
            <h2 className="bax-contact-info-head">معلومات الدعم الأكاديمي</h2>

            <div className="bax-contact-info-list">
              <div className="bax-contact-info-row">
                <div className="bax-contact-info-icon">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <strong className="bax-contact-info-title">أوقات المراجعة والرد</strong>
                  <p className="bax-contact-info-desc">
                    يتم الرد على كافة الاستفسارات الأكاديمية والتقنية خلال ٢٤ إلى ٤٨ ساعة عمل.
                  </p>
                </div>
              </div>

              <div className="bax-contact-info-row">
                <div className="bax-contact-info-icon">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <strong className="bax-contact-info-title">خصوصية الباحثين</strong>
                  <p className="bax-contact-info-desc">
                    بياناتك ومحتوى استفسارك محمية بالكامل ولا يتم مشاركتها مع أي جهة خارجية.
                  </p>
                </div>
              </div>

              <div className="bax-contact-info-row">
                <div className="bax-contact-info-icon">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <strong className="bax-contact-info-title">البريد الرسمي للدعم</strong>
                  <a
                    href="mailto:support@baxthifududeye.online"
                    className="bax-contact-email-link"
                  >
                    support@baxthifududeye.online
                  </a>
                </div>
              </div>

              <div className="bax-contact-info-row">
                <div className="bax-contact-info-icon">
                  <Phone className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <strong className="bax-contact-info-title">فريق التأسيس والتواصل المباشر</strong>
                  <div className="mt-2 space-y-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="block font-bold text-[#0F5C4F] mb-1">المؤسس المشارك (Co-Founder)</span>
                      <a href="https://wa.me/252618277158" target="_blank" rel="noopener noreferrer" className="block font-bold text-slate-800 hover:text-[#0F5C4F]" dir="ltr">+252618277158</a>
                      <a href="mailto:abdikrimmireahmd@gmail.com" className="block text-slate-600 hover:text-[#0F5C4F] truncate" dir="ltr">abdikrimmireahmd@gmail.com</a>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="block font-bold text-[#0F5C4F] mb-1">صاحب الفكرة والمؤسس (Founder &amp; Idea)</span>
                      <a href="https://wa.me/252610487294" target="_blank" rel="noopener noreferrer" className="block font-bold text-slate-800 hover:text-[#0F5C4F]" dir="ltr">+252610487294</a>
                      <a href="mailto:hassanabdulahiahmed@gmail.com" className="block text-slate-600 hover:text-[#0F5C4F] truncate" dir="ltr">hassanabdulahiahmed@gmail.com</a>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="bax-contact-faq-box">
              <p className="bax-contact-faq-text">
                إذا كان لديك استفسار عاجل متعلق بتفعيل الحساب أو استخدام المنصة، يمكنك مراجعة الأسئلة الشائعة أولاً.
              </p>
              <Link to="/faq" className="bax-contact-faq-link">
                <HelpCircle className="w-4 h-4" />
                <span>تصفح الأسئلة الشائعة</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </Link>
            </div>
          </motion.aside>

          {/* End Column: Spacious Contact Form Card (7 cols) */}
          <motion.section
            className="bax-contact-form-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.12 }}
          >
            <div className="bax-contact-form-head">
              <h2 className="bax-contact-form-title">أرسل لنا رسالتك</h2>
              <p className="bax-contact-form-sub">
                املأ النموذج التالي وسيتواصل معك فريق الدعم في أقرب وقت
              </p>
            </div>

            {successMessage && (
              <div className="bax-contact-alert success" role="status">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div className="bax-contact-alert error" role="alert">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="bax-contact-form" noValidate>
              <div className="bax-contact-row-2">
                {/* Name */}
                <div className="bax-contact-field">
                  <label htmlFor="contact-name" className="bax-contact-label">
                    الاسم الكريم
                  </label>
                  <div className="bax-contact-input-wrap">
                    <span className="bax-contact-input-icon">
                      <User className="w-4 h-4" />
                    </span>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="محمد عبد الله"
                      required
                      className="bax-contact-input with-icon"
                    />
                  </div>
                </div>

                {/* Email */}
                <div className="bax-contact-field">
                  <label htmlFor="contact-email" className="bax-contact-label">
                    البريد الإلكتروني للرد
                  </label>
                  <div className="bax-contact-input-wrap">
                    <span className="bax-contact-input-icon">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="scholar@university.edu"
                      required
                      className="bax-contact-input with-icon"
                    />
                  </div>
                </div>
              </div>

              {/* Subject */}
              <div className="bax-contact-field">
                <label htmlFor="contact-subject" className="bax-contact-label">
                  موضوع الرسالة
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="مثال: استفسار عن تنسيق الحواشي / اقتراح ميزة"
                  required
                  className="bax-contact-input"
                />
              </div>

              {/* Message */}
              <div className="bax-contact-field">
                <label htmlFor="contact-message" className="bax-contact-label">
                  تفاصيل الرسالة
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="اكتب تفاصيل استفسارك أو ملاحظاتك هنا..."
                  required
                  className="bax-contact-textarea"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="bax-contact-submit"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>جاري إرسال الرسالة...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>إرسال الرسالة</span>
                  </>
                )}
              </button>
            </form>
          </motion.section>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ContactPage;
