const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Otp = require('../models/Otp');
const { ApiError, asyncHandler } = require('../middleware/errorMiddleware');
const { sendOtpEmail } = require('../utils/sendEmail');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required');
  }

  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>]).{9,}$/;
  if (!passwordRegex.test(password)) {
    throw new ApiError(
      400,
      'Password must be more than 8 characters and contain at least one lowercase letter, one uppercase letter, and one special character.'
    );
  }
  // Admin signup is allowed for the hackathon demo, but can be restricted via invite system in production.

  const existing = await User.findOne({ email });
  if (existing && existing.isVerified) throw new ApiError(409, 'Email already registered');

  // Delete unverified duplicate
  if (existing && !existing.isVerified) await User.deleteOne({ email });

  const user = await User.create({
    name,
    email,
    password,
    role: role || 'customer',
    isVerified: false,
  });

  await Otp.deleteMany({ email, purpose: 'signup' });
  const otp = generateOtp();
  await Otp.create({ email, otp, purpose: 'signup' });
  await sendOtpEmail(email, otp, 'signup');

  res.status(201).json({ 
    success: true, 
    message: 'Registration successful. Please verify your email with the OTP sent.', 
    email,
    isOtpRequired: true 
  });
});

// POST /api/auth/verify-otp
const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp, purpose } = req.body;
  if (!email || !otp || !purpose) throw new ApiError(400, 'Email, OTP, and purpose are required');

  const otpRecord = await Otp.findOne({ email, purpose });
  if (!otpRecord) throw new ApiError(400, 'OTP not found or already used');
  if (new Date() > otpRecord.expiresAt) {
    await Otp.deleteOne({ _id: otpRecord._id });
    throw new ApiError(400, 'OTP has expired. Please request a new one.');
  }
  if (otpRecord.otp !== otp) throw new ApiError(400, 'Invalid OTP');

  await Otp.deleteOne({ _id: otpRecord._id });

  if (purpose === 'signup') {
    const user = await User.findOneAndUpdate({ email }, { isVerified: true }, { new: true });
    if (!user) throw new ApiError(404, 'User not found');
    const token = generateToken(user._id);
    return res.json({
      success: true,
      message: 'Account verified successfully!',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePhoto: user.profilePhoto,
      },
    });
  }

  res.json({ success: true, message: 'OTP verified. You can now reset your password.', email });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Email and password are required');

  const user = await User.findOne({ email }).select('+password');
  if (!user) throw new ApiError(401, 'Invalid Email or Password');
  if (!user.isVerified) throw new ApiError(401, 'Please verify your email first');
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated. Contact admin.');

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new ApiError(401, 'Invalid Email or Password');

  const token = generateToken(user._id);
  res.json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profilePhoto: user.profilePhoto,
    },
  });
});

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw new ApiError(400, 'Email is required');

  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, 'No account found with this email');

  await Otp.deleteMany({ email, purpose: 'forgot-password' });
  const otp = generateOtp();
  await Otp.create({ email, otp, purpose: 'forgot-password' });
  await sendOtpEmail(email, otp, 'forgot-password');

  res.json({ success: true, message: 'OTP sent to your email for password reset' });
});

// POST /api/auth/reset-password
const resetPassword = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new ApiError(400, 'Email and password are required');
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[!@#$%^&*(),.?":{}|<>]).{9,}$/;
  if (!passwordRegex.test(password)) {
    throw new ApiError(
      400,
      'Password must be more than 8 characters and contain at least one lowercase letter, one uppercase letter, and one special character.'
    );
  }

  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, 'User not found');

  user.password = password;
  await user.save();

  res.json({ success: true, message: 'Password reset successfully. Please login.' });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json({ success: true, user });
});

// POST /api/auth/resend-otp
const resendOtp = asyncHandler(async (req, res) => {
  const { email, purpose } = req.body;
  if (!email || !purpose) throw new ApiError(400, 'Email and purpose are required');

  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, 'User not found');

  // Verify the user actually needs an OTP
  if (purpose === 'signup' && user.isVerified) throw new ApiError(400, 'User is already verified');

  await Otp.deleteMany({ email, purpose });
  const otp = generateOtp();
  await Otp.create({ email, otp, purpose });
  await sendOtpEmail(email, otp, purpose);

  res.json({ success: true, message: 'A new OTP has been sent to your email.' });
});

module.exports = { register, verifyOtp, login, forgotPassword, resetPassword, resendOtp, getMe };
