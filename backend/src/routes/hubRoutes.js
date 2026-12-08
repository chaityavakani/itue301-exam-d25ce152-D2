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

  const hubs = await Hub.find().sort({ name: 1 });
  hubCache.set(cacheKey, hubs);
  res.set('X-Cache', 'MISS');
  return res.status(200).json({ success: true, data: hubs });
});

router.patch('/:id', authGuard, authorize('agent', 'admin'), async (req, res) => {
  const hub = await Hub.findById(req.params.id);
  if (!hub) {
    return res.status(404).json({ success: false, message: 'Hub not found.' });
  }
  hub.isOperational = !hub.isOperational;
  await hub.save();
  hubCache.del('hubs:all');
  return res.status(200).json({ success: true, data: hub });
});

module.exports = router;
