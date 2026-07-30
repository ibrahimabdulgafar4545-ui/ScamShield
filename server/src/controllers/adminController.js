import User from '../models/User.js';
import Report from '../models/Report.js';
import Scan from '../models/Scan.js';
import ThreatFeed from '../models/ThreatFeed.js';
import Notification from '../models/Notification.js';
import AuditLog from '../models/AuditLog.js';
import AiConfig from '../models/AiConfig.js';
import { sendNotificationToUser } from '../utils/websocket.js';
import { sendPushNotification } from '../utils/pushNotifications.js';
import bcrypt from 'bcryptjs';

export const getDashboard = async (req, res, next) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const [
      totalUsers, onlineUsers, scansToday, reportsToday, pendingReports, approvedReports, rejectedReports,
      totalScans, totalReports, totalThreats, recentUsers, recentReports, recentScans, threatsByType, recentActivities
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ lastActive: { $gte: new Date(Date.now() - 15 * 60 * 1000) } }),
      Scan.countDocuments({ createdAt: { $gte: today } }),
      Report.countDocuments({ createdAt: { $gte: today } }),
      Report.countDocuments({ status: 'pending' }),
      Report.countDocuments({ status: 'resolved' }),
      Report.countDocuments({ status: 'rejected' }),
      Scan.countDocuments(), Report.countDocuments(), ThreatFeed.countDocuments(),
      User.find().sort({ createdAt: -1 }).limit(10).select('name email role createdAt'),
      Report.find().sort({ createdAt: -1 }).limit(10).populate('userId', 'name email'),
      Scan.find().sort({ createdAt: -1 }).limit(10).populate('userId', 'name email'),
      ThreatFeed.aggregate([{ $group: { _id: '$type', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      AuditLog.find().sort({ createdAt: -1 }).limit(20).populate('adminId', 'name email'),
    ]);
    res.status(200).json({
      success: true,
      data: {
        totalUsers, onlineUsers, scansToday, reportsToday, pendingReports, approvedReports, rejectedReports,
        totalScans, totalReports, totalThreats,
        recentUsers, recentReports, recentScans, threatsByType, recentActivities,
      },
    });
  } catch (error) { next(error); }
};

export const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, role, status, sort = '-createdAt' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const query = {};
    if (search) query.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
    if (role) query.role = role;
    if (status === 'suspended') query.isSuspended = true;
    if (status === 'active') query.isSuspended = false;
    const sortObj = {};
    if (sort.startsWith('-')) sortObj[sort.slice(1)] = -1; else sortObj[sort] = 1;
    const [users, total] = await Promise.all([
      User.find(query).sort(sortObj).skip(skip).limit(parseInt(limit)).select('-passwordResetToken -passwordResetExpires -emailVerificationCode'),
      User.countDocuments(query),
    ]);
    res.status(200).json({ success: true, data: { users, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
  } catch (error) { next(error); }
};

export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-passwordResetToken -passwordResetExpires -emailVerificationCode');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    const [scans, reports, notifications, activityLog] = await Promise.all([
      Scan.countDocuments({ userId: user._id }),
      Report.countDocuments({ userId: user._id }),
      Notification.countDocuments({ userId: user._id }),
      AuditLog.find({ targetModel: 'User', targetId: user._id }).sort({ createdAt: -1 }).limit(20).populate('adminId', 'name email'),
    ]);
    res.status(200).json({ success: true, data: { user, stats: { scans, reports, notifications }, activityLog } });
  } catch (error) { next(error); }
};

export const updateUser = async (req, res, next) => {
  try {
    const { name, email, role, isSuspended } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { name, email, role, isSuspended } }, { new: true }).select('-passwordResetToken -passwordResetExpires -emailVerificationCode');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.status(200).json({ success: true, message: 'User updated', data: { user } });
  } catch (error) { next(error); }
};

export const suspendUser = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { isSuspended: true, suspendReason: reason || null } }, { new: true }).select('-passwordResetToken -passwordResetExpires -emailVerificationCode');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await AuditLog.create({ adminId: req.user.id, action: 'user.suspend', targetId: user._id, targetModel: 'User', description: `Suspended user ${user.email}`, ip: req.ip });
    res.status(200).json({ success: true, message: 'User suspended', data: { user } });
  } catch (error) { next(error); }
};

export const unsuspendUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { isSuspended: false, suspendReason: null } }, { new: true }).select('-passwordResetToken -passwordResetExpires -emailVerificationCode');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await AuditLog.create({ adminId: req.user.id, action: 'user.unsuspend', targetId: user._id, targetModel: 'User', description: `Unsuspended user ${user.email}`, ip: req.ip });
    res.status(200).json({ success: true, message: 'User unsuspended', data: { user } });
  } catch (error) { next(error); }
};

