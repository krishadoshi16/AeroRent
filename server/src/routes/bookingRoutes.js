import express from 'express';
import Booking from '../models/Booking.js';
import Drone from '../models/Drone.js';
import PermissionRequest from '../models/PermissionRequest.js';
import { protect } from '../middleware/auth.js';
import { calculateRentalPricing, rangesOverlap } from '../utils/pricing.js';
import { evaluateAirspaceZone } from '../utils/zoneChecker.js';

const router = express.Router();

// POST /api/bookings — customer creates booking + escrow hold + compliance record
router.post('/', protect, async (req, res, next) => {
  try {
    const {
      droneId,
      startDate,
      endDate,
      intendedUseCase,
      operatingLocation,
      permissionAssistanceRequested = false,
    } = req.body;

    const drone = await Drone.findById(droneId);
    if (!drone || !drone.isActive || drone.verificationStatus !== 'approved') {
      return res.status(404).json({ message: 'Drone is unavailable for booking' });
    }
    if (drone.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Owners cannot rent their own drone' });
    }

    const reqStart = new Date(startDate);
    const reqEnd = new Date(endDate);
    if (Number.isNaN(reqStart.getTime()) || Number.isNaN(reqEnd.getTime()) || reqEnd < reqStart) {
      return res.status(400).json({ message: 'Please provide valid start and end dates' });
    }

    // Check owner blocked dates
    const isBlocked = (drone.blockedRanges || []).some((r) =>
      rangesOverlap(reqStart, reqEnd, r.startDate, r.endDate)
    );
    if (isBlocked) {
      return res.status(409).json({ message: 'Selected dates are blocked by the owner' });
    }

    // Check existing overlapping bookings
    const conflict = await Booking.findOne({
      drone: drone._id,
      status: { $in: ['pending_approval', 'approved', 'active'] },
      startDate: { $lte: reqEnd },
      endDate: { $gte: reqStart },
    });
    if (conflict) {
      return res.status(409).json({ message: 'Drone is already booked during the selected dates' });
    }

    // Evaluate airspace compliance zone
    const zoneResult = evaluateAirspaceZone({
      city: operatingLocation?.city || drone.city,
      address: operatingLocation?.address || '',
      lat: operatingLocation?.lat,
      lng: operatingLocation?.lng,
      useCase: intendedUseCase,
    });

    const pricing = calculateRentalPricing({
      drone,
      startDate: reqStart,
      endDate: reqEnd,
      zoneType: zoneResult.zoneType,
      permissionAssistanceRequested:
        permissionAssistanceRequested || zoneResult.zoneType !== 'green',
    });

    const booking = await Booking.create({
      drone: drone._id,
      customer: req.user._id,
      owner: drone.owner,
      startDate: reqStart,
      endDate: reqEnd,
      durationType: pricing.durationType,
      intendedUseCase,
      operatingLocation: {
        city: operatingLocation?.city || drone.city,
        address: operatingLocation?.address || '',
        lat: operatingLocation?.lat,
        lng: operatingLocation?.lng,
        zoneType: zoneResult.zoneType,
      },
      permissionAssistanceRequested:
        permissionAssistanceRequested || zoneResult.zoneType !== 'green',
      pricing: {
        days: pricing.days,
        rentalAmount: pricing.rentalAmount,
        permissionFee: pricing.permissionFee,
        securityDeposit: pricing.securityDeposit,
        platformCommission: pricing.platformCommission,
        ownerPayout: pricing.ownerPayout,
        totalPaid: pricing.totalPaid,
      },
      paymentStatus: 'paid_escrow',
      depositStatus: 'held',
      status: 'pending_approval',
    });

    // Create linked PermissionRequest for yellow/red zones or explicit assistance requests
    if (zoneResult.zoneType !== 'green' || permissionAssistanceRequested) {
      const perm = await PermissionRequest.create({
        booking: booking._id,
        customer: req.user._id,
        drone: drone._id,
        useCase: intendedUseCase,
        operatingLocation: {
          city: operatingLocation?.city || drone.city,
          address: operatingLocation?.address || '',
          lat: operatingLocation?.lat,
          lng: operatingLocation?.lng,
        },
        zoneType: zoneResult.zoneType,
        zoneAdvisory: zoneResult.advisory,
        requiredDocuments: zoneResult.requiredDocuments,
        assistanceRequested: true,
        status: 'pending_docs',
      });
      booking.permissionRequest = perm._id;
      await booking.save();
    }

    const populated = await Booking.findById(booking._id)
      .populate('drone', 'title brand model images uinNumber city pricing')
      .populate('owner', 'name email phone city')
      .populate('permissionRequest');

    res.status(201).json({ booking: populated, zoneEvaluation: zoneResult });
  } catch (err) {
    next(err);
  }
});

