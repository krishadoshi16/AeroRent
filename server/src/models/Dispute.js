import mongoose from 'mongoose';

const disputeSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    drone: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Drone',
      required: true,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    againstUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    damageDescription: {
      type: String,
      required: true,
      trim: true,
    },
    evidencePhotos: {
      type: [String],
      default: [],
    },
    claimedDeductionAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: [
        'open',
        'under_review',
        'resolved_full_refund',
        'resolved_partial_refund',
        'resolved_forfeit',
      ],
      default: 'open',
    },
    resolvedDeductionAmount: {
      type: Number,
      default: 0,
    },
    resolutionNotes: {
      type: String,
      default: '',
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    resolvedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Dispute', disputeSchema);
