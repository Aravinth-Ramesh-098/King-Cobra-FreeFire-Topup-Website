const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const logger = require('./logger');

class SocketManager {
  constructor(server) {
    this.io = new Server(server, {
      cors: {
        origin: process.env.CLIENT_URL || "http://localhost:3000",
        methods: ["GET", "POST"],
        credentials: true
      }
    });

    this.userSockets = new Map(); // userId -> socket.id
    this.socketUsers = new Map(); // socket.id -> userId

    this.setupMiddleware();
    this.setupEventHandlers();
  }

  setupMiddleware() {
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token;
        if (!token) {
          return next(new Error('Authentication token required'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        socket.userId = decoded.user.id;
        socket.isAdmin = decoded.user.isAdmin || false;

        next();
      } catch (error) {
        logger.error('Socket authentication error:', error);
        next(new Error('Authentication failed'));
      }
    });
  }

  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      const userId = socket.userId;
      const isAdmin = socket.isAdmin;

      // Store socket mappings
      this.userSockets.set(userId, socket.id);
      this.socketUsers.set(socket.id, userId);

      logger.info(`User connected: ${userId}, Socket: ${socket.id}, Admin: ${isAdmin}`);

      // Join user-specific room
      socket.join(`user_${userId}`);

      // Join admin room if admin
      if (isAdmin) {
        socket.join('admin');
      }

      // Handle order status updates (for real-time tracking)
      socket.on('track_order', (orderId) => {
        socket.join(`order_${orderId}`);
        logger.info(`User ${userId} tracking order ${orderId}`);
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        this.userSockets.delete(userId);
        this.socketUsers.delete(socket.id);
        logger.info(`User disconnected: ${userId}`);
      });

      // Send welcome message
      socket.emit('connected', {
        message: 'Connected to real-time server',
        userId,
        isAdmin
      });
    });
  }

  // Send notification to specific user
  notifyUser(userId, event, data) {
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      this.io.to(socketId).emit(event, data);
      return true;
    }
    return false;
  }

  // Send notification to all admins
  notifyAdmins(event, data) {
    this.io.to('admin').emit(event, data);
  }

  // Send order status update
  notifyOrderUpdate(orderId, orderData) {
    this.io.to(`order_${orderId}`).emit('order_update', {
      orderId,
      ...orderData
    });
  }

  // Broadcast to all connected users
  broadcast(event, data) {
    this.io.emit(event, data);
  }

  // Get online users count
  getOnlineUsersCount() {
    return this.userSockets.size;
  }

  // Check if user is online
  isUserOnline(userId) {
    return this.userSockets.has(userId);
  }
}

module.exports = SocketManager;