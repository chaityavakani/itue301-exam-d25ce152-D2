const { Router } = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const Parcel = require('../models/Parcel');

const router = Router();

router.use(authGuard, authorize('agent'));

router.get('/overview', async (req, res) => {
  const parcels = await Parcel.find()
    .sort({ createdAt: -1 })
    .populate('customerId', 'name')
    .populate('originHubId', 'name city');
  return res.status(200).json({
    success: true,
    data: { parcels },
  });
});

module.exports = router;
