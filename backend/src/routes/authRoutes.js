const { Router } = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

const router = Router();

function toPublicCustomer(customer) {
  return {
    _id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    role: customer.role,
  };
}

function issueToken(customer) {
  return jwt.sign(
    { id: customer._id.toString(), role: customer.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );
}

router.post('/register', async (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof email !== 'string' ||
    !email.trim() ||
    typeof password !== 'string' ||
    password.length < 8
  ) {
    return res.status(400).json({
      success: false,
      message: 'Name, valid email, and a password of at least 8 characters are required.',
    });
  }
  const customer = await Customer.create({
    name,
    email,
    password: await bcrypt.hash(password, 12),
    phone,
    role: 'customer',
  });
  return res.status(201).json({
    success: true,
    data: { customer: toPublicCustomer(customer), token: issueToken(customer) },
  });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }
  const customer = await Customer.findOne({ email }).select('+password');
  if (!customer || !(await bcrypt.compare(password, customer.password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }
  return res.status(200).json({
    success: true,
    data: { customer: toPublicCustomer(customer), token: issueToken(customer) },
  });
});

module.exports = router;
