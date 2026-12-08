import jwt from 'jsonwebtoken';
import { getUserById } from '../db.js';

/** Staff roles that may open the business dashboard, lowest to highest. */
export const STAFF_ROLES = ['admin', 'owner'];

export function isStaff(user) {
  return Boolean(user && STAFF_ROLES.includes(user.role));
}

export function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.'
      });
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error('CRITICAL: JWT_SECRET environment variable is missing.');
      return res.status(500).json({ success: false, message: 'Server authentication configuration error.' });
    }

    const decoded = jwt.verify(token, secret);
    const user = getUserById.get(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists. Please log in again.'
      });
    }
    if (user.isActive === 0) {
      return res.status(403).json({
        success: false,
        message: 'This account has been disabled. Contact the store owner.'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session token. Please log in again.'
    });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
  }
  if (!isStaff(req.user)) {
    return res.status(403).json({ success: false, message: 'Admin access required.' });
  }
  next();
}

/** Only the owner can grant or revoke staff access and disable accounts. */
export function requireOwner(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required. Please log in.' });
  }
  if (req.user.role !== 'owner') {
    return res.status(403).json({
      success: false,
      message: 'Only the store owner can change team access.'
    });
  }
  next();
}
