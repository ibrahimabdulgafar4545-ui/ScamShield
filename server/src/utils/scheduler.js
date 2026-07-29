import User from '../models/User.js';
import Scan from '../models/Scan.js';
import { sendWeeklyReportEmail } from './emailBrevo.js';

let intervalId = null;

export const runWeeklyReports = async () => {
  try {
    const users = await User.find({ email: { $ne: null, $ne: '' } }).limit(500);
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    for (const user of users) {
      try {
        const [totalScans, highRiskCount, topAgg] = await Promise.all([
          Scan.countDocuments({ userId: user._id, createdAt: { $gte: weekAgo } }),
          Scan.countDocuments({ userId: user._id, createdAt: { $gte: weekAgo }, 'aiAnalysis.riskLevel': 'high' }),
          Scan.aggregate([
            { $match: { userId: user._id, createdAt: { $gte: weekAgo } } },
            { $group: { _id: '$type', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 1 },
          ]),
        ]);

        if (totalScans === 0) continue;

        await sendWeeklyReportEmail(user.email, {
          name: user.name,
          totalScans,
          highRiskCount,
          topCategory: topAgg[0]?._id || 'N/A',
          period: `${weekAgo.toLocaleDateString()} - ${now.toLocaleDateString()}`,
        });
      } catch (err) {
        console.error('Weekly email failed for user', user._id, err.message);
      }
    }
  } catch (err) {
    console.error('Weekly reports job failed:', err.message);
  }
};

export const startWeeklyScheduler = () => {
  if (intervalId) return;
  const delayMs = 24 * 60 * 60 * 1000;
  intervalId = setInterval(() => {
    runWeeklyReports().catch(() => {});
  }, delayMs);
  setTimeout(() => {
    runWeeklyReports().catch(() => {});
  }, 5000);
};

export const stopWeeklyScheduler = () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
};

export default { runWeeklyReports, startWeeklyScheduler, stopWeeklyScheduler };
