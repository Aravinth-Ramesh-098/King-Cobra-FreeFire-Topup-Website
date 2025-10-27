const logger = require('../utils/logger');

// Mock notification service - replace with actual email/SMS service
class NotificationService {
  async sendEmail(to, subject, html) {
    try {
      // TODO: Integrate with actual email service (SendGrid, AWS SES, etc.)
      logger.info(`Email sent to ${to}: ${subject}`);
      console.log(`📧 Email to ${to}: ${subject}\n${html}`);
      return true;
    } catch (error) {
      logger.error('Email sending failed:', error);
      return false;
    }
  }

  async sendSMS(to, message) {
    try {
      // TODO: Integrate with actual SMS service (Twilio, AWS SNS, etc.)
      logger.info(`SMS sent to ${to}: ${message}`);
      console.log(`📱 SMS to ${to}: ${message}`);
      return true;
    } catch (error) {
      logger.error('SMS sending failed:', error);
      return false;
    }
  }

  async sendOrderConfirmation(user, order) {
    const subject = `Order Confirmation - ${order.productName}`;
    const html = `
      <h2>Order Confirmed!</h2>
      <p>Dear ${user.name},</p>
      <p>Your order has been successfully placed:</p>
      <ul>
        <li><strong>Product:</strong> ${order.productName}</li>
        <li><strong>Amount:</strong> ₹${order.amount}</li>
        <li><strong>FF UID:</strong> ${order.userFreeFireUid}</li>
        <li><strong>Order ID:</strong> ${order._id}</li>
        <li><strong>Status:</strong> ${order.status}</li>
      </ul>
      <p>We will process your order shortly. You will receive another notification when your order is completed.</p>
      <p>Thank you for choosing King Cobra!</p>
    `;

    await this.sendEmail(user.email, subject, html);
    await this.sendSMS(user.phone, `Your order for ${order.productName} has been confirmed. Order ID: ${order._id}`);
  }

  async sendOrderStatusUpdate(user, order) {
    const subject = `Order Status Update - ${order.productName}`;
    const html = `
      <h2>Order Status Updated</h2>
      <p>Dear ${user.name},</p>
      <p>Your order status has been updated:</p>
      <ul>
        <li><strong>Product:</strong> ${order.productName}</li>
        <li><strong>Order ID:</strong> ${order._id}</li>
        <li><strong>New Status:</strong> ${order.status}</li>
      </ul>
      ${order.status === 'Approved' ? '<p>🎉 Your diamonds have been successfully added to your Free Fire account!</p>' : ''}
      ${order.status === 'Rejected' ? '<p>Please contact our support team for assistance.</p>' : ''}
      <p>Thank you for your patience!</p>
    `;

    await this.sendEmail(user.email, subject, html);
    await this.sendSMS(user.phone, `Order ${order._id} status: ${order.status}`);
  }

  async sendWelcomeMessage(user) {
    const subject = 'Welcome to King Cobra!';
    const html = `
      <h2>Welcome to King Cobra!</h2>
      <p>Dear ${user.name},</p>
      <p>Thank you for registering with King Cobra FreeFire Topup!</p>
      <p>You can now place orders for Free Fire diamonds securely and instantly.</p>
      <ul>
        <li>Secure payment processing</li>
        <li>Instant delivery</li>
        <li>24/7 customer support</li>
      </ul>
      <p>Happy gaming! 🐍</p>
    `;

    await this.sendEmail(user.email, subject, html);
    await this.sendSMS(user.phone, `Welcome to King Cobra! Start topping up your Free Fire diamonds today!`);
  }
}

const notificationService = new NotificationService();

module.exports = notificationService;