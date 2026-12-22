import fs from 'fs';
import mongoose from 'mongoose';
import Evidence, { EVIDENCE_CATEGORIES } from '../models/Evidence.js';
import VerificationResult from '../models/VerificationResult.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  computeFileSha256,
  verifyEvidenceById,
} from '../services/verificationService.js';
import { recalculateTrustScore } from '../services/trustScoreService.js';

const cleanupFiles = (files = []) => {
  for (const file of files) {
    if (file?.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
};

export const uploadEvidence = asyncHandler(async (req, res) => {
  const uploadedFiles = req.files || [];

  if (uploadedFiles.length === 0) {
    throw new ApiError(400, 'Please attach at least one PDF, PNG, or JPEG file.');
  }

  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  const category = String(req.body.category || '').trim();

  if (title.length < 3 || title.length > 140) {
    cleanupFiles(uploadedFiles);
    throw new ApiError(
      400,
      'Evidence title must be between 3 and 140 characters.'
    );
  }

  if (!EVIDENCE_CATEGORIES.includes(category)) {
    cleanupFiles(uploadedFiles);
    throw new ApiError(400, 'Please select a valid evidence category.');
  }

  const preparedFiles = uploadedFiles.map((file) => ({
    storagePath: file.path,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    sha256Hash: computeFileSha256(file.path),
  }));

  const primaryHash = preparedFiles[0].sha256Hash;

  const existingDuplicate = await Evidence.findOne({
    'files.sha256Hash': { $in: preparedFiles.map((f) => f.sha256Hash) },
  }).select('_id title');

  const evidence = await Evidence.create({
    userId: req.user._id,
    title,
    description,
    category,
    files: preparedFiles,
    primaryHash,
    status: 'Processing',
    isDuplicate: Boolean(existingDuplicate),
    duplicateOf: existingDuplicate?._id || null,
  });

  await recalculateTrustScore(
    req.user._id,
    existingDuplicate
      ? `Uploaded duplicate evidence "${title}"`
      : `Uploaded evidence "${title}"`
  );

  res.status(201).json({
    success: true,
    message: existingDuplicate
      ? 'Evidence uploaded. Note: an identical file hash was found in prior records.'
      : 'Evidence uploaded securely and queued for verification.',
    data: {
      evidence,
      duplicateDetected: Boolean(existingDuplicate),
    },
  });
});

export const listEvidence = asyncHandler(async (req, res) => {
  const filter = { userId: req.user._id };

  if (req.query.category && EVIDENCE_CATEGORIES.includes(req.query.category)) {
    filter.category = req.query.category;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.search) {
    const q = String(req.query.search).trim();
    filter.$or = [
      { title: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
    ];
  }
  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) {
      filter.createdAt.$gte = new Date(req.query.startDate);
    }
    if (req.query.endDate) {
      const end = new Date(req.query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Evidence.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('verificationResultId'),
    Evidence.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      evidence: items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

export const getEvidenceById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid evidence ID.');
  }

  const evidence = await Evidence.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).populate('verificationResultId');

  if (!evidence) {
    throw new ApiError(404, 'Evidence record not found.');
  }

  res.status(200).json({
    success: true,
    data: {
      evidence,
    },
  });
});

export const deleteEvidence = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid evidence ID.');
  }

  const evidence = await Evidence.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).select('+files.storagePath');

  if (!evidence) {
    throw new ApiError(404, 'Evidence record not found.');
  }

  for (const file of evidence.files) {
    if (file.storagePath && fs.existsSync(file.storagePath)) {
      try {
        fs.unlinkSync(file.storagePath);
      } catch {
        // Ignore filesystem unlink errors
      }
    }
  }

  await VerificationResult.deleteOne({
    evidenceId: evidence._id,
    userId: req.user._id,
  });
  await Evidence.deleteOne({ _id: evidence._id, userId: req.user._id });

  await recalculateTrustScore(
    req.user._id,
    `Deleted evidence "${evidence.title}"`
  );

  res.status(200).json({
    success: true,
    message: 'Evidence record and associated files deleted.',
  });
});

export const verifyEvidence = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid evidence ID.');
  }

  const outcome = await verifyEvidenceById(req.params.id, req.user._id);
  if (!outcome) {
    throw new ApiError(404, 'Evidence record not found.');
  }

  res.status(200).json({
    success: true,
    message: `Verification completed with status: ${outcome.result.status}.`,
    data: {
      evidence: outcome.evidence,
      result: outcome.result,
    },
  });
});

export const getEvidenceResult = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid evidence ID.');
  }

  const evidence = await Evidence.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!evidence) {
    throw new ApiError(404, 'Evidence record not found.');
  }

  const result = await VerificationResult.findOne({
    evidenceId: evidence._id,
    userId: req.user._id,
  });

  if (!result) {
    throw new ApiError(
      404,
      'Verification result not found. Run verification first.'
    );
  }

  res.status(200).json({
    success: true,
    data: {
      evidence,
      result,
    },
  });
});

export const streamEvidenceFile = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid evidence ID.');
  }

  const fileIndex = Number(req.params.fileIndex);
  if (!Number.isInteger(fileIndex) || fileIndex < 0) {
    throw new ApiError(400, 'Invalid file index.');
  }

  const evidence = await Evidence.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).select('+files.storagePath');

  if (!evidence || !evidence.files[fileIndex]) {
    throw new ApiError(404, 'Evidence file not found.');
  }

  const file = evidence.files[fileIndex];
  if (!fs.existsSync(file.storagePath)) {
    throw new ApiError(404, 'Stored file is no longer available on disk.');
  }

  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${encodeURIComponent(file.originalName)}"`
  );
  res.sendFile(file.storagePath);
});
