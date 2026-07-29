import mongoose from 'mongoose';

const timelineEntrySchema = new mongoose.Schema({
  action: { type: String, required: true },
  description: { type: String, default: '' },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  timestamp: { type: Date, default: Date.now },
});

const caseFileSchema = new mongoose.Schema(
  {
    caseNumber: { type: String, unique: true, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['open', 'under_review', 'escalated', 'resolved', 'closed'],
      default: 'open',
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    investigations: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Investigation' }],
    communityReports: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Report' }],
    evidenceSummary: {
      totalItems: { type: Number, default: 0 },
      types: [String],
      keyFindings: [String],
    },
    aiSummary: {
      overview: { type: String, default: null },
      riskAssessment: { type: String, default: null },
      recommendations: [String],
      generatedAt: { type: Date, default: null },
    },
    timeline: [timelineEntrySchema],
    moderatorStatus: {
      type: String,
      enum: ['pending', 'assigned', 'in_progress', 'resolved'],
      default: 'pending',
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolutionNotes: { type: String, default: '' },
    resolvedAt: { type: Date, default: null },
    relatedCases: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CaseFile' }],
    matchedFingerprints: [{ type: mongoose.Schema.Types.ObjectId, ref: 'ScamFingerprint' }],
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

caseFileSchema.index({ userId: 1, createdAt: -1 });
caseFileSchema.index({ status: 1 });
caseFileSchema.index({ severity: 1 });
caseFileSchema.index({ 'location.coordinates': '2dsphere' });

caseFileSchema.pre('save', async function (next) {
  if (this.isNew && !this.caseNumber) {
    const year = new Date().getFullYear();
    const last = await mongoose.model('CaseFile').findOne({ caseNumber: new RegExp(`^CS-${year}-`) }).sort({ caseNumber: -1 });
    let nextNum = 1;
    if (last) {
      const parts = last.caseNumber.split('-');
      nextNum = parseInt(parts[2], 10) + 1;
    }
    this.caseNumber = `CS-${year}-${String(nextNum).padStart(5, '0')}`;
  }
  next();
});

const CaseFile = mongoose.model('CaseFile', caseFileSchema);
export default CaseFile;
