const { body, param, validationResult } = require('express-validator');
const logger = require('../utils/logger');

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    logger.warn('Validation errors:', {
      ip: req.ip,
      path: req.path,
      errors: errors.array(),
    });

    return res.status(400).json({
      error: 'Validation failed',
      details: errors.array().map((err) => ({
        field: err.param,
        message: err.msg,
      })),
    });
  }
  next();
};

// Validation rules
const validatePhone = body('phone')
  .trim()
  .isLength({ min: 10, max: 10 })
  .withMessage('Phone number must be exactly 10 digits')
  .isNumeric()
  .withMessage('Phone number must contain only digits');

const validateOTP = body('otp')
  .trim()
  .isLength({ min: 6, max: 6 })
  .withMessage('OTP must be exactly 6 digits')
  .isNumeric()
  .withMessage('OTP must contain only digits');

const validateName = body('name')
  .trim()
  .isLength({ min: 2, max: 50 })
  .withMessage('Name must be between 2 and 50 characters')
  .matches(/^[a-zA-Z\s]+$/)
  .withMessage('Name can only contain letters and spaces');

const validateEmail = body('email')
  .optional()
  .isEmail()
  .withMessage('Please provide a valid email address')
  .normalizeEmail();

const validateFreeFireUID = body('userFreeFireUid')
  .trim()
  .isLength({ min: 8, max: 13 })
  .withMessage('Free Fire UID must be between 8 and 13 digits')
  .isNumeric()
  .withMessage('Free Fire UID must contain only digits')
  .exists()
  .withMessage('Free Fire UID is required');

const validateProductName = body('productName')
  .trim()
  .notEmpty()
  .withMessage('Product name is required')
  .isLength({ max: 100 })
  .withMessage('Product name cannot exceed 100 characters');

const validateAmount = body('amount')
  .isNumeric()
  .withMessage('Amount must be a number')
  .isFloat({ min: 0 })
  .withMessage('Amount must be positive');

const validateTransactionId = body('transactionId')
  .optional()
  .trim()
  .isLength({ max: 50 })
  .withMessage('Transaction ID cannot exceed 50 characters');

const validateOrderId = param('id')
  .isMongoId()
  .withMessage('Invalid order ID format');

const validateUserId = param('id')
  .isMongoId()
  .withMessage('Invalid user ID format');

// Validation chains for different routes
const validateSendOTP = [validatePhone, handleValidationErrors];

const validateVerifyOTP = [
  validatePhone,
  validateOTP,
  // Name validation is handled in the controller, not here
  handleValidationErrors,
];

const validateCreateOrder = [
  validateProductName,
  validateAmount,
  validateFreeFireUID,
  body('userFreeFireIgn')
    .trim()
    .notEmpty()
    .withMessage('Free Fire IGN is required')
    .isLength({ max: 50 })
    .withMessage('Free Fire IGN cannot exceed 50 characters'),
  validateTransactionId,
  handleValidationErrors,
];

const validateVerifyUID = [validateFreeFireUID, handleValidationErrors];

const validateUpdateProfile = [
  validateName,
  validateEmail,
  handleValidationErrors,
];

const validateAdminLogin = [
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('password').trim().notEmpty().withMessage('Password is required'),
  handleValidationErrors,
];

const validateOrderAction = [validateOrderId, handleValidationErrors];

const validateUserAction = [validateUserId, handleValidationErrors];

module.exports = {
  validateSendOTP,
  validateVerifyOTP,
  validateCreateOrder,
  validateVerifyUID,
  validateUpdateProfile,
  validateAdminLogin,
  validateOrderAction,
  validateUserAction,
  handleValidationErrors,
};
