import mongoose from 'mongoose';
import { TRUST_LEVELS } from './TrustScore.js';

const trustReportSchema = new mongoose.Schema(
  {
    reportId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    verificationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userDisplayName: {
      type: String,
      required: true,
      trim: true,
    },
    trustScoreAtGeneration: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    trustLevelAtGeneration: {
      type: String,
      enum: TRUST_LEVELS,
      required: true,
    },
    hasSufficientEvidence: {
      type: Boolean,
      default: false,
    },
    evidenceSummary: {
      totalCount: { type: Number, default: 0 },
      verifiedCount: { type: Number, default: 0 },
      suspiciousCount: { type: Number, default: 0 },
      inconclusiveCount: { type: Number, default: 0 },
      pendingCount: { type: Number, default: 0 },
      failedCount: { type: Number, default: 0 },
      duplicateCount: { type: Number, default: 0 },
    },
    explanation: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['Valid', 'Revoked', 'Expired'],
      default: 'Valid',
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    revokedReason: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

trustReportSchema.index({ userId: 1, createdAt: -1 });

const TrustReport = mongoose.model('TrustReport', trustReportSchema);

export default TrustReport;
