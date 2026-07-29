import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'user.create', 'user.update', 'user.delete', 'user.suspend', 'user.unsuspend',
        'user.role_change', 'user.password_reset',
        'report.approve', 'report.reject', 'report.delete', 'report.feature', 'report.pin',
        'article.create', 'article.update', 'article.delete', 'article.publish',
        'notification.broadcast', 'notification.system_alert',
        'settings.update', 'ai_config.update', 'report.merge',
        'role.create', 'role.update', 'role.delete',
        'login', 'logout',
      ],
    },
    targetModel: {
      type: String,
      enum: ['User', 'Report', 'EducationalContent', 'Notification', 'Role', 'AiConfig', 'System'],
      default: null,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    description: {
      type: String,
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ip: {
      type: String,
      default: null,
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical'],
      default: 'info',
    },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ adminId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
