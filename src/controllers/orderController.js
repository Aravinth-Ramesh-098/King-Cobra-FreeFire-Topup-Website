const Order = require('../models/orderModel');
const User = require('../models/userModel');
const imageOptimizer = require('../utils/imageOptimizer');
const notificationService = require('./notificationController');
const logger = require('../utils/logger');

exports.createOrder = async (req, res) => {
  try {
    const {
      productName,
      amount,
      userFreeFireUid,
      userFreeFireIgn,
      transactionId,
    } = req.body;

    // Validate file upload
    if (!req.file) {
      return res
        .status(400)
        .json({ message: 'Payment screenshot is required.' });
    }

    // Check file size (max 5MB)
    if (req.file.size > 5 * 1024 * 1024) {
      return res
        .status(400)
        .json({ message: 'File size must be less than 5MB.' });
    }

    // Check file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp', 'image/gif', 'image/bmp'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res
        .status(400)
        .json({ message: 'Only JPEG, PNG, WebP, GIF, and BMP images are allowed.' });
    }

    // Allow multiple orders - removed duplicate order restriction
    // Users can place multiple orders even for the same UID

    // Optional: Verify UID and IGN match with Free Fire API (skip on API failure)
    const axios = require('axios');
    try {
      const pythonApiResponse = await axios.get(
        'https://freefire-api-six.vercel.app/get_player_personal_show',
        {
          params: { server: 'ind', uid: userFreeFireUid },
          timeout: 5000, // Reduced timeout
        }
      );

      const apiIgn = pythonApiResponse.data?.basicinfo?.nickname;
      if (apiIgn) {
        // Only check if we got a valid response from API
        // Check if IGN matches (case-insensitive, trim whitespace)
        const normalizedApiIgn = apiIgn.toLowerCase().trim();
        const normalizedUserIgn = userFreeFireIgn.toLowerCase().trim();

        if (normalizedApiIgn !== normalizedUserIgn) {
          logger.warn(`IGN mismatch for UID ${userFreeFireUid}: provided "${userFreeFireIgn}", API returned "${apiIgn}"`);
          return res.status(400).json({
            message: 'The provided IGN does not match the official Free Fire records for this UID. Please verify your In-Game Name.'
          });
        }
      } else {
        logger.warn(`API returned no IGN for UID ${userFreeFireUid}, skipping verification`);
      }
    } catch (apiError) {
      // Log the error but don't fail the order - API might be temporarily down
      logger.warn(`UID verification API failed for ${userFreeFireUid}: ${apiError.message} - proceeding without verification`);
    }

    // Optimize the uploaded image (optional)
    let screenshotUrl;
    try {
      screenshotUrl = await imageOptimizer.optimizeScreenshot(req.file.filename);
    } catch (error) {
      logger.warn(`Image optimization failed for ${req.file.filename}, using original: ${error.message}`);
      screenshotUrl = `uploads/${req.file.filename}`;
    }

    // Ensure the URL starts with / for proper routing
    if (!screenshotUrl.startsWith('/')) {
      screenshotUrl = '/' + screenshotUrl;
    }

    const order = await Order.create({
      userId: req.user.id,
      productName,
      amount,
      userFreeFireUid,
      userFreeFireIgn,
      transactionId: transactionId || 'N/A',
      screenshotUrl,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
    });

    logger.info(
      `Order created: ${order._id} by user ${req.user.id} for ${productName}`
    );

    // Send order confirmation notification
    try {
      const user = await User.findById(req.user.id);
      if (user && user.email) {
        await notificationService.sendOrderConfirmation(user, order);
      }
    } catch (error) {
      logger.warn('Failed to send order confirmation notification:', error);
    }

    res.status(201).json({
      message: 'Order placed successfully! It will be reviewed by an admin.',
      orderId: order._id,
    });
  } catch (error) {
    logger.error('Error creating order:', error);
    res.status(500).json({ message: 'Server error while placing order.' });
  }
};
