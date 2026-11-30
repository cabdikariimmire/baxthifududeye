const mongoose = require('mongoose');

const supportConversationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.Mixed, default: null, index: true },
    guestId: { type: String, default: '', index: true },
    userName: { type: String, default: 'زائر / باحث' },
    userEmail: { type: String, default: '' },
    researchId: { type: mongoose.Schema.Types.Mixed, default: null },
    currentStep: { type: String, default: '' },
    currentPage: { type: String, default: '' },
    currentContext: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    status: {
      type: String,
      enum: ['open', 'waiting_admin', 'active', 'resolved'],
      default: 'open',
      index: true
    },
    messages: [
      {
        sender: { type: String },
        senderName: { type: String },
        text: { type: String },
        timestamp: { type: Date, default: Date.now }
      }
    ],
    lastMessageAt: { type: Date, default: Date.now },
    lastMessagePreview: { type: String, default: '' }
  },
  { timestamps: true }
);

supportConversationSchema.index({ updatedAt: -1 });

supportConversationSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('SupportConversation', supportConversationSchema);
