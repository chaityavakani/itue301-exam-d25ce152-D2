const { Router } = require('express');
const crypto = require('node:crypto');
const Parcel = require('../models/Parcel');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = Router();

router.post(
  '/',
  authGuard,
  authorize('customer'),
  validateParcel,
  async (req, res) => {
    const parcel = await Parcel.create({
      ...req.body,
      trackingId: `SP${Date.now()}${crypto.randomInt(1000, 10000)}`,
      customerId: req.user.id,
      charge: 0,
    });
    return res.status(201).json({ success: true, data: parcel });
  },
);

router.get('/my', authGuard, authorize('customer'), async (req, res) => {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate('originHubId', 'name city');
  return res.status(200).json({ success: true, data: parcels });
});

router.patch(
  '/:id/cancel',
  authGuard,
  authorize('customer'),
  async (req, res) => {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found.' });
    }
    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You do not own this parcel.' });
    }
    if (parcel.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled.' });
    }
    parcel.status = 'cancelled';
    await parcel.save();
    return res.status(200).json({ success: true, data: parcel });
  },
);

router.patch(
  '/:id/status',
  authGuard,
  authorize('agent'),
  async (req, res) => {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found.' });
    }
    parcel.status = req.body.status;
    await parcel.save();
    return res.status(200).json({ success: true, data: parcel });
  },
);

module.exports = router;
