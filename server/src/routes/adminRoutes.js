import express from 'express';
import User from '../models/User.js';
import Drone from '../models/Drone.js';
import Booking from '../models/Booking.js';
import PermissionRequest from '../models/PermissionRequest.js';
import Dispute from '../models/Dispute.js';
import { authorize, protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, authorize('admin'));

// GET /api/admin/overview
router.get('/overview', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalDrones,
      pendingDrones,
      bookings,
      pendingPermissions,
      openDisputes,
    ] = await Promise.all([
      User.countDocuments(),
      Drone.countDocuments(),
      Drone.countDocuments({ verificationStatus: 'pending' }),
      Booking.find().select('pricing status depositStatus'),
      PermissionRequest.countDocuments({ status: { $in: ['pending_docs', 'submitted', 'under_review'] } }),
      Dispute.countDocuments({ status: { $in: ['open', 'under_review'] } }),
    ]);

    let grossRentalVolume = 0;
    let commissionRevenue = 0;
    let permissionFeeRevenue = 0;
    let heldEscrowDeposits = 0;

    for (const b of bookings) {
      if (!['rejected', 'cancelled'].includes(b.status)) {
        grossRentalVolume += b.pricing?.rentalAmount || 0;
        commissionRevenue += b.pricing?.platformCommission || 0;
        permissionFeeRevenue += b.pricing?.permissionFee || 0;
      }
      if (b.depositStatus === 'held') {
        heldEscrowDeposits += b.pricing?.securityDeposit || 0;
      }
    }

    res.json({
      stats: {
        totalUsers,
        totalDrones,
        pendingDrones,
        totalBookings: bookings.length,
        pendingPermissions,
        openDisputes,
        grossRentalVolume,
        commissionRevenue,
        permissionFeeRevenue,
        heldEscrowDeposits,
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users
router.get('/users', async (_req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id
router.patch('/users/:id', async (req, res, next) => {
  try {
    const { kycStatus, isSuspended } = req.body;
    const updates = {};
    if (kycStatus) updates.kycStatus = kycStatus;
    if (typeof isSuspended === 'boolean') updates.isSuspended = isSuspended;

    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/drones
router.get('/drones', async (_req, res, next) => {
  try {
    const drones = await Drone.find()
      .populate('owner', 'name email city kycStatus')
      .sort({ createdAt: -1 });
    res.json({ drones });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/drones/:id
router.patch('/drones/:id', async (req, res, next) => {
  try {
    const { verificationStatus, featured } = req.body;
    const updates = {};
    if (verificationStatus) updates.verificationStatus = verificationStatus;
    if (typeof featured === 'boolean') updates.featured = featured;

    const drone = await Drone.findByIdAndUpdate(req.params.id, updates, { new: true }).populate(
      'owner',
      'name email city kycStatus'
    );
    if (!drone) {
      return res.status(404).json({ message: 'Drone not found' });
    }
    res.json({ drone });
  } catch (err) {
    next(err);
  }
});

export default router;