// GET /api/bookings/my?scope=customer|owner
router.get('/my', protect, async (req, res, next) => {
  try {
    const scope = req.query.scope === 'owner' ? 'owner' : 'customer';
    const filter =
      req.user.role === 'admin' && req.query.all === 'true'
        ? {}
        : scope === 'owner'
          ? { owner: req.user._id }
          : { customer: req.user._id };

    const bookings = await Booking.find(filter)
      .populate('drone', 'title brand model uinNumber images city pricing')
      .populate('customer', 'name email phone city kycStatus rpcNumber')
      .populate('owner', 'name email phone city kycStatus')
      .populate('permissionRequest')
      .sort({ createdAt: -1 });

    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/bookings/:id/status
router.patch('/:id/status', protect, async (req, res, next) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const isOwner = booking.owner.toString() === req.user._id.toString();
    const isCustomer = booking.customer.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isCustomer && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized for this booking' });
    }

    const transitions = {
      approved: () => isOwner || isAdmin,
      rejected: () => isOwner || isAdmin,
      active: () => isOwner || isAdmin,
      returned: () => isCustomer || isOwner || isAdmin,
      completed: () => isOwner || isAdmin,
      cancelled: () =>
        (isCustomer || isAdmin) && ['pending_approval', 'approved'].includes(booking.status),
    };

    if (!transitions[status] || !transitions[status]()) {
      return res.status(400).json({ message: `Transition to '${status}' is not allowed` });
    }

    booking.status = status;

    if (status === 'rejected' || status === 'cancelled') {
      booking.paymentStatus = 'refunded';
      booking.depositStatus = 'released';
      booking.refundedDepositAmount = booking.pricing.securityDeposit;
    }

    if (status === 'completed') {
      booking.paymentStatus = 'settled';
      booking.depositStatus = 'released';
      booking.refundedDepositAmount = booking.pricing.securityDeposit;
      booking.deductedDepositAmount = 0;
    }

    await booking.save();

    const updated = await Booking.findById(booking._id)
      .populate('drone', 'title brand model uinNumber images city pricing')
      .populate('customer', 'name email phone city kycStatus rpcNumber')
      .populate('owner', 'name email phone city kycStatus')
      .populate('permissionRequest');

    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/bookings/:id/inspection — record pre-handover or post-return inspection
router.patch('/:id/inspection', protect, async (req, res, next) => {
  try {
    const { stage, conditionSummary, checklist, notes, photoUrls } = req.body;
    if (!['handover', 'return'].includes(stage)) {
      return res.status(400).json({ message: "Inspection stage must be 'handover' or 'return'" });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const isParticipant =
      booking.owner.toString() === req.user._id.toString() ||
      booking.customer.toString() === req.user._id.toString() ||
      req.user.role === 'admin';

    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized to update inspection' });
    }

    const inspectionPayload = {
      completed: true,
      conditionSummary: conditionSummary || 'excellent',
      checklist: {
        airframeIntact: checklist?.airframeIntact ?? true,
        propellersIntact: checklist?.propellersIntact ?? true,
        gimbalCameraWorking: checklist?.gimbalCameraWorking ?? true,
        batteryHealthy: checklist?.batteryHealthy ?? true,
        controllerLinked: checklist?.controllerLinked ?? true,
      },
      notes: notes || '',
      photoUrls: Array.isArray(photoUrls) ? photoUrls : [],
      recordedBy: req.user._id,
      recordedAt: new Date(),
    };

    if (stage === 'handover') {
      booking.handoverInspection = inspectionPayload;
      if (booking.status === 'approved') {
        booking.status = 'active';
      }
    } else {
      booking.returnInspection = inspectionPayload;
      if (booking.status === 'active') {
        booking.status = 'returned';
      }
    }

    await booking.save();
    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

// POST /api/bookings/:id/review
router.post('/:id/review', protect, async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    if (booking.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the renter can review this booking' });
    }
    if (!['returned', 'completed'].includes(booking.status)) {
      return res.status(400).json({ message: 'You can review after returning the drone' });
    }

    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    booking.review = {
      rating: numericRating,
      comment: comment || '',
      createdAt: new Date(),
    };
    await booking.save();

    // Recalculate drone aggregate rating
    const ratedBookings = await Booking.find({
      drone: booking.drone,
      'review.rating': { $exists: true },
    }).select('review.rating');

    const count = ratedBookings.length;
    const avg =
      count > 0
        ? Number(
            (
              ratedBookings.reduce((sum, b) => sum + b.review.rating, 0) / count
            ).toFixed(1)
          )
        : 0;

    await Drone.findByIdAndUpdate(booking.drone, { ratingAvg: avg, ratingCount: count });

    res.json({ booking });
  } catch (err) {
    next(err);
  }
});

export default router;
