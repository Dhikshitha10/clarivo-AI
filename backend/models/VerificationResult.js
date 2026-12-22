import mongoose from 'mongoose';
import { VERIFICATION_STATUSES } from './Evidence.js';

const checkItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    status: {
      type: String,
      enum: ['passed', 'warning', 'failed', 'skipped'],
      required: true,
    },
    detail: { type: String, required: true },
  },
  { _id: false }
);

const issueItemSchema = new mongoose.Schema(
  {
    severity: {
      type: String,
      enum: ['low', 'medium', 'high'],
      required: true,
    },
    message: { type: String, required: true },
  },
  { _id: false }
);

const verificationResultSchema = new mongoose.Schema(
  {
    evidenceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Evidence',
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
    status: {
      type: String,
      enum: VERIFICATION_STATUSES,
      required: true,
    },
    confidenceScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    confidenceNote: {
      type: String,
      default:
        'Technical integrity checks only. Confidence percentage is omitted when statistical/AI verification is not configured.',
    },
    checksPerformed: {
      type: [checkItemSchema],
      default: [],
    },
    issuesDetected: {
      type: [issueItemSchema],
      default: [],
    },
    explanation: {
      type: String,
      required: true,
    },
    recommendedAction: {
      type: String,
      required: true,
    },
    aiProviderUsed: {
      type: Boolean,
      default: false,
    },
    aiAnalysis: {
      status: {
        type: String,
        enum: ['completed', 'unavailable', 'failed'],
        default: 'unavailable',
      },
      provider: { type: String, default: '' },
      model: { type: String, default: '' },
      riskClassification: {
        type: String,
        enum: ['LOW RISK', 'NEEDS REVIEW', 'HIGH RISK', null],
        default: null,
      },
      confidenceScore: {
        type: Number,
        min: 0,
        max: 100,
        default: null,
      },
      documentType: { type: String, default: null },
      extractedInfo: {
        organizationName: { type: String, default: null },
        organization: { type: String, default: null },
        holderName: { type: String, default: null },
        documentTitle: { type: String, default: null },
        details: { type: String, default: null },
        duration: { type: String, default: null },
        issueDate: { type: String, default: null },
        expiryDate: { type: String, default: null },
        referenceNumber: { type: String, default: null },
        authorizedSignatory: { type: String, default: null },
      },
      authenticityIndicators: { type: [String], default: [] },
      positiveObservations: { type: [String], default: [] },
      missingInformation: { type: [String], default: [] },
      inconsistencies: { type: [String], default: [] },
      suspiciousIndicators: { type: [String], default: [] },
      unverifiedClaims: { type: [String], default: [] },
      externalChecksNotPerformed: { type: [String], default: [] },
      explanation: { type: String, default: '' },
      recommendations: { type: [String], default: [] },
      recommendedAction: { type: String, default: '' },
      errorMessage: { type: String, default: '' },
      analyzedAt: { type: Date, default: null },
    },
    individualScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    scoreBreakdown: {
      deterministicContribution: { type: Number, default: 0 },
      completenessContribution: { type: Number, default: 0 },
      aiContribution: { type: Number, default: 0 },
      positiveFindings: { type: [String], default: [] },
      negativeFindings: { type: [String], default: [] },
      missingFindings: { type: [String], default: [] },
      summary: { type: String, default: '' },
    },
    metadataSummary: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    extractedTextPreview: {
      type: String,
      default: '',
    },
    completedAt: {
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

const VerificationResult = mongoose.model(
  'VerificationResult',
  verificationResultSchema
);

export default VerificationResult;
