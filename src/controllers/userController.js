const User = require('../models/userModel');
const Order = require('../models/orderModel');
const axios = require('axios');
const logger = require('../utils/logger');

exports.getDashboardData = async (req, res) => {
  try {
    const [user, orders] = await Promise.all([
      User.findById(req.user.id).select('name phone email profilePicture'),
      Order.find({ userId: req.user.id }).sort({ createdAt: -1 }),
    ]);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.status(200).json({
      name: user.name,
      phone: user.phone,
      email: user.email,
      profilePicture: user.profilePicture,
      orders,
    });
  } catch (error) {
    logger.error('Error fetching dashboard data:', error);
    res.status(500).json({ message: 'Server error fetching dashboard data.' });
  }
};

exports.verifyFreeFireUID = async (req, res) => {
  const { userFreeFireUid } = req.body;

  if (!userFreeFireUid) {
    return res.status(400).json({ message: 'UID is required.' });
  }

  try {
    logger.info(`Verifying Free Fire UID: ${userFreeFireUid} for user ${req.user.id}`);

    const pythonApiResponse = await axios.get(
      'https://freefire-api-six.vercel.app/get_player_personal_show',
      {
        params: {
          server: 'ind',
          uid: userFreeFireUid,
        },
        timeout: 10000, // 10 second timeout
      }
    );

    // UPDATED: The correct path to the nickname is inside the 'basicinfo' object
    const ign = pythonApiResponse.data?.basicinfo?.nickname;

    if (!ign) {
      logger.warn(`Player nickname not found in API response for UID: ${userFreeFireUid}`);
      return res
        .status(404)
        .json({ message: 'Player nickname not found in API response.' });
    }

    logger.info(`Successfully verified UID ${userFreeFireUid} with IGN: ${ign}`);
    res.status(200).json({ ign: ign });
  } catch (error) {
    if (error.response && error.response.status === 404) {
      logger.warn(`Player not found for UID: ${userFreeFireUid}`);
      return res.status(404).json({ message: 'Player not found.' });
    }

    if (error.code === 'ECONNABORTED') {
      logger.error('Timeout calling Free Fire API for UID:', userFreeFireUid);
      return res
        .status(504)
        .json({ message: 'Request timeout. Please try again.' });
    }

    logger.error('Error calling Free Fire API:', error.message);
    res
      .status(500)
      .json({ message: 'Error verifying UID. Please try again later.' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    const userId = req.user.id;

    const updateData = {};
    if (name) updateData.name = name.trim();
    if (email) updateData.email = email.trim();

    const user = await User.findByIdAndUpdate(userId, updateData, {
      new: true,
      runValidators: true,
    }).select('name phone email profilePicture');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    logger.info(`Profile updated for user: ${userId}`);
    res.status(200).json({
      message: 'Profile updated successfully.',
      user: {
        name: user.name,
        phone: user.phone,
        email: user.email,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    logger.error('Error updating profile:', error);
    res.status(500).json({ message: 'Server error updating profile.' });
  }
};
