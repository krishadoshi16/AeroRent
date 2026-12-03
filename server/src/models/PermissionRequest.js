import mongoose from 'mongoose';

const submittedDocSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    docType: { type: String, required: true },
    fileUrl: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const permissionRequestSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    drone: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Drone',
    },
    useCase: {
      type: String,
      required: true,
    },
    operatingLocation: {
      city: { type: String, required: true },
      address: { type: String, default: '' },
      lat: { type: Number },
      lng: { type: Number },
    },
    zoneType: {
      type: String,
      enum: ['green', 'yellow', 'red'],
      required: true,
    },
    zoneAdvisory: {
      type: String,
      required: true,
    },
    requiredDocuments: {
      type: [String],
      default: [],
    },
    submittedDocuments: {
      type: [submittedDocSchema],
      default: [],
    },
    assistanceRequested: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ['not_required', 'pending_docs', 'submitted', 'under_review', 'approved', 'rejected'],
      default: 'pending_docs',
    },
    authorityReference: {
      type: String,
      default: '',
    },
    adminNotes: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

export default mongoose.model('PermissionRequest', permissionRequestSchema);
