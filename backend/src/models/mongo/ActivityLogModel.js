const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.Mixed,
      index: true,
      default: null
    },
    userName: {
      type: String,
      default: ''
    },
    userEmail: {
      type: String,
      default: ''
    },
    action: {
      type: String,
      required: true,
      index: true
    },
    targetId: {
      type: String,
      default: null
    },
    details: {
      type: String,
      default: ''
    },
    status: {
      type: String,
      enum: ['success', 'warning', 'error'],
      default: 'success'
    },
    ip: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

activityLogSchema.index({ createdAt: -1 });

activityLogSchema.statics.record = async function ({
  userId = null,
  userName = '',
  userEmail = '',
  action,
  targetId = null,
  details = '',
  status = 'success',
  ip = null
}) {
  try {
    return await this.create({
      userId,
      userName,
      userEmail,
      action,
      targetId,
      details,
      status,
      ip
    });
  } catch (err) {
    console.warn('[ActivityLog] Could not record activity:', err.message);
    return null;
  }
};

activityLogSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('ActivityLog', activityLogSchema);
