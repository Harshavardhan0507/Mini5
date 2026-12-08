import './env.js';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import helmet from 'helmet';

// Fail fast on startup if critical security environment variables are missing (in production non-Vercel)
if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === 'production' && !process.env.VERCEL) {
    console.error('\n❌ FATAL CONFIGURATION ERROR:');
    console.error('The JWT_SECRET environment variable is not defined.');
    console.error('Please create a server/.env file with a strong JWT_SECRET (e.g. JWT_SECRET=your_secure_secret_key).\n');
    process.exit(1);
  } else {
    console.warn('⚠️ WARNING: JWT_SECRET is not set. Using temporary fallback. Configure JWT_SECRET in your environment or Vercel project settings.');
    process.env.JWT_SECRET = 'kisan_temp_jwt_secret_please_set_in_production_environment_2026';
  }
}

import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import orderRoutes from './routes/orders.js';
import adminRoutes from './routes/admin.js';
import { seedDatabase } from './seed.js';
import { getMailerStatus, verifyMailer } from './services/mailer.js';
import { getN8nStatus } from './services/n8n.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Behind a reverse proxy (Render, Railway, nginx) so rate limits see the real client IP
app.set('trust proxy', 1);

// Security HTTP headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        connectSrc: ["'self'", ...allowedOrigins],
        fontSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"]
      }
    }
  })
);

// Restrict browser origins to the configured frontend(s) or same-origin / Vercel preview domains
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true); // curl, server-to-server, health checks
      if (allowedOrigins.includes(origin)) return callback(null, true);
      if (process.env.NODE_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      if (process.env.VERCEL) {
        try {
          const originUrl = new URL(origin);
          if (originUrl.hostname.endsWith('.vercel.app') || originUrl.hostname === 'localhost') {
            return callback(null, true);
          }
        } catch (_) {}
      }
      return callback(null, false);
    }
  })
);

app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Serve uploaded product images statically
const uploadsDir = process.env.UPLOADS_DIR || (process.env.VERCEL ? '/tmp/uploads' : path.join(__dirname, 'uploads'));
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir, { fallthrough: true, maxAge: '7d' }));

// API Routes
// No rate limit on /api/auth: every failed attempt is still written to the
// logins table with its IP, so abuse is visible in Admin -> Accounts & Logins.
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/api/health', (req, res) => {
  const mailer = getMailerStatus();
  const n8n = getN8nStatus();
  res.json({
    status: 'online',
    service: 'KisanAgro Fertilizer Store API',
    version: '2.1.0',
    db: 'SQLite (WAL Mode)',
    orderNotifications: mailer.configured
      ? `email (${mailer.recipient})`
      : n8n.configured
        ? `n8n webhook (${n8n.webhookUrl} -> ${mailer.recipient})`
        : `email not configured — logging to admin panel (${mailer.recipient})`,
    n8nWebhook: n8n.configured ? n8n.webhookUrl : 'not configured',
    timestamp: new Date().toISOString()
  });
});

// Unknown API route -> JSON 404 instead of the SPA fallback
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'API route not found.' });
});

// Serve the built React app when it exists (single-host deployment)
const clientDist = path.join(__dirname, '../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist, { maxAge: '1h', index: false }));
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Global Express Error-Handling Middleware (Ensures JSON responses, never HTML 500)
app.use((err, req, res, next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Malformed JSON in request body.' });
  }
  console.error('Unhandled server error:', err);
  const statusCode = err.statusCode || err.status || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'An unexpected error occurred on the server.'
  });
});

// Initialize database tables and initial demo data
try {
  await seedDatabase();
} catch (seedErr) {
  console.error('Database initialization warning/failure:', seedErr);
}

// In traditional hosting / local dev, listen on the configured port.
// On Vercel, the default exported Express app is managed by Vercel serverless / fluid compute.
if (!process.env.VERCEL) {
  const mailer = getMailerStatus();
  const n8n = getN8nStatus();
  app.listen(PORT, () => {
    console.log(`🌾 KisanAgro Backend Server running on http://localhost:${PORT}`);
    console.log(`🔒 Security active: Helmet headers, CORS allowlist, SQLite persistence`);
    console.log(
      mailer.configured
        ? `📧 New orders are emailed to ${mailer.recipient} via ${mailer.host}`
        : `📭 SMTP not configured — orders are saved and recorded in the email log (target ${mailer.recipient})`
    );
    if (n8n.configured) {
      console.log(`🔗 n8n order webhook active: ${n8n.webhookUrl} (recipient ${mailer.recipient})`);
    }
  });

  // Prove the mail login works now, instead of discovering it on the first order.
  if (mailer.configured) {
    verifyMailer().then((check) => {
      if (check.ok) {
        console.log(`✅ SMTP login verified for ${mailer.host} — order emails will be delivered.`);
      } else {
        console.error(`❌ SMTP check failed (${check.reason}): ${check.error}`);
        console.error('   Order emails will NOT be sent until this is fixed.');
      }
    });
  } else {
    console.warn('⚠️  Order emails are off. Set SMTP_HOST, SMTP_USER and SMTP_PASS in server/.env.');
  }
}

export default app;
