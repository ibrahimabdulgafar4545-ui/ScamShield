import mongoose from 'mongoose';

const aiAnalysisSchema = new mongoose.Schema(
  {
    inputType: {
      type: String,
      enum: ['text', 'image', 'audio', 'url', 'email', 'phone'],
      required: true,
    },
    riskLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'unknown'],
      default: 'unknown',
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    isScam: {
      type: Boolean,
      default: false,
    },
    confidence: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    label: {
      type: String,
      default: null,
    },
    summary: {
      type: String,
      default: null,
    },
    threats: [
      {
        type: String,
      },
    ],
    indicators: [
      {
        type: String,
      },
    ],
    recommendations: [
      {
        type: String,
      },
    ],
    raw: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    model: {
      type: String,
      default: null,
    },
    processingTimeMs: {
      type: Number,
      default: null,
    },
  },
  { _id: false }
);

const scanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: ['url', 'email', 'phone', 'text', 'image', 'audio'],
      required: true,
    },
    target: {
      type: String,
      required: true,
    },
    sourceText: {
      type: String,
      default: null,
    },
    fileUrl: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    aiAnalysis: {
      type: aiAnalysisSchema,
      default: null,
    },
    completedAt: {
      type: Date,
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
      address: String,
      city: String,
      country: String,
    },
  },
  {
    timestamps: true,
  }
);

scanSchema.index({ userId: 1, createdAt: -1 });
scanSchema.index({ type: 1 });
scanSchema.index({ location: '2dsphere' });

const Scan = mongoose.model('Scan', scanSchema);

export default Scan;
