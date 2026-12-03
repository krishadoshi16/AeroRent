import express from 'express';
import PermissionRequest from '../models/PermissionRequest.js';
import { authorize, protect } from '../middleware/auth.js';
import { evaluateAirspaceZone } from '../utils/zoneChecker.js';

const router = express.Router();

// POST /api/compliance/check-zone — public zone & compliance check
router.post('/check-zone', (req, res) => {
  const { city, address, lat, lng, useCase } = req.body || {};
  const result = evaluateAirspaceZone({ city, address, lat, lng, useCase });
  res.json(result);
});

// POST /api/compliance/permissions — standalone permission assistance request
router.post('/permissions', protect, async (req, res, next) => {
  try {
    const { useCase, operatingLocation, droneId, submittedDocuments } = req.body;
    const evaluation = evaluateAirspaceZone({
      city: operatingLocation?.city,
      address: operatingLocation?.address,
      lat: operatingLocation?.lat,
      lng: operatingLocation?.lng,
      useCase,
    });

    const permission = await PermissionRequest.create({
      customer: req.user._id,
      drone: droneId || undefined,
      useCase,
      operatingLocation,
      zoneType: evaluation.zoneType,
      zoneAdvisory: evaluation.advisory,
      requiredDocuments: evaluation.requiredDocuments,
      submittedDocuments: Array.isArray(submittedDocuments) ? submittedDocuments : [],
      assistanceRequested: true,
      status:
        Array.isArray(submittedDocuments) && submittedDocuments.length > 0
          ? 'submitted'
          : 'pending_docs',
    });

    res.status(201).json({ permission, evaluation });
  } catch (err) {
    next(err);
  }
});

// GET /api/compliance/permissions
router.get('/permissions', protect, async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { customer: req.user._id };
    const permissions = await PermissionRequest.find(filter)
      .populate('customer', 'name email phone rpcNumber kycStatus')
      .populate('drone', 'title brand model uinNumber')
      .populate('booking', 'startDate endDate status')
      .sort({ createdAt: -1 });

    res.json({ permissions });
  } catch (err) {
    next(err);
  }
});

// POST /api/compliance/permissions/:id/submit — customer uploads compliance docs
router.post('/permissions/:id/submit', protect, async (req, res, next) => {
  try {
    const perm = await PermissionRequest.findById(req.params.id);
    if (!perm) {
      return res.status(404).json({ message: 'Permission request not found' });
    }
    if (req.user.role !== 'admin' && perm.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this permission request' });
    }

    const { documents } = req.body;
    if (!Array.isArray(documents) || documents.length === 0) {
      return res.status(400).json({ message: 'Please provide at least one document reference' });
    }

    perm.submittedDocuments.push(...documents);
    perm.status = 'submitted';
    await perm.save();

    res.json({ permission: perm });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/compliance/permissions/:id/review — admin updates status & authority reference
router.patch('/permissions/:id/review', protect, authorize('admin'), async (req, res, next) => {
  try {
    const { status, authorityReference, adminNotes } = req.body;
    const perm = await PermissionRequest.findById(req.params.id);
    if (!perm) {
      return res.status(404).json({ message: 'Permission request not found' });
    }

    if (status) perm.status = status;
    if (authorityReference !== undefined) perm.authorityReference = authorityReference;
    if (adminNotes !== undefined) perm.adminNotes = adminNotes;

    await perm.save();
    res.json({ permission: perm });
  } catch (err) {
    next(err);
  }
});

export default router;
