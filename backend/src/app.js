const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const { rateLimitNormal } = require('./middleware/resourceProtection');
const path = require('path');
const { clerkMiddleware } = require('@clerk/express');

const config = require('./config/env');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth.routes');
const researchRoutes = require('./routes/research.routes');
const adminRoutes = require('./routes/admin.routes');
const publicRoutes = require('./routes/public.routes');
const chatRoutes = require('./routes/chat.routes');
const defaultBorders = require('./services/document/defaultBorders');

const app = express();

const isProduction = config.nodeEnv === 'production';
const allowedOrigins = [
  config.frontendUrl,
  'https://baxthifududeye.online',
  'https://www.baxthifududeye.online',
  'http://baxthifududeye.online',
  'http://www.baxthifududeye.online'
].filter(Boolean);

// =============================================================================
// FIX 4: Production Content Security Policy
// Carefully scoped to allow Clerk, fonts, PDF preview, and API communication.
// =============================================================================
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      defaultSrc: ["'self'"],

      // Scripts: self + Clerk's script CDN
      scriptSrc: [
        "'self'",
        'https://cdn.jsdelivr.net',          // Clerk component script CDN
        'https://*.clerk.accounts.dev',
        'https://clerk.accounts.dev',
        // unsafe-inline required by Clerk modal/component injection; documented Clerk requirement
        "'unsafe-inline'"
      ],

      // Styles: self + Google Fonts + Clerk inline styles
      styleSrc: [
        "'self'",
        'https://fonts.googleapis.com',
        "'unsafe-inline'"                    // Clerk UI + dynamic style injection requires this
      ],

      // Fonts: Google Fonts CDN (Amiri, Cairo, etc.)
      fontSrc: [
        "'self'",
        'https://fonts.gstatic.com',
        'data:'
      ],

      // Images: self + Clerk avatar CDN + data URIs (cover logos)
      imgSrc: [
        "'self'",
        'data:',
        'blob:',
        'https://img.clerk.com',
        'https://images.clerk.dev',
        'https://*.clerk.accounts.dev'
      ],

      // Connections: self + Clerk API + OpenRouter AI API + backend API
      connectSrc: [
        "'self'",
        'https://api.clerk.dev',
        'https://clerk.accounts.dev',
        'https://*.clerk.accounts.dev',
        'https://openrouter.ai',
        'https://baxthifududeye.online',
        'https://www.baxthifududeye.online',
        config.frontendUrl,
        // Allow backend API URL (same-origin in production, cross-origin in dev)
        ...(config.frontendUrl ? [config.frontendUrl] : [])
      ],

      // Frames: Clerk requires iframe for modal-based auth
      frameSrc: [
        "'self'",
        'https://clerk.accounts.dev',
        'https://*.clerk.accounts.dev',
        'https://accounts.google.com'         // Google OAuth popup frame
      ],

      // Workers: allow blob workers for PDF/print rendering
      workerSrc: ["'self'", 'blob:'],

      // Objects: disable entirely (no Flash/plugins)
      objectSrc: ["'none'"],

      // Base URI: restrict to self
      baseUri: ["'self'"],

      // Form actions: restrict to self
      formAction: ["'self'"],

      // Upgrade insecure requests in production
      ...(isProduction ? { upgradeInsecureRequests: [] } : {})
    }
  },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }, // Required for Google OAuth popup
  hsts: isProduction ? { maxAge: 31536000, includeSubDomains: true, preload: true } : false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  xFrameOptions: { action: 'sameorigin' }
}));

// =============================================================================
// CORS
// =============================================================================
app.use(cors({
  origin: (origin, callback) => {
    if (!isProduction) {
      return callback(null, true);
    }
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('CORS policy: Not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With', 'Origin', 'Cache-Control', 'Pragma'],
  credentials: true
}));

// Cookie Parser Middleware
app.use(cookieParser(config.cookieSecret));

// Global API rate limiter — user-keyed (authenticated user ID preferred over IP).
// Individual expensive routes apply their own stricter limits on top of this.
// This baseline prevents raw API flooding by unauthenticated actors.
app.use('/api', rateLimitNormal);

// Logging & Parsing
if (config.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}
app.use(express.json({
  limit: '10mb',
  verify: (req, res, buf) => {
    req.rawBody = buf.toString('utf8');
  }
}));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// =============================================================================
// FIX 3: Clerk Authentication Middleware (server-side only, secret key never exposed)
// CLERK_SECRET_KEY is loaded from environment variable only via config.clerkSecretKey.
// The publishable key is the only Clerk value sent to the frontend via VITE_CLERK_PUBLISHABLE_KEY.
// =============================================================================
app.use(clerkMiddleware());

// Server-Side Maintenance Mode Enforcement (Permits admins, blocks public when active)
const maintenanceMiddleware = require('./middleware/maintenanceMiddleware');
app.use(maintenanceMiddleware);

// Static uploads
app.use('/uploads', express.static(config.uploadDir));
app.use('/api/uploads', express.static(config.uploadDir));

// Public Borders Endpoint for frontend selector
app.get('/api/borders/public', (req, res) => {
  return res.json({
    success: true,
    data: { borders: defaultBorders }
  });
});

// Alias for general site settings
const cmsController = require('./controllers/cmsController');
app.get('/api/settings', cmsController.getPublicSettings);

// API Routes
app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/researches', researchRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chat', chatRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'AI Research Assistant API',
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    code: 'ENDPOINT_NOT_FOUND',
    message: 'المسار المطلوب غير موجود'
  });
});

// Global Error Handler
app.use(errorHandler);

module.exports = app;
