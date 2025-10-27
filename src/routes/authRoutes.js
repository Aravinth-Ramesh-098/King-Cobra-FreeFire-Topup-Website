const express = require('express');
const router = express.Router();
const { sendOtp, verifyOtp } = require('../controllers/authController');
// const { authLimiter } = require('../middleware/rateLimiter');
const {
  validateSendOTP,
  validateVerifyOTP,
} = require('../middleware/validation');

router.post('/send-otp', validateSendOTP, sendOtp);
router.post('/verify-otp', validateVerifyOTP, verifyOtp);

module.exports = router;
