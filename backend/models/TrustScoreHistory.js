import mongoose from 'mongoose';
import { TRUST_LEVELS } from './TrustScore.js';

const trustScoreHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    previousScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    trustLevel: {
      type: String,
      enum: TRUST_LEVELS,
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    evidenceCount: {
      type: Number,
      default: 0,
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

trustScoreHistorySchema.index({ userId: 1, createdAt: -1 });

const TrustScoreHistory = mongoose.model(
  'TrustScoreHistory',
  trustScoreHistorySchema
);

export default TrustScoreHistory;
