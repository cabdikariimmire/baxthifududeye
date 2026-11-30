const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.Mixed, default: null, index: true },
    researchId: { type: mongoose.Schema.Types.Mixed, default: null, index: true },
    amount: { type: Number, default: 0 },
    currency: { type: String, default: 'USD' },
    paymentMethod: { type: String, default: 'EVC' },
    customerPhone: { type: String, default: '' },
    reference: { type: String, default: null, index: true },
    providerRef: { type: String, default: '' },
    gateway: { type: String, default: 'SOOMARPAY' },
    status: { type: String, default: 'COMPLETED', index: true },
    mode: { type: String, default: 'SANDBOX' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: () => ({}) }
  },
  { timestamps: true }
);

paymentSchema.statics.getTotalRevenue = async function () {
  try {
    const result = await this.aggregate([
      { $match: { status: 'COMPLETED' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);
    return result[0]?.total || 0;
  } catch (_) {
    return 0;
  }
};

paymentSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Payment', paymentSchema);
