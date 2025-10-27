const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/userModel');
const notificationService = require('./notificationController');
const logger = require('../utils/logger');

const otpStore = new Map(); // Use Map instead of object for better performance

exports.sendOtp = async (req, res) => {
  try {
    const { phone } = req.body;

    // Check if user is locked
    const existingUser = await User.findOne({ phone });
    if (existingUser && existingUser.isLocked) {
      logger.warn(`Login attempt for locked account: ${phone}`);
      return res.status(423).json({
        message:
          'Account is temporarily locked due to too many failed attempts.',
      });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore.set(phone, {
      otp: await bcrypt.hash(otp, 10),
      expires: Date.now() + 300000, // 5 minutes
      attempts: 0,
    });

    logger.info(`OTP sent to ${phone}`);

    // Log OTP in development only
    if (process.env.NODE_ENV === 'development') {
      console.log(`\n\n>>>>>> OTP for ${phone} is: ${otp} <<<<<<\n\n`);
    }

    res.status(200).json({
      message: 'OTP sent successfully.',
      userExists: !!existingUser,
    });
  } catch (error) {
    logger.error('Error sending OTP:', error);
    res.status(500).json({ message: 'Failed to send OTP. Please try again.' });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const { phone, otp, name } = req.body;
    const storedOtpData = otpStore.get(phone);

    if (!storedOtpData) {
      return res
        .status(400)
        .json({ message: 'OTP not found. Please request a new one.' });
    }

    if (Date.now() > storedOtpData.expires) {
      otpStore.delete(phone);
      return res
        .status(400)
        .json({ message: 'OTP has expired. Please request a new one.' });
    }

    // Check OTP attempts
    if (storedOtpData.attempts >= 3) {
      otpStore.delete(phone);
      // Increment login attempts for user
      const user = await User.findOne({ phone });
      if (user) {
        await user.incLoginAttempts();
      }
      return res
        .status(400)
        .json({
          message: 'Too many incorrect attempts. Please request a new OTP.',
        });
    }

    const isValidOtp = await bcrypt.compare(otp, storedOtpData.otp);
    if (!isValidOtp) {
      storedOtpData.attempts += 1;
      otpStore.set(phone, storedOtpData);
      return res.status(400).json({ message: 'Invalid OTP.' });
    }

    let user = await User.findOne({ phone });

    if (!user) {
      // If user is new, a name is required to create an account
      if (!name || !name.trim()) {
        return res
          .status(400)
          .json({ message: 'Name is required for new accounts.' });
      }
      user = await User.create({
        phone,
        name: name.trim(),
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
      });

      // Send welcome notification
      try {
        await notificationService.sendWelcomeMessage(user);
      } catch (error) {
        logger.warn('Failed to send welcome notification:', error);
      }

      logger.info(`New user registered: ${phone}`);
    } else {
      // Reset login attempts on successful login
      await user.resetLoginAttempts();
      // Update last login
      user.lastLogin = new Date();
      await user.save();
      logger.info(`User logged in: ${phone}`);
    }

    // Clear OTP
    otpStore.delete(phone);

    const payload = { user: { id: user.id } };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '1d',
    });

    res.status(200).json({
      message: 'Login successful!',
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
      },
    });
  } catch (error) {
    logger.error('Error during OTP verification:', error);
    res.status(500).json({ message: 'Server error during login process.' });
  }
};
