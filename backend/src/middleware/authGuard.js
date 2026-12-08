const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Customer = require('../models/Customer');

async function authGuard(req, res, next) {
  const authorization = req.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, message: 'Authentication required.' });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }

  if (
    !payload.id ||
    !payload.role ||
    !mongoose.isValidObjectId(payload.id)
  ) {
    return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
  }

  const account = await Customer.findById(payload.id).select('role');
  if (!account) {
    return res.status(401).json({ success: false, message: 'Account no longer exists.' });
  }

  req.user = { id: account._id.toString(), role: account.role };
  return next();
}

module.exports = authGuard;