export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await Promise.all([Scan.deleteMany({ userId: user._id }), Report.deleteMany({ userId: user._id }), Notification.deleteMany({ userId: user._id })]);
    await User.deleteOne({ _id: user._id });
    await AuditLog.create({ adminId: req.user.id, action: 'user.delete', targetModel: 'User', description: `Deleted user ${user.email}`, ip: req.ip });
    res.status(200).json({ success: true, message: 'User deleted' });
  } catch (error) { next(error); }
};

export const resetUserPassword = async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    const hashed = await bcrypt.hash(newPassword, 10);
    const user = await User.findByIdAndUpdate(req.params.id, { $set: { password: hashed } }, { new: true }).select('-passwordResetToken -passwordResetExpires -emailVerificationCode');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await AuditLog.create({ adminId: req.user.id, action: 'user.password_reset', targetId: user._id, targetModel: 'User', description: `Reset password for ${user.email}`, ip: req.ip });
    res.status(200).json({ success: true, message: 'Password reset' });
  } catch (error) { next(error); }
};

export const getUserActivity = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [activities, total] = await Promise.all([
      AuditLog.find({ targetModel: 'User', targetId: req.params.id }).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)).populate('adminId', 'name email'),
      AuditLog.countDocuments({ targetModel: 'User', targetId: req.params.id }),
    ]);
    res.status(200).json({ success: true, data: { activities, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
  } catch (error) { next(error); }
};

export const getAllReports = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, category, search, sort = '-createdAt' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const query = {};
    if (status) query.status = status;
    if (category) query.category = category;
    if (search) query.$or = [{ title: { $regex: search, $options: 'i' } }, { description: { $regex: search, $options: 'i' } }];
    const [reports, total] = await Promise.all([
      Report.find(query).sort(sort).skip(skip).limit(parseInt(limit)).populate('userId', 'name email'),
      Report.countDocuments(query),
    ]);
    res.status(200).json({ success: true, data: { reports, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
  } catch (error) { next(error); }
};

export const approveReport = async (req, res, next) => {
  try {
    const { reason, isScam } = req.body;
    const update = { status: 'resolved', resolvedAt: new Date() };
    if (reason) update.adminNote = reason;
    if (isScam !== undefined) update['aiAnalysis.isLikelyScam'] = Boolean(isScam);
    const report = await Report.findByIdAndUpdate(req.params.id, { $set: update }, { new: true }).populate('userId', 'name email');
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    await AuditLog.create({ adminId: req.user.id, action: 'report.approve', targetId: report._id, targetModel: 'Report', description: reason ? `Approved report ${report.title}: ${reason}` : `Approved report ${report.title}`, ip: req.ip });
    if (report.userId) {
      const notification = await Notification.create({
        userId: report.userId._id,
        type: 'report_approved',
        title: 'Report Approved',
        message: `Your report "${report.title}" has been approved by an admin.`,
        icon: 'check_circle',
        actionUrl: '/dashboard/investigations',
      });
      sendNotificationToUser(report.userId._id, notification);
      const user = await User.findById(report.userId._id);
      if (user?.pushSubscription) {
        sendPushNotification(user.pushSubscription, {
          title: 'Report Approved',
          body: `Your report "${report.title}" has been approved.`,
          url: '/dashboard/investigations',
        }).catch(() => {});
      }
    }
    res.status(200).json({ success: true, message: 'Report approved', data: { report } });
  } catch (error) { next(error); }
};

export const rejectReport = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const report = await Report.findByIdAndUpdate(req.params.id, { $set: { status: 'rejected', rejectReason: reason || null } }, { new: true }).populate('userId', 'name email');
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    await AuditLog.create({ adminId: req.user.id, action: 'report.reject', targetId: report._id, targetModel: 'Report', description: `Rejected report ${report.title}`, ip: req.ip });
    if (report.userId) {
      const notification = await Notification.create({
        userId: report.userId._id,
        type: 'report_rejected',
        title: 'Report Rejected',
        message: `Your report "${report.title}" has been rejected. Reason: ${reason || 'No reason provided.'}`,
        icon: 'x_circle',
        actionUrl: '/dashboard/investigations',
      });
      sendNotificationToUser(report.userId._id, notification);
      const user = await User.findById(report.userId._id);
      if (user?.pushSubscription) {
        sendPushNotification(user.pushSubscription, {
          title: 'Report Rejected',
          body: `Your report "${report.title}" has been rejected.`,
          url: '/dashboard/investigations',
        }).catch(() => {});
      }
    }
    res.status(200).json({ success: true, message: 'Report rejected', data: { report } });
  } catch (error) { next(error); }
};

