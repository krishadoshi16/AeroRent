import mongoose from 'mongoose';

export const USE_CASES = [
  'Wedding Photography',
  'Search & Rescue',
  'Land Surveying',
  'Agriculture',
  'Film Production',
  'Industrial Inspection',
];

const blockedRangeSchema = new mongoose.Schema(
  {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    reason: { type: String, default: 'Owner blocked' },
  },
  { _id: false }
);

const droneSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Drone listing title is required'],
      trim: true,
    },
    brand: {
      type: String,
      required: [true, 'Brand is required'],
      trim: true,
    },
    model: {
      type: String,
      required: [true, 'Model is required'],
      trim: true,
    },
    uinNumber: {
      type: String,
      required: [true, 'DGCA UIN number is required'],
      trim: true,
      uppercase: true,
    },
    weightClass: {
      type: String,
      enum: ['Nano (<250g)', 'Micro (250g-2kg)', 'Small (2kg-25kg)', 'Medium (25kg-150kg)'],
      default: 'Micro (250g-2kg)',
    },
    useCases: {
      type: [String],
      enum: USE_CASES,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Select at least one intended use case',
      },
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    specs: {
      camera: { type: String, default: '4K 60fps Gimbal' },
      flightTimeMins: { type: Number, default: 35, min: 5 },
      maxRangeKm: { type: Number, default: 10, min: 1 },
      windResistanceKmh: { type: Number, default: 38 },
      hasThermal: { type: Boolean, default: false },
      hasRtk: { type: Boolean, default: false },
      payloadKg: { type: Number, default: 0 },
    },
    pricing: {
      hourlyRate: { type: Number, required: true, min: 100 },
      dailyRate: { type: Number, required: true, min: 500 },
      weeklyRate: { type: Number, required: true, min: 2000 },
      securityDeposit: { type: Number, required: true, min: 1000 },
    },
    city: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    state: {
      type: String,
      default: 'India',
      trim: true,
    },
    usageConditions: {
      type: String,
      default: 'Valid RPC required for commercial/yellow-zone flights. No flying in heavy rain.',
    },
    images: {
      type: [String],
      default: [],
    },
    documentUrls: {
      type: [String],
      default: [],
    },
    availableFrom: {
      type: Date,
      default: () => new Date(),
    },
    availableTo: {
      type: Date,
      default: () => new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    },
    blockedRanges: {
      type: [blockedRangeSchema],
      default: [],
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    featured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    ratingAvg: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Drone', droneSchema);
