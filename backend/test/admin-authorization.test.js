const test = require('node:test');
const assert = require('node:assert/strict');
const authorize = require('../src/middleware/authorize');

test('admin-only authorization rejects customer and agent roles', () => {
  for (const role of ['customer', 'agent']) {
    let responseStatus;
    let nextCalled = false;
    const response = {
      status(status) {
        responseStatus = status;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };

    authorize('admin')({ user: { role } }, response, () => {
      nextCalled = true;
    });

    assert.equal(responseStatus, 403);
    assert.equal(response.body.success, false);
    assert.equal(nextCalled, false);
  }
});

test('admin-only authorization allows the admin role', () => {
  let nextCalled = false;
  const response = {
    status(status) {
      this.statusCode = status;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  authorize('admin')({ user: { role: 'admin' } }, response, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
});

test('agent-only authorization accepts agents and rejects customer and admin roles', () => {
  let agentNextCalled = false;
  authorize('agent')({ user: { role: 'agent' } }, {}, () => {
    agentNextCalled = true;
  });
  assert.equal(agentNextCalled, true);

  for (const role of ['customer', 'admin']) {
    let responseStatus;
    let nextCalled = false;
    const response = {
      status(status) {
        responseStatus = status;
        return this;
      },
      json() {
        return this;
      },
    };

    authorize('agent')({ user: { role } }, response, () => {
      nextCalled = true;
    });

    assert.equal(responseStatus, 403);
    assert.equal(nextCalled, false);
  }
});
