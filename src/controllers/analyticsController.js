const Order = require('../models/orderModel');
const User = require('../models/userModel');
const cache = require('../utils/cache');
const logger = require('../utils/logger');

// Enhanced analytics with more detailed metrics
exports.getAdvancedAnalytics = async (req, res) => {
  try {
    const { timeframe = 'month', startDate, endDate } = req.query;
    const cacheKey = `advanced_analytics:${timeframe}:${startDate || 'none'}:${endDate || 'none'}`;

    // Try to get from cache first
    const cachedData = await cache.get(cacheKey);
    if (cachedData) {
      logger.info(`Advanced analytics served from cache for timeframe: ${timeframe}`);
      return res.json(cachedData);
    }

    // Calculate date range
    let dateFilter = {};
    if (startDate && endDate) {
      dateFilter = {
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        },
      };
    } else {
      let start = new Date();
      if (timeframe === 'week') start.setDate(start.getDate() - 7);
      else if (timeframe === 'month') start.setMonth(start.getMonth() - 1);
      else if (timeframe === 'quarter') start.setMonth(start.getMonth() - 3);
      else if (timeframe === 'year') start.setFullYear(start.getFullYear() - 1);
      else if (timeframe === 'all') start = new Date(0);
      else start.setHours(0, 0, 0, 0); // Today

      dateFilter = { createdAt: { $gte: start } };
    }

    // Comprehensive analytics data
    const [
      revenueMetrics,
      orderMetrics,
      userMetrics,
      productMetrics,
      geographicMetrics,
      timeSeriesData,
      performanceMetrics,
    ] = await Promise.all([
      // Revenue metrics
      Order.aggregate([
        { $match: { ...dateFilter, status: 'Approved' } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: '$amount' },
            averageOrderValue: { $avg: '$amount' },
            minOrderValue: { $min: '$amount' },
            maxOrderValue: { $max: '$amount' },
            orderCount: { $sum: 1 },
          },
        },
      ]),

      // Order metrics by status
      Order.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
            averageAmount: { $avg: '$amount' },
          },
        },
      ]),

      // User metrics
      User.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: null,
            totalUsers: { $sum: 1 },
            activeUsers: {
              $sum: {
                $cond: [
                  { $gte: ['$lastLogin', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),

      // Product performance
      Order.aggregate([
        { $match: { ...dateFilter, status: 'Approved' } },
        {
          $group: {
            _id: '$productName',
            unitsSold: { $sum: 1 },
            revenue: { $sum: '$amount' },
            averagePrice: { $avg: '$amount' },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 10 },
      ]),

      // Geographic distribution (by IP patterns - simplified)
      Order.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: { $substr: ['$ipAddress', 0, 8] }, // First 8 chars of IP
            orderCount: { $sum: 1 },
            revenue: { $sum: '$amount' },
          },
        },
        { $sort: { orderCount: -1 } },
        { $limit: 10 },
      ]),

      // Time series data (daily)
      Order.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: {
              date: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              status: '$status',
            },
            count: { $sum: 1 },
            revenue: { $sum: '$amount' },
          },
        },
        {
          $group: {
            _id: '$_id.date',
            ordersByStatus: {
              $push: {
                status: '$_id.status',
                count: '$count',
                revenue: '$revenue',
              },
            },
            totalOrders: { $sum: '$count' },
            totalRevenue: { $sum: '$revenue' },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Performance metrics
      Order.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d %H:00', date: '$createdAt' },
            },
            orderCount: { $sum: 1 },
            processingTime: {
              $avg: {
                $cond: [
                  { $ne: ['$updatedAt', null] },
                  {
                    $divide: [
                      { $subtract: ['$updatedAt', '$createdAt'] },
                      1000 * 60, // Convert to minutes
                    ],
                  },
                  0,
                ],
              },
            },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: 24 }, // Last 24 hours
      ]),
    ]);

    // Process and format the data
    const analytics = {
      timeframe,
      dateRange: { startDate, endDate },
      summary: {
        totalRevenue: revenueMetrics[0]?.totalRevenue || 0,
        totalOrders: orderMetrics.reduce((sum, item) => sum + item.count, 0),
        totalUsers: userMetrics[0]?.totalUsers || 0,
        activeUsers: userMetrics[0]?.activeUsers || 0,
        averageOrderValue: revenueMetrics[0]?.averageOrderValue || 0,
        conversionRate: userMetrics[0]?.totalUsers
          ? ((orderMetrics.reduce((sum, item) => sum + item.count, 0) / userMetrics[0].totalUsers) * 100).toFixed(2)
          : 0,
      },
      orderStatusBreakdown: orderMetrics.reduce((acc, item) => {
        acc[item._id.toLowerCase()] = {
          count: item.count,
          revenue: item.totalAmount,
          averageValue: item.averageAmount,
        };
        return acc;
      }, {}),
      topProducts: productMetrics,
      geographicDistribution: geographicMetrics,
      timeSeries: timeSeriesData,
      performance: {
        hourlyOrderDistribution: performanceMetrics,
        averageProcessingTime: performanceMetrics.reduce((sum, item) => sum + (item.processingTime || 0), 0) / performanceMetrics.length,
      },
      generatedAt: new Date(),
    };

    // Cache the results for 15 minutes
    await cache.set(cacheKey, analytics, 900);

    logger.info(`Advanced analytics calculated for timeframe: ${timeframe}`);
    res.json(analytics);
  } catch (error) {
    logger.error('Advanced analytics error:', error);
    res.status(500).json({ message: 'Server error fetching advanced analytics.' });
  }
};

// Real-time dashboard metrics
exports.getRealtimeMetrics = async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thisMonth = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      todayStats,
      weekStats,
      monthStats,
      pendingOrders,
      onlineUsers,
    ] = await Promise.all([
      // Today's stats
      Order.aggregate([
        { $match: { createdAt: { $gte: today } } },
        {
          $group: {
            _id: null,
            orders: { $sum: 1 },
            revenue: { $sum: '$amount' },
            approved: {
              $sum: { $cond: [{ $eq: ['$status', 'Approved'] }, 1, 0] },
            },
          },
        },
      ]),

      // This week's stats
      Order.aggregate([
        { $match: { createdAt: { $gte: thisWeek } } },
        {
          $group: {
            _id: null,
            orders: { $sum: 1 },
            revenue: { $sum: '$amount' },
          },
        },
      ]),

      // This month's stats
      Order.aggregate([
        { $match: { createdAt: { $gte: thisMonth } } },
        {
          $group: {
            _id: null,
            orders: { $sum: 1 },
            revenue: { $sum: '$amount' },
          },
        },
      ]),

      // Pending orders count
      Order.countDocuments({ status: 'Pending' }),

      // Online users (simplified - would need actual session tracking)
      Promise.resolve(global.socketManager ? global.socketManager.getOnlineUsersCount() : 0),
    ]);

    const metrics = {
      today: {
        orders: todayStats[0]?.orders || 0,
        revenue: todayStats[0]?.revenue || 0,
        approved: todayStats[0]?.approved || 0,
      },
      week: {
        orders: weekStats[0]?.orders || 0,
        revenue: weekStats[0]?.revenue || 0,
      },
      month: {
        orders: monthStats[0]?.orders || 0,
        revenue: monthStats[0]?.revenue || 0,
      },
      pendingOrders,
      onlineUsers,
      timestamp: now,
    };

    res.json(metrics);
  } catch (error) {
    logger.error('Realtime metrics error:', error);
    res.status(500).json({ message: 'Server error fetching realtime metrics.' });
  }
};