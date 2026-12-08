import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  getUserByEmail,
  getUserById,
  insertUser,
  recordUserLoginStmt,
  insertLoginLogStmt
} from '../db.js';

function recordLoginAttempt(req, { userId = null, email, role = null, status, createdAt = new Date().toISOString() }) {
  try {
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || null;
    const userAgent = req.get('user-agent') ? String(req.get('user-agent')).slice(0, 250) : null;
    insertLoginLogStmt.run({
      userId,
      email,
      role,
      status,
      ipAddress: ipAddress ? String(ipAddress).slice(0, 80) : null,
      userAgent,
      createdAt
    });
  } catch (logErr) {
    console.error('Could not record login log:', logErr.message);
  }
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('FATAL: JWT_SECRET environment variable is missing.');
  }
  return secret;
}

export async function register(req, res) {
  try {
    const { name, email, password, phone, farmLocation } = req.body;

    // Input validation
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Valid farmer name is required (at least 2 characters).' });
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'A valid email address is required.' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = getUserByEmail.get(normalizedEmail);
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account is already registered with this email.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const userId = 'usr_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    const createdAt = new Date().toISOString();

    insertUser.run({
      id: userId,
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone ? phone.trim() : '',
      farmLocation: farmLocation ? farmLocation.trim() : 'Andhra Pradesh, India',
      role: 'customer',
      createdAt
    });

    recordUserLoginStmt.run({ id: userId, now: createdAt });
    recordLoginAttempt(req, {
      userId,
      email: normalizedEmail,
      role: 'customer',
      status: 'registered',
      createdAt
    });

    const token = jwt.sign({ id: userId, email: normalizedEmail }, getJwtSecret(), { expiresIn: '7d' });

    const newUser = getUserById.get(userId);

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: newUser
    });
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ success: false, message: 'Server error during registration' });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide both email and password.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = getUserByEmail.get(normalizedEmail);
    if (!user) {
      recordLoginAttempt(req, { email: normalizedEmail, status: 'failed' });
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      recordLoginAttempt(req, { userId: user.id, email: user.email, role: user.role, status: 'failed' });
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (user.is_active === 0) {
      recordLoginAttempt(req, { userId: user.id, email: user.email, role: user.role, status: 'blocked' });
      return res.status(403).json({
        success: false,
        message: 'This account has been disabled. Please contact the store owner.'
      });
    }

    const now = new Date().toISOString();
    recordUserLoginStmt.run({ id: user.id, now });
    recordLoginAttempt(req, {
      userId: user.id,
      email: user.email,
      role: user.role,
      status: 'success',
      createdAt: now
    });

    const token = jwt.sign({ id: user.id, email: user.email }, getJwtSecret(), { expiresIn: '7d' });

    const userProfile = getUserById.get(user.id) || {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      farmLocation: user.farm_location,
      role: user.role,
      lastLoginAt: now,
      loginCount: (user.login_count || 0) + 1,
      createdAt: user.created_at
    };

    return res.json({
      success: true,
      message: 'Login successful',
      token,
      user: userProfile
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Server error during login' });
  }
}

export function getCurrentUser(req, res) {
  // If requireAuth middleware is run, req.user is already set
  if (req.user) {
    return res.json({ success: true, user: req.user });
  }
  return res.status(401).json({ success: false, message: 'Not authenticated' });
}