export const deleteReport = async (req, res, next) => {
  try {
    const report = await Report.findByIdAndDelete(req.params.id);
    if (!report) return res.status(404).json({ success: false, message: 'Report not found' });
    await AuditLog.create({ adminId: req.user.id, action: 'report.delete', targetId: report._id, targetModel: 'Report', description: `Deleted report ${report.title}`, ip: req.ip });
    res.status(200).json({ success: true, message: 'Report deleted' });
  } catch (error) { next(error); }
};

export const getRoles = async (req, res, next) => {
  try {
    const roleDefs = [
      { name: 'admin', label: 'Administrator', permissions: { users: 'admin', reports: 'admin', articles: 'admin', notifications: 'admin', analytics: 'admin', settings: 'admin', audit: 'admin', ai: 'admin', roles: 'admin' } },
      { name: 'moderator', label: 'Moderator', permissions: { users: 'read', reports: 'write', articles: 'read', notifications: 'write', analytics: 'read', settings: 'none', audit: 'read', ai: 'none', roles: 'none' } },
      { name: 'support', label: 'Support', permissions: { users: 'read', reports: 'read', articles: 'read', notifications: 'write', analytics: 'none', settings: 'none', audit: 'none', ai: 'none', roles: 'none' } },
      { name: 'content_manager', label: 'Content Manager', permissions: { users: 'read', reports: 'read', articles: 'admin', notifications: 'write', analytics: 'read', settings: 'none', audit: 'none', ai: 'none', roles: 'none' } },
    ];
    const userCounts = await Promise.all(roleDefs.map(async r => ({ name: r.name, count: await User.countDocuments({ role: r.name }) })));
    const roles = roleDefs.map(r => ({ ...r, userCount: userCounts.find(uc => uc.name === r.name)?.count || 0 }));
    res.status(200).json({ success: true, data: { roles } });
  } catch (error) { next(error); }
};

export const updateRole = async (req, res, next) => {
  try {
    const { permissions } = req.body;
    const role = req.params.role;
    const validRoles = ['admin', 'moderator', 'support', 'content_manager'];
    if (!validRoles.includes(role)) return res.status(404).json({ success: false, message: 'Role not found' });
    res.status(200).json({ success: true, message: 'Role updated (note: permissions are read-only in this config)', data: { role, permissions } });
  } catch (error) { next(error); }
};

export const assignRole = async (req, res, next) => {
  try {
    const { userId, role } = req.body;
    const user = await User.findByIdAndUpdate(userId, { $set: { role } }, { new: true }).select('-passwordResetToken -passwordResetExpires -emailVerificationCode');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    await AuditLog.create({ adminId: req.user.id, action: 'user.role_change', targetId: user._id, targetModel: 'User', description: `Assigned role "${role}" to ${user.email}`, ip: req.ip });
    res.status(200).json({ success: true, message: 'Role assigned', data: { user } });
  } catch (error) { next(error); }
};

export const getAiConfig = async (req, res, next) => {
  try {
    let config = await AiConfig.findOne();
    if (!config) config = await AiConfig.create({ provider: process.env.AI_PROVIDER || 'groq', model: process.env.AI_MODEL || 'llama-3.3-70b-versatile', temperature: 0.3, maxTokens: 1024 });
    const safeConfig = config.toObject();
    if (safeConfig.apiKey) safeConfig.apiKey = safeConfig.apiKey.slice(0, 8) + '...' + safeConfig.apiKey.slice(-4);
    res.status(200).json({ success: true, data: { config: safeConfig } });
  } catch (error) { next(error); }
};

export const updateAiConfig = async (req, res, next) => {
  try {
    const { apiKey, model, temperature, maxTokens, moderation, ocr, usageLimits, promptTemplates } = req.body;
    let config = await AiConfig.findOne();
    if (!config) config = await AiConfig.create({ provider: 'groq', model: 'llama-3.3-70b-versatile' });
    if (apiKey !== undefined) config.apiKey = apiKey;
    if (model !== undefined) config.model = model;
    if (temperature !== undefined) config.temperature = temperature;
    if (maxTokens !== undefined) config.maxTokens = maxTokens;
    if (moderation) Object.assign(config.moderation, moderation);
    if (ocr) Object.assign(config.ocr, ocr);
    if (usageLimits) Object.assign(config.usageLimits, usageLimits);
    if (promptTemplates) Object.assign(config.promptTemplates, promptTemplates);
    await config.save();
    const safeConfig = config.toObject();
    if (safeConfig.apiKey) safeConfig.apiKey = safeConfig.apiKey.slice(0, 8) + '...' + safeConfig.apiKey.slice(-4);
    await AuditLog.create({ adminId: req.user.id, action: 'ai_config.update', targetModel: 'AiConfig', description: 'Updated AI config', ip: req.ip });
    res.status(200).json({ success: true, message: 'AI config updated', data: { config: safeConfig } });
  } catch (error) { next(error); }
};

