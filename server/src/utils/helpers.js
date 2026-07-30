export const generateRandomString = (length = 32) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Alias for email verification codes
export const generateVerificationCode = generateOTP;

export const sanitizeUser = (user) => {
  if (!user) return null;
  if (typeof user.toSanitizedJSON === 'function') {
    return user.toSanitizedJSON();
  }
  if (typeof user.toObject === 'function') {
    const obj = user.toObject();
    obj.id = obj._id?.toString();
    delete obj.password;
    delete obj.googleId;
    delete obj.emailVerificationCode;
    delete obj.emailVerificationCodeExpires;
    delete obj.passwordResetToken;
    delete obj.passwordResetExpires;
    delete obj.__v;
    return obj;
  }
  const { password, googleId, emailVerificationCode, emailVerificationCodeExpires, passwordResetToken, passwordResetExpires, ...rest } = user;
  if (rest._id && !rest.id) rest.id = rest._id?.toString();
  return rest;
};

export const formatDate = (date) => {
  if (!date) return null;
  return new Date(date).toISOString();
};

export const calculateSecurityScore = (scans = [], reports = []) => {
  let score = 100;
  score -= scans.filter((s) => s.riskLevel === 'high').length * 10;
  score -= scans.filter((s) => s.riskLevel === 'medium').length * 5;
  score += reports.filter((r) => r.status === 'resolved').length * 5;
  return Math.max(0, Math.min(100, score));
};

export const mapCoordinates = (lng, lat) => {
  const longitude = parseFloat(lng);
  const latitude = parseFloat(lat);
  if (Number.isNaN(longitude) || Number.isNaN(latitude)) return null;
  if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) return null;
  return [longitude, latitude];
};

export const notifyAdmins = async ({ title, message, type = 'system', reference = null, referenceModel = null } = {}) => {
  try {
    const User = (await import('../models/User.js')).default;
    const Notification = (await import('../models/Notification.js')).default;
    const admins = await User.find({ role: { $in: ['admin', 'moderator', 'support'] } }).select('_id');
    if (!admins.length) return;
    const docs = admins.map((u) => ({
      userId: u._id,
      title,
      message,
      type,
      reference,
      referenceModel,
      isRead: false,
    }));
    await Notification.insertMany(docs);
  } catch (err) {
    console.error('notifyAdmins error:', err.message);
  }
};

export const recommendArticlesForScan = async ({ scanType, threats = [], label = '', limit = 3 } = {}) => {
  try {
    const EducationalContent = (await import('../models/EducationalContent.js')).default;
    const categories = [scanType, label, ...threats].filter(Boolean);
    const query = { isPublished: true };
    if (categories.length) query.category = { $in: categories };
    return await EducationalContent.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .select('title slug summary category level tags');
  } catch (err) {
    console.error('recommendArticlesForScan error:', err.message);
    return [];
  }
};

export const getUserAIContext = async (userId) => {
  try {
    const Scan = (await import('../models/Scan.js')).default;
    const Report = (await import('../models/Report.js')).default;
    const [recentScans, recentReports] = await Promise.all([
      Scan.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('type target status createdAt aiAnalysis'),
      Report.find({ userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title category status createdAt aiAnalysis'),
    ]);
    const scansSummary = recentScans
      .map((s) => `${s.type}: ${s.target} (${s.aiAnalysis?.riskLevel || 'pending'})`)
      .join('; ');
    const reportsSummary = recentReports
      .map((r) => `${r.category}: ${r.title} (${r.status})`)
      .join('; ');
    return `User recent scans: ${scansSummary || 'none'}. User recent reports: ${reportsSummary || 'none'}.`;
  } catch (err) {
    console.error('getUserAIContext error:', err.message);
    return '';
  }
};

export const refreshAnalytics = async () => {
  try {
    const TrendAnalysis = (await import('../models/TrendAnalysis.js')).default;
    const ThreatFeed = (await import('../models/ThreatFeed.js')).default;
    const Scan = (await import('../models/Scan.js')).default;
    const metrics = ['scam', 'phishing', 'fraud', 'malware', 'reports', 'scans', 'overall'];
    const now = new Date();
    for (const metric of metrics) {
      const since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const ReportModel = (await import('../models/Report.js')).default;
      const ModelMap = { scam: ThreatFeed, phishing: ThreatFeed, fraud: ThreatFeed, malware: ThreatFeed, reports: ReportModel, scans: Scan };
      const Model = ModelMap[metric] || ThreatFeed;
      const filter = { createdAt: { $gte: since } };
      if (['scam', 'phishing', 'fraud', 'malware'].includes(metric)) filter.type = metric;

      const buckets = await Model.aggregate([
        { $match: filter },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]);
      const data = buckets.map((b) => ({ date: new Date(`${b._id}T00:00:00Z`), count: b.count }));
      const totalCount = data.reduce((s, d) => s + d.count, 0);
      const half = Math.floor(data.length / 2);
      const prev = data.slice(0, half).reduce((s, d) => s + d.count, 0);
      const recent = data.slice(half).reduce((s, d) => s + d.count, 0);
      const changePercent = prev === 0 ? (recent > 0 ? 100 : 0) : ((recent - prev) / prev) * 100;
      await TrendAnalysis.findOneAndUpdate(
        { metric, period: 'daily', region: 'global' },
        { data, totalCount, changePercent: Math.round(changePercent), generatedAt: now },
        { upsert: true, new: true }
      );
    }
  } catch (err) {
    console.error('refreshAnalytics error:', err.message);
  }
};
