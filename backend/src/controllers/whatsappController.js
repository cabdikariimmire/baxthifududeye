const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const whatsappService = require('../services/whatsapp/whatsappService');

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
}

/**
 * POST /api/auth/onboarding/send-otp
 * Generates a 6-digit OTP and sends it to the user's WhatsApp number
 */
const sendOnboardingOtp = async (req, res, next) => {
  try {
    const { fullName, phone } = req.body || {};
    const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
    const normalizedPhone = whatsappService.normalizePhone(phone);

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_NAME',
        message: 'يرجى إدخال الاسم الكامل بشكل صحيح'
      });
    }

    if (!normalizedPhone || normalizedPhone.length < 8) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_PHONE',
        message: 'يرجى إدخال رقم واتساب صحيح مع رمز الدولة (مثال: +25261xxxxxxx)'
      });
    }

    const waStatus = whatsappService.getStatus();
    if (waStatus.status !== 'connected') {
      return res.status(503).json({
        success: false,
        code: 'WHATSAPP_NOT_READY',
        message: 'خدمة التحقق عبر واتساب غير متصلة حالياً من لوحة الإدارة. يرجى إبلاغ المسؤول.'
      });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpHash = hashOtp(otp);
    const expires = new Date(Date.now() + 10 * 60 * 1000);

    await User.updateOne(
      { _id: req.user._id },
      {
        $set: {
          name: cleanName,
          phone: normalizedPhone,
          whatsappOtpHash: otpHash,
          whatsappOtpExpires: expires
        }
      }
    );

    const msg =
      `مرحباً ${cleanName} 👋\n\n` +
      `رمز التحقق الخاص بك في منصة *مساعد البحث الأكاديمي (Baxthi)* هو:\n` +
      `*${otp}*\n\n` +
      `صالح لمدة 10 دقائق.\n` +
      `Koodhkaaga xaqiijinta waa: *${otp}*`;

    await whatsappService.sendMessage(normalizedPhone, msg);

    return res.json({
      success: true,
      message: 'تم إرسال رمز التحقق (OTP) إلى رقم الواتساب الخاص بك',
      data: { phone: normalizedPhone }
    });
  } catch (err) {
    if (err.message === 'WHATSAPP_NOT_CONNECTED') {
      return res.status(503).json({
        success: false,
        code: 'WHATSAPP_NOT_READY',
        message: 'خدمة واتساب غير متصلة حالياً'
      });
    }
    return next(err);
  }
};

/**
 * POST /api/auth/onboarding/verify-otp
 * Verifies the 6-digit WhatsApp OTP and marks user as onboarded
 */
