const User = require("../models/User");
const cloudinary = require("../config/cloudinary");
const { ApiError } = require("../middleware/errorMiddleware");
const { asyncHandler } = require("../middleware/errorMiddleware");

const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found');

  if (name) user.name = name;
  if (phone) user.phone = phone;

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      profilePhoto: user.profilePhoto,
    },
  });
});

const uploadProfilePhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image');
  }

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (user.profilePhotoPublicId) {
    try {
      await cloudinary.uploader.destroy(user.profilePhotoPublicId);
    } catch (err) {
      console.error('Failed to delete old image from Cloudinary:', err);
    }
  }

  user.profilePhoto = req.file.path;
  user.profilePhotoPublicId = req.file.filename;

  await user.save();

  res.json({
    success: true,
    message: 'Profile photo updated successfully',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      profilePhoto: user.profilePhoto,
    },
  });
});

module.exports = {
  getProfile,
  updateProfile,
  uploadProfilePhoto,
};
