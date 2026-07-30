import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        'investigation_completed',
        'investigation_failed',
        'report_approved',
        'report_rejected',
        'new_report_nearby',
        'reputation_changed',
        'phone_multiple_reports',
        'email_reported',
        'new_content',
        'admin_announcement',
      ],
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    icon: {
      type: String,
      default: 'bell',
    },
    actionUrl: {
      type: String,
      default: '/dashboard',
    },
    actionLabel: {
      type: String,
      default: 'View',
    },
    read: {
      type: Boolean,
      default: false,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, read: 1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;