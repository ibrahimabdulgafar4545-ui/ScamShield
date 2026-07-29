import mongoose from 'mongoose';

const threatFeedSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['phishing', 'scam', 'fraud', 'malware', 'spam', 'other'],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: null,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    source: {
      type: String,
      default: 'user_report',
    },
    indicator: {
      type: String,
      default: null,
    },
    indicatorType: {
      type: String,
      enum: ['url', 'email', 'phone', 'ip', 'domain', 'text'],
      default: null,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    reportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Report',
      default: null,
    },
    scanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Scan',
      default: null,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number],
      },
      country: String,
      city: String,
    },
    tags: [
      {
        type: String,
      },
    ],
    stats: {
      views: { type: Number, default: 0 },
      reports: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  }
);

threatFeedSchema.index({ severity: 1, createdAt: -1 });
threatFeedSchema.index({ type: 1, createdAt: -1 });
threatFeedSchema.index({ location: '2dsphere' });
threatFeedSchema.index({ createdAt: -1 });

const ThreatFeed = mongoose.model('ThreatFeed', threatFeedSchema);

export default ThreatFeed;
