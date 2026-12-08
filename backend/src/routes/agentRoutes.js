const { Router } = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

const router = Router();

router.use(authGuard, authorize('agent'));

router.get('/overview', async (req, res) => {
  const [parcels, hubs] = await Promise.all([
    Parcel.find()
      .sort({ createdAt: -1 })
      .populate('customerId', 'name')
      .populate('originHubId', 'name city'),
    Hub.find().sort({ name: 1 }),
  ]);
  return res.status(200).json({
    success: true,
    data: { parcels, hubs },
  });
});

module.exports = router;