const verifyOnboardingOtp = async (req, res, next) => {
  try {
    const { fullName, phone, otp } = req.body || {};
    const cleanOtp = String(otp || '').trim();

    if (!cleanOtp || cleanOtp.length < 4) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_OTP',
        message: 'يرجى إدخال رمز التحقق المكون من 6 أرقام'
      });
    }

    const user = await User.findById(req.user._id).select('+whatsappOtpHash +whatsappOtpExpires');
    if (!user || !user.whatsappOtpHash || !user.whatsappOtpExpires) {
      return res.status(400).json({
        success: false,
        code: 'OTP_NOT_REQUESTED',
        message: 'يرجى طلب رمز تحقق جديد أولاً'
      });
    }

    if (new Date(user.whatsappOtpExpires).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        code: 'OTP_EXPIRED',
        message: 'انتهت صلاحية الرمز. يرجى طلب رمز جديد'
      });
    }

    if (hashOtp(cleanOtp) !== user.whatsappOtpHash) {
      return res.status(400).json({
        success: false,
        code: 'OTP_MISMATCH',
        message: 'رمز التحقق غير صحيح'
      });
    }

    const cleanName = typeof fullName === 'string' && fullName.trim().length >= 2 ? fullName.trim() : user.name;
    const normalizedPhone = phone ? whatsappService.normalizePhone(phone) : user.phone;

    user.name = cleanName;
    if (normalizedPhone) user.phone = normalizedPhone;
    user.whatsappVerified = true;
    user.onboardedAt = new Date();
    user.whatsappOtpHash = undefined;
    user.whatsappOtpExpires = undefined;
    await user.save();

    ActivityLog.record({
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      action: 'whatsapp_onboarding_verified',
      details: `تم توثيق رقم الواتساب: +${user.phone}`
    });

    return res.json({
      success: true,
      message: 'تم تأكيد رقم الواتساب وإكمال التسجيل بنجاح!',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          whatsappVerified: user.whatsappVerified,
          onboardedAt: user.onboardedAt
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * ADMIN: GET /api/admin/whatsapp/status
 */
const adminGetWhatsAppStatus = async (req, res) => {
  return res.json({
    success: true,
    data: whatsappService.getStatus()
  });
};

/**
 * ADMIN: POST /api/admin/whatsapp/connect
 */
const adminConnectWhatsApp = async (req, res, next) => {
  try {
    const state = await whatsappService.connect();
    return res.json({
      success: true,
      data: state
    });
  } catch (err) {
    next(err);
  }
};

/**
 * ADMIN: POST /api/admin/whatsapp/disconnect
 */
const adminDisconnectWhatsApp = async (req, res, next) => {
  try {
    const state = await whatsappService.disconnect();
    return res.json({
      success: true,
      data: state
    });
  } catch (err) {
    next(err);
  }
};

/**
 * ADMIN: GET /api/admin/onboarded-users
 */
const adminListOnboardedUsers = async (req, res, next) => {
  try {
    const [onboardedUsers, totalUsers] = await Promise.all([
      User.find({ whatsappVerified: true })
        .select('name email phone role status whatsappVerified onboardedAt createdAt')
        .sort({ onboardedAt: -1, createdAt: -1 })
        .lean(),
      User.countDocuments()
    ]);

    return res.json({
      success: true,
      data: {
        users: onboardedUsers.map((u) => ({
          id: u._id,
          name: u.name,
          email: u.email,
          phone: u.phone,
          role: u.role,
          status: u.status,
          whatsappVerified: !!u.whatsappVerified,
          onboardedAt: u.onboardedAt,
          createdAt: u.createdAt
        })),
        stats: {
          totalUsers,
          onboardedCount: onboardedUsers.length,
          pendingCount: Math.max(0, totalUsers - onboardedUsers.length)
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * ADMIN: POST /api/admin/whatsapp/broadcast
 */
const adminBroadcastWhatsApp = async (req, res, next) => {
  try {
    const { message, userIds } = req.body || {};
    const cleanMsg = typeof message === 'string' ? message.trim() : '';

    if (!cleanMsg || cleanMsg.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'يرجى كتابة نص الرسالة قبل الإرسال'
      });
    }

    const waStatus = whatsappService.getStatus();
    if (waStatus.status !== 'connected') {
      return res.status(400).json({
        success: false,
        message: 'يرجى ربط حساب الواتساب عبر مسح رمز QR أولاً'
      });
    }

    const query = { whatsappVerified: true, phone: { $exists: true, $ne: '' } };
    if (Array.isArray(userIds) && userIds.length > 0) {
      query._id = { $in: userIds };
    }

    const recipients = await User.find(query).select('name phone').lean();
    if (recipients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'لا يوجد مستخدمون موثقون بالواتساب حالياً'
      });
    }

    const result = await whatsappService.broadcastMessage(recipients, cleanMsg);

    ActivityLog.record({
      userId: req.user._id,
      userName: req.user.name,
      userEmail: req.user.email,
      action: 'whatsapp_broadcast',
      details: `تم إرسال إشعار جماعي إلى ${result.sent}/${result.total} مستخدم عبر واتساب`
    });

    return res.json({
      success: true,
      message: `تم إرسال الرسالة بنجاح إلى ${result.sent} من أصل ${result.total} مستخدم`,
      data: result
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUBLIC (APK): POST /api/auth/apk/send-otp
 * Passwordless WhatsApp OTP onboarding/login for Android APK (no Clerk required)
 */
const apkSendOtp = async (req, res, next) => {
  try {
    const { fullName, phone } = req.body || {};
    const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
    const normalizedPhone = whatsappService.normalizePhone(phone);

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Fadlan geli magacaaga oo buuxa'
      });
    }

    if (!normalizedPhone || normalizedPhone.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Fadlan geli lambar WhatsApp oo sax ah (tusaale: +25261xxxxxxx)'
      });
    }

    const waStatus = whatsappService.getStatus();
    if (waStatus.status !== 'connected') {
      return res.status(503).json({
        success: false,
        message: 'Adeegga WhatsApp OTP hadda ma shaqeynayo, fadlan la xiriir maamulka'
      });
    }

    let user = await User.findOne({ phone: normalizedPhone });
    if (!user) {
      user = await User.create({
        name: cleanName,
        email: `${normalizedPhone}@whatsapp.baxthi.online`,
        phone: normalizedPhone,
        role: 'user',
        status: 'active',
        emailVerified: true,
        whatsappVerified: false
      });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpHash = hashOtp(otp);
    const expires = new Date(Date.now() + 10 * 60 * 1000);

    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          name: cleanName,
          phone: normalizedPhone,
          whatsappOtpHash: otpHash,
          whatsappOtpExpires: expires
        }
      }
    );

    const msg =
      `Kusoo dhawoow *Baxthi Studio App* 👋\n\n` +
      `Magaca: ${cleanName}\n` +
      `Koodhkaaga xaqiijinta (OTP) waa: *${otp}*\n\n` +
      `Wuxuu shaqeynayaa 10 daqiiqo.`;

    await whatsappService.sendMessage(normalizedPhone, msg);

    return res.json({
      success: true,
      message: 'Koodhka OTP waxaa laguu diray WhatsApp-kaaga',
      data: { phone: normalizedPhone }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUBLIC (APK): POST /api/auth/apk/verify-otp
 * Verifies WhatsApp OTP and issues a 30-day JWT session for the Android APK
 */
const apkVerifyOtp = async (req, res, next) => {
  try {
    const { fullName, phone, otp } = req.body || {};
    const normalizedPhone = whatsappService.normalizePhone(phone);
    const cleanOtp = String(otp || '').trim();

    if (!normalizedPhone || !cleanOtp || cleanOtp.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Fadlan geli lambarka iyo koodhka OTP ee 6-da lambar ah'
      });
    }

    const user = await User.findOne({ phone: normalizedPhone }).select('+whatsappOtpHash +whatsappOtpExpires');
    if (!user || !user.whatsappOtpHash || !user.whatsappOtpExpires) {
      return res.status(400).json({
        success: false,
        message: 'Fadlan marka hore dalbo koodh OTP ah'
      });
    }

    if (new Date(user.whatsappOtpExpires).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'Koodhku wuu dhacay, fadlan mid cusub dalbo'
      });
    }

    if (hashOtp(cleanOtp) !== user.whatsappOtpHash) {
      return res.status(400).json({
        success: false,
        message: 'Koodhka OTP waa khalad'
      });
    }

    if (typeof fullName === 'string' && fullName.trim().length >= 2) {
      user.name = fullName.trim();
    }
    user.whatsappVerified = true;
    user.onboardedAt = new Date();
    user.whatsappOtpHash = undefined;
    user.whatsappOtpExpires = undefined;
    await user.save();

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      config.jwtSecret,
      { expiresIn: '30d' }
    );

    ActivityLog.record({
      userId: user._id,
      userName: user.name,
      userEmail: user.email,
      action: 'apk_whatsapp_login',
      details: `APK WhatsApp login verified: +${user.phone}`
    });

    return res.json({
      success: true,
      message: 'Ku soo dhawoow Baxthi Studio!',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          whatsappVerified: user.whatsappVerified,
          onboardedAt: user.onboardedAt,
          createdAt: user.createdAt
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  sendOnboardingOtp,
  verifyOnboardingOtp,
  apkSendOtp,
  apkVerifyOtp,
  adminGetWhatsAppStatus,
  adminConnectWhatsApp,
  adminDisconnectWhatsApp,
  adminListOnboardedUsers,
  adminBroadcastWhatsApp
};
