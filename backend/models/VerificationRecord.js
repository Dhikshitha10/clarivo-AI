import mongoose from 'mongoose';

const verificationRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['verified', 'suspicious', 'pending'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

verificationRecordSchema.index({ userId: 1, createdAt: -1 });

const VerificationRecord = mongoose.model(
  'VerificationRecord',
  verificationRecordSchema
);

export default VerificationRecord;
