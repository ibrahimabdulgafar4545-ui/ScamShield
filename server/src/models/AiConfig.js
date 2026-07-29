import mongoose from 'mongoose';

const aiConfigSchema = new mongoose.Schema(
  {
    provider: {
      type: String,
      enum: ['openai', 'claude', 'gemini', 'groq'],
      default: 'groq',
    },
    apiKey: {
      type: String,
      default: '',
    },
    model: {
      type: String,
      default: 'llama-3.3-70b-versatile',
    },
    temperature: {
      type: Number,
      default: 0.3,
      min: 0,
      max: 2,
    },
    maxTokens: {
      type: Number,
      default: 1024,
      min: 1,
      max: 128000,
    },
    moderation: {
      enabled: { type: Boolean, default: true },
      filterToxicity: { type: Boolean, default: true },
      filterPII: { type: Boolean, default: true },
    },
    ocr: {
      enabled: { type: Boolean, default: true },
      language: { type: String, default: 'eng' },
    },
    usageLimits: {
      maxRequestsPerDay: { type: Number, default: 10000 },
      maxTokensPerRequest: { type: Number, default: 4000 },
      rateLimitPerMinute: { type: Number, default: 60 },
    },
    usageStats: {
      totalRequests: { type: Number, default: 0 },
      totalTokensUsed: { type: Number, default: 0 },
      totalCost: { type: Number, default: 0 },
      lastResetDate: { type: Date, default: Date.now },
    },
    promptTemplates: {
      scamAnalysis: { type: String, default: '' },
      chatAssistant: { type: String, default: '' },
      trendAnalysis: { type: String, default: '' },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const AiConfig = mongoose.model('AiConfig', aiConfigSchema);

export default AiConfig;
