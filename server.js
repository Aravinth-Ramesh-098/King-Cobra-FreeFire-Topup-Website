// Load environment variables from .env file
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const csrf = require('csurf');
const path = require('path');
const connectDB = require('./src/config/db');
const cache = require('./src/utils/cache');
const logger = require('./src/utils/logger');
const backupManager = require('./src/utils/backup');
const imageOptimizer = require('./src/utils/imageOptimizer');
const SocketManager = require('./src/utils/socketManager');
// const { apiLimiter } = require('./src/middleware/rateLimiter');
const { sendCsrfToken, handleCsrfError } = require('./src/middleware/csrf');

// Initialize the Express app
const app = express();

// Connect to the MongoDB database
connectDB();

// Connect to Redis cache
cache.connect();

// --- Security Middlewares ---
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      scriptSrc: ["'self'", "https://cdn.jsdelivr.net", "'sha256-c+E9jw4EN9Fxxd+SEDrs8OP7mWIQwBuKemx94ia9WpA='", "'unsafe-inline'"],
      scriptSrcAttr: ["'unsafe-inline'"], // Allow inline event handlers
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://freefire-api-six.vercel.app"],
    },
  },
}));

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : ['http://localhost:3000'],
  credentials: true,
}));

// --- General Middlewares ---
app.use(compression()); // Enable gzip compression
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '1d',
  etag: true,
}));

// --- CSRF Protection ---
// Temporarily disable CSRF for debugging
// const csrfProtection = csrf({
//   cookie: {
//     httpOnly: true,
//     secure: process.env.NODE_ENV === 'production',
//     sameSite: 'lax'
//   }
// });
// app.use('/api/', csrfProtection);

// --- CSRF Protection ---
// app.use('/api/', sendCsrfToken);

// --- Rate Limiting ---
// Temporarily disable rate limiting for testing
// app.use('/api/', apiLimiter);

// --- API Routes ---
app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/orders', require('./src/routes/orderRoutes'));
app.use('/api/admin', require('./src/routes/adminRoutes'));
app.use('/api/analytics', require('./src/routes/analyticsRoutes'));
app.use('/api/user', require('./src/routes/userRoutes'));
app.use('/api/profile', require('./src/routes/profileRoutes'));
// app.use('/api/auth', require('./src/routes/csrfRoutes')); // Disabled CSRF routes

// --- Frontend Routes ---
app.get('/', (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'index.html'))
);
app.get('/login', (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'login.html'))
);
app.get('/dashboard', (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'))
);
app.get('/admin', (req, res) =>
  res.sendFile(path.join(__dirname, 'public', 'admin', 'index.html'))
);

// --- CSRF Error Handler ---
app.use(handleCsrfError);

// --- Error Handling Middleware ---
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
  });

  // Handle multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: 'File too large. Maximum size is 5MB.' });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: 'Validation error.', details: err.message });
  }

  res.status(500).json({ message: 'Internal server error.' });
});

// --- 404 Handler ---
app.use((req, res) => {
  logger.warn(`404 - Route not found: ${req.method} ${req.url}`);
  res.status(404).sendFile(path.join(__dirname, 'public', '404.html'));
});

// --- Graceful Shutdown ---
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await cache.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await cache.disconnect();
  process.exit(0);
});

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  logger.info(`Server is running on http://localhost:${PORT}`);
  console.log(`Server is running on http://localhost:${PORT}`);

  // Start scheduled backups
  backupManager.startScheduledBackups();
});

// Initialize Socket.IO
const socketManager = new SocketManager(server);
logger.info('Socket.IO initialized');

// Make socket manager available globally for controllers
global.socketManager = socketManager;
