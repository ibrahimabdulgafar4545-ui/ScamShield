import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendPushNotification } from '../utils/pushNotifications.js';

function getNotificationIcon(type) {
  const icons = {
    investigation_completed: 'check-circle',
    investigation_failed: 'alert-triangle',
    report_approved: 'check-circle',
    report_rejected: 'x-circle',
    new_report_nearby: 'map-pin',
    reputation_changed: 'shield',
    phone_multiple_reports: 'phone',
    email_reported: 'mail',
    new_content: 'book-open',
    admin_announcement: 'megaphone',
  };
  return icons[type] || 'bell';
}

export const createNotification = async (req, res, next) => {
  try {
    const { userId, type, title, message, actionUrl, actionLabel, metadata } = req.body;
    if (!userId || !type || !title || !message) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      icon: getNotificationIcon(type),
      actionUrl: actionUrl || '/dashboard',
      actionLabel: actionLabel || 'View',
      metadata: metadata || {},
    });
    return res.status(201).json({ success: true, data: { notification } });
  } catch (error) {
    next(error);
  }
};

export const getNotifications = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { limit = 20, skip = 0, unreadOnly } = req.query;
    const query = { userId };
    if (unreadOnly === 'true') query.read = false;
    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).skip(parseInt(skip)).limit(parseInt(limit)),
      Notification.countDocuments(query),
      Notification.countDocuments({ userId, read: false }),
    ]);
    return res.json({ success: true, data: { notifications, total, unreadCount } });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId },
      { read: true },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }
    return res.json({ success: true, data: { notification } });
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    const userId = req.user.id;
    await Notification.updateMany({ userId, read: false }, { read: true });
    return res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

export const clearNotifications = async (req, res, next) => {
  try {
    const userId = req.user.id;
    await Notification.deleteMany({ userId });
    return res.json({ success: true, message: 'All notifications cleared' });
  } catch (error) {
    next(error);
  }
};

export const subscribeToPush = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { subscription } = req.body;
    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ success: false, message: 'Invalid subscription' });
    }
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { pushSubscription: subscription } },
      { new: true }
    );
    return res.json({ success: true, message: 'Push subscription saved' });
  } catch (error) {
    next(error);
  }
};

export const unsubscribeFromPush = async (req, res, next) => {
  try {
    const userId = req.user.id;
    await User.findByIdAndUpdate(userId, { $unset: { pushSubscription: 1 } });
    return res.json({ success: true, message: 'Push subscription removed' });
  } catch (error) {
    next(error);
  }
};

export const sendTestPush = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    if (!user?.pushSubscription) {
      return res.status(400).json({ success: false, message: 'No push subscription found' });
    }
    await sendPushNotification(user.pushSubscription, {
      title: 'Test Notification',
      body: 'Push notifications are working!',
      url: '/dashboard',
      icon: '/icons/icon-192x192.png',
    });
    return res.json({ success: true, message: 'Test push sent' });
  } catch (error) {
    next(error);
  }
};

export async function createAndSendNotification(userId, type, title, message, options = {}) {
  const { actionUrl, actionLabel, metadata, sendPush = true } = options;
  const notification = await Notification.create({
    userId,
    type,
    title,
    message,
    icon: getNotificationIcon(type),
    actionUrl: actionUrl || '/dashboard',
    actionLabel: actionLabel || 'View',
    metadata: metadata || {},
  });
  if (sendPush) {
    try {
      const user = await User.findById(userId);
      if (user?.pushSubscription) {
        await sendPushNotification(user.pushSubscription, {
          title,
          body: message,
          url: actionUrl || '/dashboard',
          icon: '/icons/icon-192x192.png',
        });
      }
    } catch {
      // push failed, notification still stored
    }
  }
  return notification;
}