import webpush from 'web-push';

function ensureVapid() {
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) return;
  try {
    webpush.setVapidDetails(
      'mailto:ibrahimbolarin5@gmail.com',
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );
  } catch {}
}

export async function sendPushNotification(subscription, payload) {
  ensureVapid();
  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload));
    return { success: true };
  } catch (error) {
    if (error.statusCode === 410 || error.statusCode === 404) {
      console.log('Push subscription expired or invalid, removing:', error.message);
      return { success: false, expired: true };
    }
    console.error('Push notification error:', error.message);
    throw error;
  }
}

export function generateVapidKeys() {
  return webpush.generateVAPIDKeys();
}