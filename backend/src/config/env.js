const path = require('path');
const dotenv = require('dotenv');

// Load .env from root or backend directory if present
dotenv.config({ path: path.join(__dirname, '../../.env') });
dotenv.config({ path: path.join(__dirname, '../.env') });

const isProduction = process.env.NODE_ENV === 'production';

// Safe default MongoDB URI (Localhost first, fallback to cloud cluster)
const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/academic_research';
const DEFAULT_JWT_SECRET = 'academic_research_assistant_jwt_secret_key_2026_secure';
const DEFAULT_COOKIE_SECRET = 'academic_research_assistant_cookie_secret_2026';
const DEFAULT_CLERK_PUB = 'pk_test_YWxlcnQtbW9sbHVzay0xODI2LmNsZXJrLmFjY291bnRzLmRldiQ';
const DEFAULT_CLERK_SEC = '';

const DEFAULT_MYSQL_HOST = 'localhost';
const DEFAULT_MYSQL_PORT = 3306;
const DEFAULT_MYSQL_USER = 'baxtbfjf_app';
const DEFAULT_MYSQL_PASSWORD = '';
const DEFAULT_MYSQL_DATABASE = 'baxtbfjf_research';

const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
  dbDriver: process.env.DB_DRIVER || 'mongodb',

  // MySQL Production Database
  mysqlHost: process.env.MYSQL_HOST || DEFAULT_MYSQL_HOST,
  mysqlPort: parseInt(process.env.MYSQL_PORT || DEFAULT_MYSQL_PORT, 10),
  mysqlUser: process.env.MYSQL_USER || DEFAULT_MYSQL_USER,
  mysqlPassword: process.env.MYSQL_PASSWORD || DEFAULT_MYSQL_PASSWORD,
  mysqlDatabase: process.env.MYSQL_DATABASE || DEFAULT_MYSQL_DATABASE,

  mongoUri: process.env.MONGODB_URI || DEFAULT_MONGODB_URI,
  clerkPublishableKey: process.env.CLERK_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || DEFAULT_CLERK_PUB,
  clerkSecretKey: process.env.CLERK_SECRET_KEY || DEFAULT_CLERK_SEC,
  jwtSecret: process.env.JWT_SECRET || DEFAULT_JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecret: process.env.COOKIE_SECRET || DEFAULT_COOKIE_SECRET,
  frontendUrl: process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173',
  uploadDir: process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads'),
  maxUploadMb: parseInt(process.env.MAX_UPLOAD_MB || '20', 10),
  
  // SMTP Email Configuration
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASSWORD || '',
    from: process.env.SMTP_FROM || 'منصة بحوثي الأكاديمية <noreply@academic.edu>'
  },

  ai: {
    provider: process.env.AI_PROVIDER || 'openrouter',
    model: process.env.AI_MODEL || 'nvidia/llama-3.1-nemotron-70b-instruct:free',
    apiKey: process.env.AI_API_KEY || process.env.OPENROUTER_API_KEY || ''
  },

  // Designated Super Admin emails
  superAdminEmails: (process.env.SUPER_ADMIN_EMAILS || 'abdikrimmireahmd@gmail.com')
    .split(',')
    .map(e => e.trim().toLowerCase())
    .filter(Boolean),

  // Soomar Pay Payment Gateway Configuration
  soomarPay: {
    secretKey: process.env.SOOMAR_PAY_SECRET_KEY || '',
    baseUrl: process.env.SOOMAR_PAY_BASE_URL || 'https://soomarpay.com/api',
    environment: process.env.SOOMAR_PAY_ENVIRONMENT || 'sandbox',
    defaultAmount: parseFloat(process.env.SOOMAR_PAY_DEFAULT_AMOUNT || '2.00')
  }
};

// Ensure @clerk/express clerkMiddleware and clerkClient always see resolved keys in process.env
if (config.clerkPublishableKey && !process.env.CLERK_PUBLISHABLE_KEY) {
  process.env.CLERK_PUBLISHABLE_KEY = config.clerkPublishableKey;
}
if (config.clerkSecretKey && !process.env.CLERK_SECRET_KEY) {
  process.env.CLERK_SECRET_KEY = config.clerkSecretKey;
}

module.exports = config;
