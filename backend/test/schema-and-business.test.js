const test = require('node:test');
const assert = require('node:assert/strict');
const Customer = require('../src/models/Customer');
const Hub = require('../src/models/Hub');
const Parcel = require('../src/models/Parcel');
const calculateParcelCharge = require('../src/utils/charges');
const validateParcel = require('../src/middleware/validateParcel');
const errorHandler = require('../src/middleware/errorHandler');

test('Mongoose schemas reject invalid email, pincode, and parcel weight', () => {
  const customerError = new Customer({
    name: 'Test',
    email: 'not-an-email',
    password: 'a-long-enough-password',
  }).validateSync();
  const hubError = new Hub({
    name: 'Bad Hub',
    city: 'Anand',
    pincode: '123',
  }).validateSync();
  const parcelError = new Parcel({
    trackingId: 'SP-test',
    customerId: '507f1f77bcf86cd799439011',
    originHubId: '507f1f77bcf86cd799439012',
    destinationCity: 'Anand',
    weightKg: 31,
    charge: 10,
  }).validateSync();

  assert.ok(customerError.errors.email);
  assert.ok(hubError.errors.pincode);
  assert.ok(parcelError.errors.weightKg);
});

test('new hubs default to operational and unarchived', () => {
  const hub = new Hub({
    name: 'Test Hub',
    city: 'Anand',
    pincode: '388001',
  });

  assert.equal(hub.isOperational, true);
  assert.equal(hub.isArchived, false);
});

test('parcel validation rejects weights outside the allowed range before continuing', () => {
  let continued = false;
  let responseStatus;
  const response = {
    status(code) {
      responseStatus = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  validateParcel(
    {
      body: {
        originHubId: '507f1f77bcf86cd799439012',
        destinationCity: 'Anand',
        weightKg: 0.05,
        serviceType: 'standard',
      },
    },
    response,
    () => {
      continued = true;
    },
  );

  assert.equal(continued, false);
  assert.equal(responseStatus, 400);
});

test('server charge calculation rounds standard and express prices correctly', () => {
  assert.equal(calculateParcelCharge(2, 'standard'), 90);
  assert.equal(calculateParcelCharge(2, 'express'), 135);
  assert.equal(calculateParcelCharge(0.1, 'express'), 78);
});

test('database validation errors return a structured 400 response', () => {
  const validationError = new Customer({
    name: '',
    email: 'invalid',
    password: 'short',
  }).validateSync();
  let responseStatus;
  let responseBody;
  const response = {
    headersSent: false,
    status(code) {
      responseStatus = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };

  errorHandler(validationError, {}, response, assert.fail);

  assert.equal(responseStatus, 400);
  assert.equal(responseBody.success, false);
  assert.ok(Array.isArray(responseBody.errors));
  assert.equal(responseBody.errors.some((message) => message.includes('short')), false);
});
