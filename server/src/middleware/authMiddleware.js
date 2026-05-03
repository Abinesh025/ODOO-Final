const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { ApiError, asyncHandler } = require('./errorMiddleware');

const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new ApiError(401, 'Not authorized. No token provided.');
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id).select('-password');

  if (!user) throw new ApiError(401, 'User not found.');
  if (!user.isActive) throw new ApiError(403, 'Account is deactivated. Contact admin.');
  // if (!user.isVerified) throw new ApiError(403, 'Please verify your email first.');

  req.user = user;
  next();
});

module.exports = { protect };
