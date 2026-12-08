const { Router } = require('express');
const Hub = require('../models/Hub');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = Router();

router.get('/', async (req, res) => {
  const hubs = await Hub.find().sort({ name: 1 });
  return res.status(200).json({ success: true, data: hubs });
});

router.patch('/:id', authGuard, authorize('agent'), async (req, res) => {
  const hub = await Hub.findById(req.params.id);
  if (!hub) {
    return res.status(404).json({ success: false, message: 'Hub not found.' });
  }
  hub.isOperational = !hub.isOperational;
  await hub.save();
  return res.status(200).json({ success: true, data: hub });
});

module.exports = router;
