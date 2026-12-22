import mongoose from 'mongoose';

export const TRUST_LEVELS = [
  'Insufficient Evidence',
  'Very Low',
  'Low',
  'Moderate',
  'High',
  'Very High',
];

const trustScoreSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    hasSufficientEvidence: {
      type: Boolean,
      default: false,
    },
    trustLevel: {
      type: String,
      enum: TRUST_LEVELS,
      default: 'Insufficient Evidence',
    },
    evidenceCount: { type: Number, default: 0 },
    uniqueEvidenceCount: { type: Number, default: 0 },
    verifiedCount: { type: Number, default: 0 },
    suspiciousCount: { type: Number, default: 0 },
    inconclusiveCount: { type: Number, default: 0 },
    pendingCount: { type: Number, default: 0 },
    failedCount: { type: Number, default: 0 },
    duplicateCount: { type: Number, default: 0 },
    breakdown: {
      type: [
        {
          label: String,
          impact: String,
          detail: String,
        },
      ],
      default: [],
    },
    explanation: {
      type: String,
      default:
        'Submit and verify at least one unique evidence item to compute a meaningful trust score.',
    },
    lastCalculatedAt: {
      type: Date,
      default: Date.now,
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

const TrustScore = mongoose.model('TrustScore', trustScoreSchema);

export default TrustScore;
