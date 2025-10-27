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
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res
        .status(400)
        .json({ message: 'Only JPEG and PNG images are allowed.' });
    }

    // Fraud detection: Check for duplicate orders from same user in last hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentOrders = await Order.countDocuments({
      userId: req.user.id,
      userFreeFireUid,
      createdAt: { $gte: oneHourAgo },
    });

    if (recentOrders > 0) {
      logger.warn(
        `Potential duplicate order attempt by user ${req.user.id} for UID ${userFreeFireUid}`
      );
      return res.status(400).json({
        message:
          'You have already placed an order for this UID recently. Please wait before placing another order.',
      });
    }

    // Business rule: Prevent orders with same UID and different IGN
    const existingOrder = await Order.findOne({
      userFreeFireUid,
      status: { $in: ['Pending', 'Approved'] },
    });

    if (existingOrder && existingOrder.userFreeFireIgn !== userFreeFireIgn) {
      logger.warn(
        `IGN mismatch for UID ${userFreeFireUid}: expected ${existingOrder.userFreeFireIgn}, got ${userFreeFireIgn}`
      );
      return res.status(400).json({
        message: 'The IGN does not match our records for this UID.',
      });
    }

    // Optimize the uploaded image (optional)
    let screenshotUrl;
    try {
      screenshotUrl = await imageOptimizer.optimizeScreenshot(req.file.filename);
    } catch (error) {
      logger.warn(`Image optimization failed for ${req.file.filename}, using original: ${error.message}`);
      screenshotUrl = `/uploads/${req.file.filename}`;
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
