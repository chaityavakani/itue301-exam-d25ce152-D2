const { Router } = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

const router = Router();
const ROLES = ['customer', 'agent', 'admin'];

router.use(authGuard, authorize('admin'));

router.get('/overview', async (req, res) => {
  const [customers, hubs, parcels, statusCounts, recentParcels] = await Promise.all([
    Customer.countDocuments(),
    Hub.countDocuments(),
    Parcel.countDocuments(),
    Parcel.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { _id: 0, status: '$_id', count: 1 } },
    ]),
    Parcel.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('customerId', 'name email')
      .populate('originHubId', 'name city'),
  ]);

  return res.status(200).json({
    success: true,
    data: {
      totals: { customers, hubs, parcels },
      statusCounts,
      recentParcels,
    },
  });
});

router.get('/parcels', async (req, res) => {
  const parcels = await Parcel.find()
    .sort({ createdAt: -1 })
    .populate('customerId', 'name email')
    .populate('originHubId', 'name city');
  return res.status(200).json({ success: true, data: parcels });
});

router.get('/hubs', async (req, res) => {
  const hubs = await Hub.find().sort({ name: 1 });
  return res.status(200).json({ success: true, data: hubs });
});

router.get('/customers', async (req, res) => {
  const customers = await Customer.find()
    .select('name email phone role createdAt')
    .sort({ createdAt: -1 });
  return res.status(200).json({ success: true, data: customers });
});

router.patch('/customers/:id/role', async (req, res) => {
  const { role } = req.body || {};
  if (!ROLES.includes(role)) {
    return res.status(400).json({
      success: false,
      message: `Role must be one of: ${ROLES.join(', ')}.`,
    });
  }

  const customer = await Customer.findById(req.params.id);
  if (!customer) {
    return res.status(404).json({ success: false, message: 'Customer not found.' });
  }

  if (customer._id.toString() === req.user.id && role !== 'admin') {
    return res.status(400).json({
      success: false,
      message: 'You cannot remove your own admin role.',
    });
  }

  if (customer.role === 'admin' && role !== 'admin') {
    const adminCount = await Customer.countDocuments({ role: 'admin' });
    if (adminCount <= 1) {
      return res.status(400).json({
        success: false,
        message: 'The last admin account cannot be demoted.',
      });
    }
  }

  customer.role = role;
  await customer.save();
  return res.status(200).json({
    success: true,
    data: {
      _id: customer._id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      role: customer.role,
      createdAt: customer.createdAt,
    },
  });
});

module.exports = router;
