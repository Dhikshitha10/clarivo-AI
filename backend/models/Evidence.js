import mongoose from 'mongoose';

export const EVIDENCE_CATEGORIES = [
  'News and Information',
  'Internship Certificates',
  'Payment Proofs',
  'Educational Certificates',
  'Identity and Professional Documents',
  'Other Supporting Evidence',
];

export const VERIFICATION_STATUSES = [
  'AI Analysis Completed',
  'Verified',
  'Suspicious',
  'Inconclusive',
  'AI Analysis Unavailable',
  'Processing',
  'Failed',
  // Retained solely for backward compatibility with historical DB records
  'Pending Manual Review',
];

const evidenceFileSchema = new mongoose.Schema(
  {
    storagePath: {
      type: String,
      required: true,
      select: false, // Never expose server filesystem paths in API responses
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    sha256Hash: {
      type: String,
      required: true,
      index: true,
    },
  },
  { _id: false }
);

const evidenceSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Evidence title is required'],
      trim: true,
      minlength: [3, 'Evidence title must be at least 3 characters'],
      maxlength: [140, 'Evidence title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
      default: '',
    },
    category: {
      type: String,
      required: [true, 'Evidence category is required'],
      enum: {
        values: EVIDENCE_CATEGORIES,
        message: 'Invalid evidence category',
      },
    },
    files: {
      type: [evidenceFileSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one evidence file is required',
      },
    },
    primaryHash: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: 'Processing',
      index: true,
    },
    isDuplicate: {
      type: Boolean,
      default: false,
    },
    duplicateOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Evidence',
      default: null,
    },
    verificationResultId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VerificationResult',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        if (Array.isArray(ret.files)) {
          ret.files = ret.files.map((f) => {
            const { storagePath, ...safeFile } = f;
            return safeFile;
          });
        }
        delete ret.__v;
        return ret;
      },
    },
  }
);

evidenceSchema.index({ userId: 1, createdAt: -1 });

const Evidence = mongoose.model('Evidence', evidenceSchema);

export default Evidence;
