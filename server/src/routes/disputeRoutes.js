import express from 'express';
import Dispute from '../models/Dispute.js';
import Booking from '../models/Booking.js';
import { authorize, protect } from '../middleware/auth.js';

const router = express.Router();

// POST /api/disputes — owner (or customer) opens a damage / deposit dispute
router.post('/', protect, async (req, res, next) => {
  try {
    const { bookingId, reason, damageDescription, evidencePhotos, claimedDeductionAmount } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const isOwner = booking.owner.toString() === req.user._id.toString();
    const isCustomer = booking.customer.toString() === req.user._id.toString();
    if (!isOwner && !isCustomer && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to raise a dispute on this booking' });
    }

    const claimed = Math.min(
      Number(claimedDeductionAmount || 0),
      booking.pricing.securityDeposit
    );

    const dispute = await Dispute.create({
      booking: booking._id,
      drone: booking.drone,
      reportedBy: req.user._id,
      againstUser: isOwner ? booking.customer : booking.owner,
      reason,
      damageDescription,
      evidencePhotos: Array.isArray(evidencePhotos) ? evidencePhotos : [],
      claimedDeductionAmount: claimed,
      status: 'open',
    });

    booking.status = 'disputed';
    await booking.save();

    const populated = await Dispute.findById(dispute._id)
      .populate('drone', 'title brand model uinNumber')
      .populate('reportedBy', 'name email role')
      .populate('againstUser', 'name email role')
      .populate('booking', 'startDate endDate pricing status');

    res.status(201).json({ dispute: populated });
  } catch (err) {
    next(err);
  }
});

// GET /api/disputes
router.get('/', protect, async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : { $or: [{ reportedBy: req.user._id }, { againstUser: req.user._id }] };

    const disputes = await Dispute.find(filter)
      .populate('drone', 'title brand model uinNumber')
      .populate('reportedBy', 'name email role')
      .populate('againstUser', 'name email role')
      .populate('booking', 'startDate endDate pricing depositStatus status handoverInspection returnInspection')
      .sort({ createdAt: -1 });

    res.json({ disputes });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/disputes/:id/resolve — admin settles escrow deposit
router.patch('/:id/resolve', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { outcome, deductedAmount = 0, resolutionNotes = '' } = req.body;
    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) {
      return res.status(404).json({ message: 'Dispute not found' });
    }

    const booking = await Booking.findById(dispute.booking);
    if (!booking) {
      return res.status(404).json({ message: 'Linked booking not found' });
    }

    const deposit = booking.pricing.securityDeposit;
    let finalDeduction = 0;
    let disputeStatus = 'resolved_full_refund';
    let depositStatus = 'released';

    if (outcome === 'partial_deduction') {
      finalDeduction = Math.max(0, Math.min(Number(deductedAmount), deposit));
      disputeStatus = 'resolved_partial_refund';
      depositStatus = finalDeduction > 0 ? 'partial_deducted' : 'released';
    } else if (outcome === 'forfeit') {
      finalDeduction = deposit;
      disputeStatus = 'resolved_forfeit';
      depositStatus = 'forfeited';
    }

    dispute.status = disputeStatus;
    dispute.resolvedDeductionAmount = finalDeduction;
    dispute.resolutionNotes = resolutionNotes;
    dispute.resolvedBy = req.user._id;
    dispute.resolvedAt = new Date();
    await dispute.save();

    booking.depositStatus = depositStatus;
    booking.deductedDepositAmount = finalDeduction;
    booking.refundedDepositAmount = deposit - finalDeduction;
    booking.paymentStatus = 'settled';
    booking.status = 'completed';
    await booking.save();

    res.json({ dispute, booking });
  } catch (err) {
    next(err);
  }
});

export default router;
