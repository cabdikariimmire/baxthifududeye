const mongoose = require('mongoose');

const cmsContentSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true
    },
    title: {
      type: mongoose.Schema.Types.Mixed,
      default: ''
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({})
    },
    draftContent: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'published'
    },
    publishedAt: {
      type: Date,
      default: Date.now
    },
    publishedBy: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    lastEditedBy: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    }
  },
  {
    timestamps: true
  }
);

cmsContentSchema.statics.getPublishedBySlug = async function (slug) {
  const record = await this.findOne({ slug });
  if (!record || record.status !== 'published') {
    return null;
  }
  return record.content;
};

cmsContentSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    ret.id = ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('CMSContent', cmsContentSchema);
