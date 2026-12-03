import express from 'express';
import Drone, { USE_CASES } from '../models/Drone.js';
import Booking from '../models/Booking.js';
import { authorize, protect } from '../middleware/auth.js';
import { rangesOverlap } from '../utils/pricing.js';

const router = express.Router();

// GET /api/drones/meta/use-cases
router.get('/meta/use-cases', (_req, res) => {
  res.json({ useCases: USE_CASES });
});

// GET /api/drones (public marketplace search & filter)
router.get('/', async (req, res, next) => {
  try {
    const { search, city, useCase, maxDailyRate, startDate, endDate, featured } = req.query;

    const query = {
      isActive: true,
      verificationStatus: 'approved',
    };

    if (city && city !== 'All') {
      query.city = new RegExp(city.trim(), 'i');
    }
    if (useCase && useCase !== 'All') {
      query.useCases = useCase;
    }
    if (maxDailyRate) {
      query['pricing.dailyRate'] = { $lte: Number(maxDailyRate) };
    }
    if (featured === 'true') {
      query.featured = true;
    }
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [
        { title: regex },
        { brand: regex },
        { model: regex },
        { description: regex },
        { city: regex },
      ];
    }

    let drones = await Drone.find(query)
      .populate('owner', 'name city kycStatus')
      .sort({ featured: -1, ratingAvg: -1, createdAt: -1 });

    // Optional date-range availability filter
    if (startDate && endDate) {
      const reqStart = new Date(startDate);
      const reqEnd = new Date(endDate);
      if (!Number.isNaN(reqStart.getTime()) && !Number.isNaN(reqEnd.getTime())) {
        const overlappingBookings = await Booking.find({
          status: { $in: ['pending_approval', 'approved', 'active'] },
          startDate: { $lte: reqEnd },
          endDate: { $gte: reqStart },
        }).select('drone');

        const busyDroneIds = new Set(overlappingBookings.map((b) => b.drone.toString()));

        drones = drones.filter((drone) => {
          if (busyDroneIds.has(drone._id.toString())) return false;
          if (drone.availableFrom && reqStart < new Date(drone.availableFrom)) return false;
          if (drone.availableTo && reqEnd > new Date(drone.availableTo)) return false;
          const blocked = (drone.blockedRanges || []).some((r) =>
            rangesOverlap(reqStart, reqEnd, r.startDate, r.endDate)
          );
          return !blocked;
        });
      }
    }

    res.json({ drones });
  } catch (err) {
    next(err);
  }
});

// GET /api/drones/my-listings (owner's drones)
router.get('/my-listings', protect, authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { owner: req.user._id };
    const drones = await Drone.find(filter).sort({ createdAt: -1 });
    res.json({ drones });
  } catch (err) {
    next(err);
  }
});

// GET /api/drones/:id
router.get('/:id', async (req, res, next) => {
  try {
    const drone = await Drone.findById(req.params.id).populate(
      'owner',
      'name email phone city kycStatus createdAt'
    );
    if (!drone) {
      return res.status(404).json({ message: 'Drone listing not found' });
    }

    const activeBookings = await Booking.find({
      drone: drone._id,
      status: { $in: ['pending_approval', 'approved', 'active'] },
    }).select('startDate endDate status');

    const reviews = await Booking.find({
      drone: drone._id,
      'review.rating': { $exists: true },
    })
      .populate('customer', 'name city')
      .select('review customer createdAt')
      .sort({ 'review.createdAt': -1 })
      .limit(10);

    res.json({ drone, busyDates: activeBookings, reviews });
  } catch (err) {
    next(err);
  }
});

// POST /api/drones (owner lists a new drone)
router.post('/', protect, authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const payload = {
      ...req.body,
      owner: req.user._id,
      verificationStatus: req.user.role === 'admin' ? 'approved' : 'pending',
    };
    const drone = await Drone.create(payload);
    res.status(201).json({ drone });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/drones/:id (owner updates listing or blocked dates)
router.patch('/:id', protect, authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const drone = await Drone.findById(req.params.id);
    if (!drone) {
      return res.status(404).json({ message: 'Drone listing not found' });
    }
    if (req.user.role !== 'admin' && drone.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to modify this drone' });
    }

    const allowedFields = [
      'title',
      'brand',
      'model',
      'uinNumber',
      'weightClass',
      'useCases',
      'description',
      'specs',
      'pricing',
      'city',
      'state',
      'usageConditions',
      'images',
      'documentUrls',
      'availableFrom',
      'availableTo',
      'blockedRanges',
      'isActive',
    ];

    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        drone[key] = req.body[key];
      }
    }

    await drone.save();
    res.json({ drone });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/drones/:id
router.delete('/:id', protect, authorize('owner', 'admin'), async (req, res, next) => {
  try {
    const drone = await Drone.findById(req.params.id);
    if (!drone) {
      return res.status(404).json({ message: 'Drone listing not found' });
    }
    if (req.user.role !== 'admin' && drone.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this drone' });
    }

    const activeCount = await Booking.countDocuments({
      drone: drone._id,
      status: { $in: ['pending_approval', 'approved', 'active', 'disputed'] },
    });
    if (activeCount > 0) {
      return res.status(400).json({ message: 'Cannot delete a drone with active or disputed bookings' });
    }

    await drone.deleteOne();
    res.json({ message: 'Drone listing removed' });
  } catch (err) {
    next(err);
  }
});

export default router;
