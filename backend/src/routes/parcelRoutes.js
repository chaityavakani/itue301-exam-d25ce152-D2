const { Router } = require('express');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const Parcel = require('../models/Parcel');
const Hub = require('../models/Hub');
const Customer = require('../models/Customer');
const calculateParcelCharge = require('../utils/charges');
const parcelEvents = require('../events/parcelEvents');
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
    if (!mongoose.isValidObjectId(req.body.originHubId)) {
      return res.status(400).json({ success: false, message: 'Origin hub does not exist or is not operational.' });
    }
    const hub = await Hub.findById(req.body.originHubId);
    if (!hub || !hub.isOperational) {
      return res.status(400).json({ success: false, message: 'Origin hub does not exist or is not operational.' });
    }
    const customer = await Customer.findById(req.user.id).select('email');
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    const charge = calculateParcelCharge(req.body.weightKg, req.body.serviceType);
    const parcel = await Parcel.create({
      ...req.body,
      trackingId: `SP${Date.now()}${crypto.randomInt(100000, 1000000)}`,
      customerId: req.user.id,
      charge,
    });
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer.email,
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
  authorize('agent', 'admin'),
  async (req, res) => {
    const flow = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
    const nextStatusIndex = flow.indexOf(req.body?.status);
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({ success: false, message: 'Parcel not found.' });
    }
    const currentStatusIndex = flow.indexOf(parcel.status);
    if (
      currentStatusIndex < 0 ||
      nextStatusIndex !== currentStatusIndex + 1
    ) {
      return res.status(400).json({
        success: false,
        message: 'Parcel status must advance by exactly one step.',
      });
    }
    parcel.status = req.body.status;
    await parcel.save();
    return res.status(200).json({ success: true, data: parcel });
  },
);

module.exports = router;
