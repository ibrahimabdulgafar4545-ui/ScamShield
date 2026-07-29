import express from 'express';
import {
  getDashboard,
  getUsers, getUserById, updateUser, suspendUser, unsuspendUser, deleteUser, resetUserPassword, getUserActivity,
  getAllReports, approveReport, rejectReport, deleteReport,
  getRoles, updateRole, assignRole,
  getAiConfig, updateAiConfig, getAiUsageStats,
  getAuditLogs,
  getAnalytics,
  getSystemStatus, getRecentErrors, getBackgroundJobs,
  getSettings, updateSettings,
} from '../controllers/adminController.js';
import { requireAdmin } from '../middleware/adminAuth.js';

const router = express.Router();

router.get('/dashboard', requireAdmin(), getDashboard);

router.get('/users', requireAdmin('users.read'), getUsers);
router.get('/users/:id', requireAdmin('users.read'), getUserById);
router.put('/users/:id', requireAdmin('users.write'), updateUser);
router.put('/users/:id/suspend', requireAdmin('users.write'), suspendUser);
router.put('/users/:id/unsuspend', requireAdmin('users.write'), unsuspendUser);
router.delete('/users/:id', requireAdmin('users.admin'), deleteUser);
router.post('/users/:id/reset-password', requireAdmin('users.write'), resetUserPassword);
router.get('/users/:id/activity', requireAdmin('users.read'), getUserActivity);

router.get('/reports', requireAdmin('reports.read'), getAllReports);
router.put('/reports/:id/approve', requireAdmin('reports.write'), approveReport);
router.put('/reports/:id/reject', requireAdmin('reports.write'), rejectReport);
router.delete('/reports/:id', requireAdmin('reports.admin'), deleteReport);

router.get('/roles', requireAdmin('roles.read'), getRoles);
router.put('/roles/:role', requireAdmin('roles.admin'), updateRole);
router.post('/roles/assign', requireAdmin('roles.admin'), assignRole);

router.get('/ai/config', requireAdmin('ai.read'), getAiConfig);
router.put('/ai/config', requireAdmin('ai.write'), updateAiConfig);
router.get('/ai/usage', requireAdmin('ai.read'), getAiUsageStats);

router.get('/audit-logs', requireAdmin('audit.read'), getAuditLogs);
router.get('/analytics', requireAdmin('analytics.read'), getAnalytics);

router.get('/system/status', requireAdmin(), getSystemStatus);
router.get('/system/errors', requireAdmin('audit.read'), getRecentErrors);
router.get('/system/jobs', requireAdmin(), getBackgroundJobs);

router.get('/settings', requireAdmin('settings.read'), getSettings);
router.put('/settings', requireAdmin('settings.write'), updateSettings);

router.get('/cases', requireAdmin('reports.read'), async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status, severity, search } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const query = {};
    if (status) query.status = status;
    if (severity) query.severity = severity;
    if (search) query.title = { $regex: search, $options: 'i' };
    const m = await import('../models/CaseFile.js').then(m => m.default);
    const [cases, total] = await Promise.all([
      m.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      m.countDocuments(query),
    ]);
    res.json({ success: true, data: { cases, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } } });
  } catch (e) { next(e); }
});

router.get('/cases/:id', requireAdmin('reports.read'), async (req, res, next) => {
  try {
    const m = await import('../models/CaseFile.js').then(m => m.default);
    const caseFile = await m.findById(req.params.id).populate('investigations').populate('communityReports').populate('assignedTo', 'name email');
    if (!caseFile) return res.status(404).json({ success: false, message: 'Case not found' });
    res.json({ success: true, data: { caseFile } });
  } catch (e) { next(e); }
});

router.put('/cases/:id/status', requireAdmin('reports.write'), async (req, res, next) => {
  try {
    const m = await import('../models/CaseFile.js').then(m => m.default);
    const caseFile = await m.findById(req.params.id);
    if (!caseFile) return res.status(404).json({ success: false, message: 'Case not found' });
    caseFile.status = req.body.status;
    caseFile.timeline.push({ action: 'status_changed', description: `Admin changed status to ${req.body.status}`, performedBy: req.user.id, timestamp: new Date() });
    if (req.body.status === 'resolved') caseFile.resolvedAt = new Date();
    await caseFile.save();
    res.json({ success: true, message: 'Case status updated', data: { caseFile } });
  } catch (e) { next(e); }
});

export default router;
