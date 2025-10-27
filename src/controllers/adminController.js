const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Order = require('../models/orderModel');
const User = require('../models/userModel');
const notificationService = require('./notificationController');
const logger = require('../utils/logger');
const cache = require('../utils/cache');

// --- Admin Login ---
exports.login = async (req, res) => {
  try {
    const { username, password } = req.body;
    const ADMIN_USER = process.env.ADMIN_USERNAME;
    const ADMIN_PASS_HASH = process.env.ADMIN_PASSWORD_HASH;

    if (!ADMIN_USER || !ADMIN_PASS_HASH) {
      logger.error('Admin credentials not configured');
      return res.status(500).json({ message: 'Server configuration error.' });
    }

    if (username !== ADMIN_USER) {
      logger.warn(`Failed admin login attempt for username: ${username}`);
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const isValidPassword = await bcrypt.compare(password, ADMIN_PASS_HASH);
    if (!isValidPassword) {
      logger.warn(`Failed admin login attempt for username: ${username}`);
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const payload = { user: { id: 'admin_user', isAdmin: true } };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '8h',
    });

    logger.info(`Admin login successful for: ${username}`);
    res.status(200).json({ message: 'Admin login successful!', token });
  } catch (error) {
    logger.error('Admin login error:', error);
    res.status(500).json({ message: 'Server error during admin login.' });
  }
};

// --- Order Management ---
exports.getPendingOrders = async (req, res) => {
  try {
    const orders = await Order.find({ status: 'Pending' })
      .populate('userId', 'name phone')
      .sort({ createdAt: -1 });
    res.status(200).json({ orders });
  } catch (error) {
    res.status(500).json({ message: 'Server error.' });
  }
};

const updateOrderStatus = async (req, res, newStatus) => {
  try {
    const order = await Order.findById(req.params.id).populate('userId');
    if (!order || order.status !== 'Pending') {
      return res
        .status(404)
        .json({ message: 'Order not found or already processed.' });
    }

    const oldStatus = order.status;
    order.status = newStatus;
    await order.save();

    // Send status update notification
    try {
      if (order.userId && order.userId.email) {
        await notificationService.sendOrderStatusUpdate(order.userId, order);
      }
    } catch (error) {
      logger.warn('Failed to send order status update notification:', error);
    }

    logger.info(`Order ${order._id} status changed from ${oldStatus} to ${newStatus}`);

    // Send real-time notification to user
    if (global.socketManager) {
      global.socketManager.notifyOrderUpdate(order._id, {
        status: newStatus,
        updatedAt: order.updatedAt,
      });
    }

    res
      .status(200)
      .json({ message: `Order has been ${newStatus.toLowerCase()}.` });
  } catch (error) {
    logger.error('Error updating order status:', error);
    res.status(500).json({ message: 'Server error while updating order.' });
  }
};

exports.approveOrder = (req, res) => updateOrderStatus(req, res, 'Approved');
exports.rejectOrder = (req, res) => updateOrderStatus(req, res, 'Rejected');

// --- NEW: User Hub ---
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching users.' });
  }
};

exports.getUserDetails = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    const orders = await Order.find({ userId: req.params.id }).sort({
      createdAt: -1,
    });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user, orders });
  } catch (error) {
    res.status(500).json({ message: 'Server error fetching user details.' });
  }
};

// --- Analytics with Caching ---
exports.getAnalytics = async (req, res) => {
  try {
    const { timeframe = 'month' } = req.query;
    const cacheKey = `analytics:${timeframe}`;

    // Try to get from cache first
    const cachedData = await cache.get(cacheKey);
    if (cachedData) {
      logger.info(`Analytics served from cache for timeframe: ${timeframe}`);
      return res.json(cachedData);
    }

    let startDate = new Date();
    if (timeframe === 'week') startDate.setDate(startDate.getDate() - 7);
    else if (timeframe === 'month')
      startDate.setMonth(startDate.getMonth() - 1);
    else if (timeframe === 'all') startDate = new Date(0);
    else startDate.setHours(0, 0, 0, 0); // Today

    const [totalRevenue, orderStats, newUsers, topProducts, salesOverTime] =
      await Promise.all([
        // Total Revenue from approved orders
        Order.aggregate([
          { $match: { status: 'Approved', createdAt: { $gte: startDate } } },
          { $group: { _id: null, total: { $sum: '$amount' } } },
        ]),
        // Order counts by status
        Order.aggregate([
          { $match: { createdAt: { $gte: startDate } } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        // New user signups
        User.countDocuments({ createdAt: { $gte: startDate } }),
        // Top selling products
        Order.aggregate([
          { $match: { status: 'Approved', createdAt: { $gte: startDate } } },
          { $group: { _id: '$productName', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 5 },
        ]),
        // Sales data for line chart (daily)
        Order.aggregate([
          { $match: { status: 'Approved', createdAt: { $gte: startDate } } },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              dailySales: { $sum: '$amount' },
            },
          },
          { $sort: { _id: 1 } },
        ]),
      ]);

    const stats = {
      totalRevenue: totalRevenue[0]?.total || 0,
      orderStats: orderStats.reduce(
        (acc, item) => ({
          ...acc,
          [item._id.toLowerCase()]: item.count,
        }),
        {}
      ),
      newUsers,
      topProducts,
      salesOverTime,
    };

    // Cache the results for 10 minutes
    await cache.set(cacheKey, stats, 600);

    logger.info(`Analytics calculated for timeframe: ${timeframe}`);
    res.json(stats);
  } catch (error) {
    logger.error('Analytics Error:', error);
    res.status(500).json({ message: 'Server error fetching analytics.' });
  }
};
