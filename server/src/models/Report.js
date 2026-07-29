import mongoose from 'mongoose';

const evidenceSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['text', 'image', 'audio', 'url', 'screenshot'],
      default: 'text',
    },
    content: {
      type: String,
      default: null,
    },
    fileUrl: {
      type: String,
      default: null,
    },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    category: {
      type: String,
      enum: ['phishing', 'scam', 'fraud', 'malware', 'other'],
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'under_review', 'resolved', 'rejected'],
      default: 'pending',
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    evidence: {
      type: [evidenceSchema],
      default: [],
    },
    aiAnalysis: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: undefined,
      },
      address: {
        type: String,
        default: null,
      },
      city: {
        type: String,
        default: null,
      },
      country: {
        type: String,
        default: null,
      },
    },
    recommendedArticles: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EducationalContent',
    }],
    mapMarker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MapMarker',
      default: null,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isPinned: {
      type: Boolean,
      default: false,
    },
    rejectReason: {
      type: String,
      default: null,
    },
    adminNote: {
      type: String,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({ userId: 1, createdAt: -1 });
reportSchema.index({ category: 1 });
reportSchema.index({ status: 1 });
reportSchema.index({ location: '2dsphere' });

const Report = mongoose.model('Report', reportSchema);

export default Report;
