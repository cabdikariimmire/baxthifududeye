const Payment = require('../models/Payment');
const SiteSettings = require('../models/SiteSettings');
const ActivityLog = require('../models/ActivityLog');
const soomarPayService = require('../services/payment/soomarPayService');

/**
 * GET /api/payments/config
 * Public endpoint to fetch active support settings
 */
const getSupportConfig = async (req, res, next) => {
  try {
    const settings = await SiteSettings.getSettings();
    const support = settings.supportSettings || {
      enabled: true,
      amount: 2.00,
      currency: 'USD',
      allowCustomAmount: true,
      title: 'ادعم استمرار وتطوير المنصة',
      description: 'مساهمتك الرمزية تساعدنا في تغطية تكاليف الخوادم وتطوير أدوات البحث الأكاديمي لخدمة طلاب العلم.'
    };

    return res.json({
      success: true,
      data: {
        ...support,
        availableMethods: ['EVC', 'ZAAD', 'SAHAL', 'EDAHAB']
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/payments/support
 * Process a support contribution via SoomarPay
 */
const createSupportPayment = async (req, res, next) => {
  try {
    const { researchId, amount, customerPhone, paymentMethod = 'EVC' } = req.body;

    if (!customerPhone || String(customerPhone).trim().length < 7) {
      return res.status(400).json({
        success: false,
        code: 'PHONE_REQUIRED',
        message: 'يرجى إدخال رقم الهاتف للدفع عبر المحفظة الإلكترونية'
      });
    }

    const settings = await SiteSettings.getSettings();
    const configAmount = parseFloat(settings.supportSettings?.amount || 2.00);
    const allowCustom = settings.supportSettings?.allowCustomAmount !== false;

    let finalAmount = configAmount;
    if (allowCustom && amount && Number(amount) > 0) {
      finalAmount = Number(parseFloat(amount).toFixed(2));
    }

    // Call SoomarPay API
    const response = await soomarPayService.createPayment({
      amount: finalAmount,
      customerPhone,
      paymentMethod,
      description: 'دعم منصة بحوثي الأكاديمية'
    });

    const paymentRecord = await Payment.create({
      userId: req.user?._id || req.user?.id || null,
      researchId: researchId || null,
      amount: finalAmount,
      currency: 'USD',
      paymentMethod: paymentMethod.toUpperCase(),
      customerPhone,
      reference: response.reference,
      providerRef: response.providerRef || null,
      gateway: response.gateway || 'SOOMARPAY',
      status: response.status || 'COMPLETED',
      mode: response.mode || 'SANDBOX',
      metadata: response
    });

    // Record user activity
    await ActivityLog.record({
      userId: req.user?._id || req.user?.id || null,
      userName: req.user?.name || 'مستخدم',
      userEmail: req.user?.email || customerPhone,
      action: 'donation_completed',
      targetId: paymentRecord.id,
      details: `تمت مساهمة دعم بقيمة $${finalAmount} عبر ${paymentMethod} (المرجع: ${response.reference})`
    });

    return res.json({
      success: true,
      message: 'تمت معالجة الدعم بنجاح، شكراً لمساهمتك الكريمة!',
      data: {
        payment: {
          id: paymentRecord.id,
          reference: response.reference,
          status: response.status || 'COMPLETED',
          amount: finalAmount,
          currency: 'USD',
          mode: response.mode
        }
      }
    });
  } catch (err) {
    console.error('[SoomarPay Controller Error]:', err.message);
    return res.status(400).json({
      success: false,
      code: 'PAYMENT_FAILED',
      message: err.message || 'تعذر إتمام الدفع عبر Soomar Pay، يرجى التحقق من الرقم والمحاولة لاحقاً.'
    });
  }
};

/**
 * GET /api/admin/payments
 * Admin endpoint to list all transactions & donations
 */
const adminListPayments = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '20', 10);
    const skip = (page - 1) * limit;

    const [payments, totalCount, totalRevenue] = await Promise.all([
      Payment.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Payment.countDocuments(),
      Payment.getTotalRevenue()
    ]);

    return res.json({
      success: true,
      data: {
        payments,
        pagination: {
          page,
          limit,
          total: totalCount,
          pages: Math.ceil(totalCount / limit)
        },
        stats: {
          totalRevenue,
          totalSupporters: totalCount
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getSupportConfig,
  createSupportPayment,
  adminListPayments
};
