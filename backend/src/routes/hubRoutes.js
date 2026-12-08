const { Router } = require('express');
const Hub = require('../models/Hub');
const hubCache = require('../cache/hubCache');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = Router();

router.get('/', async (req, res) => {
  const cacheKey = 'hubs:all';
  if (hubCache.has(cacheKey)) {
    res.set('X-Cache', 'HIT');
    return res.status(200).json({ success: true, data: hubCache.get(cacheKey) });
  }

  const hubs = await Hub.find({ isArchived: { $ne: true } }).sort({ name: 1 });
  hubCache.set(cacheKey, hubs);
  res.set('X-Cache', 'MISS');
  return res.status(200).json({ success: true, data: hubs });
});

router.get('/manage', authGuard, authorize('agent', 'admin'), async (req, res) => {
  const hubs = await Hub.find().sort({ name: 1 });
  return res.status(200).json({ success: true, data: hubs });
});

router.post('/', authGuard, authorize('agent', 'admin'), async (req, res) => {
  const { name, city, pincode, isOperational } = req.body || {};
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof city !== 'string' ||
    !city.trim() ||
    typeof pincode !== 'string' ||
    !/^\d{6}$/.test(pincode) ||
    (isOperational !== undefined && typeof isOperational !== 'boolean')
  ) {
    return res.status(400).json({
      success: false,
      message: 'Provide a hub name, city, and a 6-digit pincode.',
    });
  }

  const hub = await Hub.create({
    name: name.trim(),
    city: city.trim(),
    pincode,
    isOperational: isOperational === undefined ? true : isOperational,
  });
  hubCache.del('hubs:all');
  return res.status(201).json({ success: true, data: hub });
});

router.put('/:id', authGuard, authorize('agent', 'admin'), async (req, res) => {
  const { name, city, pincode } = req.body || {};
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof city !== 'string' ||
    !city.trim() ||
    typeof pincode !== 'string' ||
    !/^\d{6}$/.test(pincode)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Provide a hub name, city, and a 6-digit pincode.',
    });
  }

  const hub = await Hub.findById(req.params.id);
  if (!hub) {
    return res.status(404).json({ success: false, message: 'Hub not found.' });
  }
  hub.name = name.trim();
  hub.city = city.trim();
  hub.pincode = pincode;
  await hub.save();
  hubCache.del('hubs:all');
  return res.status(200).json({ success: true, data: hub });
});

router.patch(
  '/:id/archive',
  authGuard,
  authorize('agent', 'admin'),
  async (req, res) => {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({ success: false, message: 'Hub not found.' });
    }
    hub.isArchived = !hub.isArchived;
    if (hub.isArchived) hub.isOperational = false;
    await hub.save();
    hubCache.del('hubs:all');
    return res.status(200).json({ success: true, data: hub });
  },
);

router.patch('/:id', authGuard, authorize('agent', 'admin'), async (req, res) => {
  const hub = await Hub.findById(req.params.id);
  if (!hub) {
    return res.status(404).json({ success: false, message: 'Hub not found.' });
  }
  if (hub.isArchived) {
    return res.status(400).json({
      success: false,
      message: 'Restore this hub before changing its operational status.',
    });
  }
  hub.isOperational = !hub.isOperational;
  await hub.save();
  hubCache.del('hubs:all');
  return res.status(200).json({ success: true, data: hub });
});

module.exports = router;
