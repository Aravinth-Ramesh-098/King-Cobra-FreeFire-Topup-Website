const logger = require('../utils/logger');

// Middleware to send CSRF token to client
const sendCsrfToken = (req, res, next) => {
  try {
    // Send CSRF token in response headers for AJAX requests
    res.set('X-CSRF-Token', req.csrfToken());
    next();
  } catch (error) {
    logger.error('CSRF token generation error:', error);
    next();
  }
};

// Error handler for CSRF validation failures
const handleCsrfError = (err, req, res, next) => {
  if (err.code === 'EBADCSRFTOKEN') {
    logger.warn(`CSRF token validation failed for IP: ${req.ip}, Path: ${req.path}`);
    return res.status(403).json({
      error: 'CSRF token validation failed. Please refresh the page and try again.',
    });
  }
  next(err);
};

module.exports = {
  sendCsrfToken,
  handleCsrfError,
};