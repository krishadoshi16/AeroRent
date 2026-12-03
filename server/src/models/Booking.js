import mongoose from 'mongoose';

const inspectionSchema = new mongoose.Schema(
  {
    completed: { type: Boolean, default: false },
    conditionSummary: {
      type: String,
      enum: ['excellent', 'minor_wear', 'damaged', ''],
      default: '',
    },
    checklist: {
      airframeIntact: { type: Boolean, default: true },
      propellersIntact: { type: Boolean, default: true },
      gimbalCameraWorking: { type: Boolean, default: true },
      batteryHealthy: { type: Boolean, default: true },
      controllerLinked: { type: Boolean, default: true },
    },
    notes: { type: String, default: '' },
    photoUrls: { type: [String], default: [] },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    recordedAt: { type: Date },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    drone: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Drone',
      required: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    durationType: {
      type: String,
      enum: ['daily', 'weekly'],
      default: 'daily',
    },
    intendedUseCase: {
      type: String,
      required: true,
    },
    operatingLocation: {
      city: { type: String, required: true },
      address: { type: String, default: '' },
      lat: { type: Number },
      lng: { type: Number },
      zoneType: {
        type: String,
        enum: ['green', 'yellow', 'red'],
        default: 'green',
      },
    },
    permissionAssistanceRequested: {
      type: Boolean,
      default: false,
    },
    permissionRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PermissionRequest',
    },
    pricing: {
      days: { type: Number, required: true, min: 1 },
      rentalAmount: { type: Number, required: true },
      permissionFee: { type: Number, default: 0 },
      securityDeposit: { type: Number, required: true },
      platformCommission: { type: Number, required: true },
      ownerPayout: { type: Number, required: true },
      totalPaid: { type: Number, required: true },
    },
    paymentStatus: {
      type: String,
      enum: ['paid_escrow', 'refunded', 'settled'],
      default: 'paid_escrow',
    },
    depositStatus: {
      type: String,
      enum: ['held', 'released', 'partial_deducted', 'forfeited'],
      default: 'held',
    },
    refundedDepositAmount: {
      type: Number,
      default: 0,
    },
    deductedDepositAmount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: [
        'pending_approval',
        'approved',
        'rejected',
        'active',
        'returned',
        'completed',
        'cancelled',
        'disputed',
      ],
      default: 'pending_approval',
    },
    handoverInspection: {
      type: inspectionSchema,
      default: () => ({}),
    },
    returnInspection: {
      type: inspectionSchema,
      default: () => ({}),
    },
    review: {
      rating: { type: Number, min: 1, max: 5 },
      comment: { type: String, trim: true },
      createdAt: { type: Date },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Booking', bookingSchema);
