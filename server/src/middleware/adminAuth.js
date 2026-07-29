import { verifyToken } from '../utils/jwt.js';
import { sanitizeUser } from '../utils/helpers.js';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';

const ADMIN_ROLES = ['admin', 'moderator', 'support', 'content_manager'];

export const requireAdmin = (requiredPermissions = []) => {
  return async (req, res, next) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
      }

      const decoded = verifyToken(token);
      const user = await User.findById(decoded.id);

      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid token. User not found.' });
      }
      if (!ADMIN_ROLES.includes(user.role)) {
        return res.status(403).json({ success: false, message: 'Access denied. Admin privileges required.' });
      }

      if (user.isSuspended) {
        return res.status(403).json({ success: false, message: 'Account is suspended.' });
      }

      const perms = Array.isArray(requiredPermissions) ? requiredPermissions : requiredPermissions ? [requiredPermissions] : [];
      if (perms.length > 0) {
        const hasPermission = perms.every((perm) => {
          const [area, level] = perm.split('.');
          const userLevel = user.permissions?.[area] || 'none';
          const levels = ['none', 'read', 'write', 'admin'];
          return levels.indexOf(userLevel) >= levels.indexOf(level);
        });

        if (!hasPermission) {
          return res.status(403).json({ success: false, message: 'Insufficient permissions.' });
        }
      }

      req.user = sanitizeUser(user);
      req.admin = user;
      req.clientIp = req.ip || req.connection?.remoteAddress;
      next();
    } catch (error) {
      return res.status(401).json({ success: false, message: 'Invalid token.' });
    }
  };
};

export const logAudit = (action, targetModel = null, getDescription = () => '') => {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = async function (body) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          const targetId = req.params?.id || req.body?._id || null;
          await AuditLog.create({
            adminId: req.user?.id,
            action,
            targetModel,
            targetId,
            description: getDescription(req) || `${action} performed`,
            metadata: { method: req.method, path: req.originalUrl },
            ip: req.ip,
            severity: action.includes('delete') || action.includes('suspend') ? 'warning' : 'info',
          });
        } catch (err) {
          console.error('Audit log error:', err.message);
        }
      }
      return originalJson(body);
    };
    next();
  };
};

export default { requireAdmin, logAudit };
