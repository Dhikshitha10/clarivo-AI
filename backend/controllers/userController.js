import fs from 'fs';
import path from 'path';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }

  if (req.body.fullName !== undefined) {
    const trimmedName = String(req.body.fullName).trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      throw new ApiError(400, 'Full name must be between 2 and 80 characters.');
    }
    user.fullName = trimmedName;
  }

  if (req.file) {
    // Delete previous local profile image if one existed
    if (user.profileImage && user.profileImage.startsWith('/uploads/profiles/')) {
      const oldPath = path.resolve(user.profileImage.replace(/^\//, ''));
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }
    user.profileImage = `/uploads/profiles/${req.file.filename}`;
  }

  // Never allow updating role or email via this endpoint
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: {
      user,
    },
  });
});
