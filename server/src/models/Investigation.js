import mongoose from 'mongoose';

const evidenceSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['url', 'email', 'phone', 'image', 'text', 'wallet', 'qr_code', 'screenshot', 'audio', 'file'],
    required: true,
  },
  value: { type: String, default: '' },
  fileUrl: { type: String, default: null },
  label: { type: String, default: '' },
  ocrText: { type: String, default: null },
  aiAnalysis: { type: mongoose.Schema.Types.Mixed, default: null },
  addedAt: { type: Date, default: Date.now },
});

const investigationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'escalated', 'closed'],
      default: 'open',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'low',
    },
    evidence: [evidenceSchema],
    aiAnalysis: {
      summary: { type: String, default: null },
      riskLevel: { type: String, default: null },
      score: { type: Number, default: null },
      threats: [String],
      indicators: [String],
      recommendations: [String],
      connections: [
        {
          from: Number,
          to: Number,
          relationship: String,
        },
      ],
      model: { type: String, default: null },
      processedAt: { type: Date, default: null },
    },
    caseFile: { type: mongoose.Schema.Types.ObjectId, ref: 'CaseFile', default: null },
    investigationType: { type: String, default: 'general' },
    veriphoneResponse: { type: mongoose.Schema.Types.Mixed, default: null },
    scanMetadata: { type: mongoose.Schema.Types.Mixed, default: null },
    relatedReports: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Report' }],
    relatedScans: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Scan' }],
    relatedThreats: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ThreatFeed' }],
    networkNodes: { type: mongoose.Schema.Types.Mixed, default: [] },
    networkEdges: { type: mongoose.Schema.Types.Mixed, default: [] },
    tags: [String],
    location: {
      type: { type: String, enum: ['Point'], default: null },
      coordinates: { type: [Number], default: null },
      address: { type: String, default: null },
      city: { type: String, default: null },
      country: { type: String, default: null },
    },
  },
  { timestamps: true }
);

investigationSchema.index({ userId: 1, createdAt: -1 });
investigationSchema.index({ status: 1 });
investigationSchema.index({ 'location.coordinates': '2dsphere' });

const Investigation = mongoose.model('Investigation', investigationSchema);
export default Investigation;
