const express = require('express');
const router = express.Router();
const {
  login,
  getPendingOrders,
  approveOrder,
  rejectOrder,
  getAllUsers,
  getUserDetails,
  getAnalytics,
} = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');
// const { adminLimiter } = require('../middleware/rateLimiter');
const {
  validateAdminLogin,
  validateOrderAction,
  validateUserAction,
} = require('../middleware/validation');

// Auth
router.post('/login', validateAdminLogin, login);

// Order Management
router.get('/pending-orders', authMiddleware, getPendingOrders);
router.post(
  '/approve-order/:id',
  authMiddleware,
  validateOrderAction,
  approveOrder
);
router.post(
  '/reject-order/:id',
  authMiddleware,
  validateOrderAction,
  rejectOrder
);

// User Hub
router.get('/users', authMiddleware, getAllUsers);
router.get('/users/:id', authMiddleware, validateUserAction, getUserDetails);

// Analytics
router.get('/analytics', authMiddleware, getAnalytics);

module.exports = router;
