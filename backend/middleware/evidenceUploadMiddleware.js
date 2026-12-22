import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import ApiError from '../utils/ApiError.js';

export const MAX_EVIDENCE_FILE_SIZE = 10 * 1024 * 1024; // 10 MB per file
export const MAX_EVIDENCE_FILES = 5;

export const ALLOWED_EVIDENCE_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
];

const privateRoot = path.resolve('private_storage/evidence');
fs.mkdirSync(privateRoot, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const userDir = path.join(privateRoot, String(req.user._id));
    fs.mkdirSync(userDir, { recursive: true });
    cb(null, userDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ['.pdf', '.png', '.jpg', '.jpeg'].includes(ext)
      ? ext
      : '';
    const uniqueName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${safeExt}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (_req, file, cb) => {
  if (!ALLOWED_EVIDENCE_MIME_TYPES.includes(file.mimetype)) {
    return cb(
      new ApiError(
        400,
        `Unsupported file type (${file.originalname}). Allowed formats: PDF, PNG, JPG, JPEG.`
      )
    );
  }
  return cb(null, true);
};

export const uploadEvidenceFiles = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_EVIDENCE_FILE_SIZE,
    files: MAX_EVIDENCE_FILES,
  },
});
