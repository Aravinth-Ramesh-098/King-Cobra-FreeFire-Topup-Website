const express = require('express');
const router = express.Router();
const { getAdvancedAnalytics, getRealtimeMetrics } = require('../controllers/analyticsController');
const authMiddleware = require('../middleware/authMiddleware');

// All analytics routes require admin authentication
router.use(authMiddleware);

// @route   GET /api/analytics/advanced
// @desc    Get advanced analytics with detailed metrics
// @access  Private (Admin only)
router.get('/advanced', getAdvancedAnalytics);

// @route   GET /api/analytics/realtime
// @desc    Get real-time dashboard metrics
// @access  Private (Admin only)
router.get('/realtime', getRealtimeMetrics);

module.exports = router;