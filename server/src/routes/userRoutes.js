const express = require('express');
const router = express.Router();
const { uploadProfilePhoto, updateProfile, getProfile } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

router.get('/profile', protect, getProfile);
router.patch('/profile', protect, updateProfile);
router.patch('/profile-photo', protect, upload.single('profilePhoto'), uploadProfilePhoto);

module.exports = router;
