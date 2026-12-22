import fs from 'fs';
import path from 'path';
import multer from 'multer';
import ApiError from '../utils/ApiError.js';

const uploadDir = path.resolve('uploads/profiles');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ['.png', '.jpg', '.jpeg', '.webp'].includes(ext)
      ? ext
      : '.png';
    cb(null, `user-${req.user?._id || 'anon'}-${Date.now()}${safeExt}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowedMimes = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowedMimes.includes(file.mimetype)) {
    return cb(
      new ApiError(400, 'Only PNG, JPEG, and WEBP profile images are allowed.')
    );
  }
  return cb(null, true);
};

export const uploadProfileImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 },
});