export const getAiUsageStats = async (req, res, next) => {
  try {
    const config = await AiConfig.findOne();
    res.status(200).json({ success: true, data: { usage: config?.usageStats || { totalRequests: 0, totalTokensUsed: 0, totalCost: 0 } } });
  } catch (error) { next(error); }
};

export const getAuditLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, action, adminId, targetModel, startDate, endDate, sort = '-createdAt' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const query = {};
    if (action) query.action = action;
    if (adminId) query.adminId = adminId;
    if (targetModel) query.targetModel = targetModel;
    if (startDate || endDate) query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
    const [logs, total] = await Promise.all([
      AuditLog.find(query).sort(sort).skip(skip).limit(parseInt(limit)).populate('adminId', 'name email'),
      AuditLog.countDocuments(query),
    ]);
    res.status(200).json({ success: true, data: { logs, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
  } catch (error) { next(error); }
};

export const getAnalytics = async (req, res, next) => {
  try {
    const { period = '7d' } = req.query;
    const days = period === '30d' ? 30 : 7;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const [userGrowth, reportTrends, scanTrends, topCategories, threatDistribution] = await Promise.all([
      User.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Report.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Scan.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Report.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      ThreatFeed.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
    ]);
    res.status(200).json({ success: true, data: { userGrowth, reportTrends, scanTrends, topCategories, threatDistribution } });
  } catch (error) { next(error); }
};

export const getSystemStatus = async (req, res, next) => {
  try {
    const { default: mongoose } = await import('mongoose');
    const dbStatus = mongoose.connection.readyState === 1 ? { status: 'connected', ping: await mongoose.connection.db.admin().ping() } : { status: 'disconnected' };
    const memUsage = process.memoryUsage();
    const uptime = process.uptime();
    res.status(200).json({ success: true, data: { dbStatus, memory: { rss: Math.round(memUsage.rss / 1024 / 1024), heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024), heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) }, uptime: Math.round(uptime) } });
  } catch (error) { next(error); }
};

export const getRecentErrors = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [errors, total] = await Promise.all([
      AuditLog.find({ action: /error/i }).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      AuditLog.countDocuments({ action: /error/i }),
    ]);
    res.status(200).json({ success: true, data: { errors, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
  } catch (error) { next(error); }
};

export const getBackgroundJobs = async (req, res, next) => {
  try {
    const [pendingScans, pendingReports, totalJobs] = await Promise.all([
      Scan.countDocuments({ status: 'processing' }),
      Report.countDocuments({ status: 'under_review' }),
      AuditLog.countDocuments({ createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } }),
    ]);
    res.status(200).json({ success: true, data: { jobs: [{ name: 'AI Analysis Queue', status: pendingScans > 0 ? 'running' : 'idle', pending: pendingScans }, { name: 'Report Review Queue', status: pendingReports > 0 ? 'running' : 'idle', pending: pendingReports }, { name: 'Audit Processing', status: 'active', pending: totalJobs }, { name: 'Email Queue', status: 'idle', pending: 0 }, { name: 'WebSocket Broadcast', status: 'active', pending: 0 }] } });
  } catch (error) { next(error); }
};

export const getSettings = async (req, res, next) => {
  try {
    const config = await AiConfig.findOne();
    res.status(200).json({ success: true, data: { maintenanceMode: false, registrationEnabled: true, maxScanSize: 15, allowedFileTypes: ['jpg', 'png', 'gif', 'webp', 'mp3', 'wav', 'ogg', 'pdf'], rateLimits: { general: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'), auth: parseInt(process.env.AUTH_RATE_LIMIT_MAX || '5') }, ai: config ? { provider: config.provider, model: config.model } : null } });
  } catch (error) { next(error); }
};

export const updateSettings = async (req, res, next) => {
  try {
    const { maintenanceMode, registrationEnabled, maxScanSize, allowedFileTypes, rateLimits } = req.body;
    res.status(200).json({ success: true, message: 'Settings updated (runtime only)', data: { maintenanceMode, registrationEnabled, maxScanSize, allowedFileTypes, rateLimits } });
  } catch (error) { next(error); }
};
