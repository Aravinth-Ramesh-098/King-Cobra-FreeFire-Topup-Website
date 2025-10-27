const User = require('../models/userModel');
const logger = require('../utils/logger');

// Get user profile
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-loginAttempts -lockUntil');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        profilePicture: user.profilePicture,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },
    });
  } catch (error) {
    logger.error('Error fetching profile:', error);
    res.status(500).json({ message: 'Server error fetching profile.' });
  }
};

// Update user profile
exports.updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    const userId = req.user.id;

    const updateData = {};
    if (name) updateData.name = name.trim();
    if (email !== undefined) updateData.email = email ? email.trim().toLowerCase() : null;

    const user = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-loginAttempts -lockUntil');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    logger.info(`Profile updated for user: ${userId}`);
    res.json({
      message: 'Profile updated successfully.',
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        profilePicture: user.profilePicture,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin,
      },
    });
  } catch (error) {
    logger.error('Error updating profile:', error);

    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Validation error.',
        details: Object.values(error.errors).map(err => err.message),
      });
    }

    res.status(500).json({ message: 'Server error updating profile.' });
  }
};

// Change password (for future use if needed)
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // This would be implemented if password authentication is added
    // For now, since we use OTP, this is not applicable

    res.status(501).json({ message: 'Password change not implemented for OTP authentication.' });
  } catch (error) {
    logger.error('Error changing password:', error);
    res.status(500).json({ message: 'Server error changing password.' });
  }
};