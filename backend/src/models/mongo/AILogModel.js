const mongoose = require('mongoose');

const aiLogSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.Mixed,
      index: true
    },
    researchId: {
      type: mongoose.Schema.Types.Mixed,
      index: true
    },
    provider: {
      type: String,
      default: 'openrouter'
    },
    model: {
      type: String,
      required: true
    },
    task: {
      type: String,
      required: true
    },
    promptSummary: {
      type: String,
      default: ''
    },
    tokensUsed: {
      type: Number,
      default: 0
    },
    durationMs: {
      type: Number,
      default: 0
    },
    status: {
      type: String,
      enum: ['success', 'error', 'fallback_used'],
      default: 'success'
    },
    errorMessage: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

aiLogSchema.index({ createdAt: -1 });

aiLogSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('AILog', aiLogSchema);
