const test = require('node:test');
const assert = require('node:assert/strict');
const hubCache = require('../src/cache/hubCache');

test('hub cache stores values for a 60-second TTL', () => {
  const key = 'test:hubs:ttl';
  hubCache.set(key, [{ name: 'Test Hub' }]);

  assert.deepEqual(hubCache.get(key), [{ name: 'Test Hub' }]);
  const expiresAt = hubCache.getTtl(key);
  assert.ok(expiresAt > Date.now());
  assert.ok(expiresAt - Date.now() <= 60_000);

  hubCache.del(key);
});
