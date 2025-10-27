const express = require('express');
const router = express.Router();
const {
  getDashboardData,
  verifyFreeFireUID,
} = require('../controllers/userController');
const authMiddleware = require('../middleware/authMiddleware');
const { validateVerifyUID, validateUpdateProfile } = require('../middleware/validation');

// @route   GET /api/user/dashboard-data
// @desc    Get all data for the user's dashboard (name, orders, etc.)
// @access  Private (Requires login)
router.get('/dashboard-data', authMiddleware, getDashboardData);

// @route   POST /api/user/verify-uid
// @desc    Verify a Free Fire UID by calling the Python API
// @access  Private (Requires login)
router.post(
  '/verify-uid',
  authMiddleware,
  validateVerifyUID,
  verifyFreeFireUID
);

// @route   PUT /api/user/profile
// @desc    Update user profile information
// @access  Private (Requires login)
router.put('/profile', authMiddleware, validateUpdateProfile, require('../controllers/userController').updateProfile);

module.exports = router;
