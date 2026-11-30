const crypto = require('crypto');
const { pool } = require('../../config/database');

class SiteSettingsModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.websiteName = data.website_name !== undefined ? data.website_name : (data.websiteName || 'مساعد البحث الأكاديمي');
    this.websiteSubtitle = data.website_subtitle !== undefined ? data.website_subtitle : (data.websiteSubtitle || 'من الفكرة إلى البحث المتكامل');
    this.logo = data.logo || '';
    this.favicon = data.favicon || '';
    this.defaultLanguage = data.default_language || data.defaultLanguage || 'ar';
    this.timezone = data.timezone || 'Asia/Riyadh';

    // brand
    if (typeof data.brand === 'string') {
      try {
        this.brand = JSON.parse(data.brand);
      } catch (e) {
        this.brand = {};
      }
    } else {
      this.brand = data.brand || {
        primaryColor: '#0F8F83',
        secondaryColor: '#0F2747',
        accentColor: '#14b8a6'
      };
    }

    // contact
    if (typeof data.contact === 'string') {
      try {
        this.contact = JSON.parse(data.contact);
      } catch (e) {
        this.contact = {};
      }
    } else {
      this.contact = data.contact || {
        email: 'info@baxthi.com',
        phone: '+966 50 000 0000',
        address: 'المملكة العربية السعودية',
        socialLinks: {
          twitter: 'https://twitter.com',
          linkedin: 'https://linkedin.com',
          github: 'https://github.com',
          facebook: '',
          youtube: ''
        }
      };
    }

    // system
    if (typeof data.system === 'string') {
      try {
        this.system = JSON.parse(data.system);
      } catch (e) {
        this.system = {};
      }
    } else {
      this.system = data.system || {
        maintenanceMode: false,
        registrationEnabled: true,
        publicWebsiteEnabled: true,
        maintenanceTitle: 'الموقع قيد الصيانة حالياً',
        maintenanceMessage: 'نعمل حالياً على إجراء بعض التحسينات والإصلاحات لنقدم لكم تجربة بحث أكاديمي أفضل. يرجى الانتظار حتى انتهاء أعمال الصيانة.',
        maintenanceImage: '',
        maintenanceLastUpdatedByName: '',
        maintenanceLastUpdatedAt: null
      };
    }

    // tutorial videos
    if (typeof data.tutorial_videos === 'string') {
      try {
        this.tutorialVideos = JSON.parse(data.tutorial_videos);
      } catch (e) {
        this.tutorialVideos = {};
      }
    } else if (typeof data.tutorialVideos === 'string') {
      try {
        this.tutorialVideos = JSON.parse(data.tutorialVideos);
      } catch (e) {
        this.tutorialVideos = {};
      }
    } else {
      this.tutorialVideos = data.tutorialVideos || data.tutorial_videos || {
        video1: {
          videoUrl: '',
          title: 'كيف تحصل على المعلومات',
          description: 'شرح طريقة الحصول على المعلومات وتجهيزها قبل البدء في إنشاء البحث.'
        },
        video2: {
          videoUrl: '',
          title: 'كيف تستخدم المنصة لإنشاء البحث',
          description: 'شرح طريقة استخدام المنصة وتحويل المعلومات التي تم جمعها إلى بحث أكاديمي.'
        }
      };
    }

    // payment settings (stored as JSON text)
    const json = (v) => {
      if (typeof v !== 'string') return v || undefined;
      try { return JSON.parse(v) || undefined; } catch (_) { return undefined; }
    };
    this.supportSettings = json(data.support_settings !== undefined ? data.support_settings : data.supportSettings);
    this.pdfPayment = json(data.pdf_payment !== undefined ? data.pdf_payment : data.pdfPayment);

    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
    this.updatedAt = data.updated_at ? new Date(data.updated_at) : (data.updatedAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new SiteSettingsModel(row);
  }

  static async getSettings() {
    const [rows] = await pool.query('SELECT * FROM site_settings LIMIT 1');
    if (rows.length === 0) {
      const settings = new SiteSettingsModel({});
      await settings.save();
      return settings;
    }
    return SiteSettingsModel._fromRow(rows[0]);
  }

  static async countDocuments() {
    const [rows] = await pool.query('SELECT COUNT(*) as count FROM site_settings');
    return rows[0].count;
  }

  static async create(data = {}) {
    const settings = new SiteSettingsModel(data);
    await settings.save();
    return settings;
  }

  static async findOne() {
    return SiteSettingsModel.getSettings();
  }

  static async findOneAndUpdate(query = {}, update = {}, options = {}) {
    const settings = await SiteSettingsModel.getSettings();
    if (!settings) return null;

    const actualUpdate = update.$set ? { ...update, ...update.$set } : update;
    delete actualUpdate.$set;

    for (const [key, val] of Object.entries(actualUpdate)) {
      if (key.includes('.')) {
        const parts = key.split('.');
        let curr = settings;
        for (let i = 0; i < parts.length - 1; i++) {
          if (!curr[parts[i]]) curr[parts[i]] = {};
          curr = curr[parts[i]];
        }
        curr[parts[parts.length - 1]] = val;
      } else {
        settings[key] = val;
      }
    }
    await settings.save();
    return settings;
  }

  async save() {
    this.updatedAt = new Date();
    await pool.query(
      `INSERT INTO site_settings (
        id, website_name, website_subtitle, logo, favicon, default_language, timezone,
        brand, contact, system, tutorial_videos, support_settings, pdf_payment, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        website_name = VALUES(website_name),
        website_subtitle = VALUES(website_subtitle),
        logo = VALUES(logo),
        favicon = VALUES(favicon),
        default_language = VALUES(default_language),
        timezone = VALUES(timezone),
        brand = VALUES(brand),
        contact = VALUES(contact),
        system = VALUES(system),
        tutorial_videos = VALUES(tutorial_videos),
        support_settings = VALUES(support_settings),
        pdf_payment = VALUES(pdf_payment),
        updated_at = VALUES(updated_at)`,
      [
        this.id,
        this.websiteName,
        this.websiteSubtitle,
        this.logo,
        this.favicon,
        this.defaultLanguage,
        this.timezone,
        JSON.stringify(this.brand || {}),
        JSON.stringify(this.contact || {}),
        JSON.stringify(this.system || {}),
        JSON.stringify(this.tutorialVideos || {}),
        this.supportSettings ? JSON.stringify(this.supportSettings) : null,
        this.pdfPayment ? JSON.stringify(this.pdfPayment) : null,
        this.createdAt,
        this.updatedAt
      ]
    );
    return this;
  }

  toJSON() {
    return {
      _id: this.id,
      id: this.id,
      websiteName: this.websiteName,
      websiteSubtitle: this.websiteSubtitle,
      logo: this.logo,
      favicon: this.favicon,
      defaultLanguage: this.defaultLanguage,
      timezone: this.timezone,
      brand: this.brand,
      contact: this.contact,
      system: this.system,
      tutorialVideos: this.tutorialVideos,
      supportSettings: this.supportSettings,
      pdfPayment: this.pdfPayment,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }
}

module.exports = SiteSettingsModel;
