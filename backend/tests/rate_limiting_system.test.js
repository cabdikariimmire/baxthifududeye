const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const {
  createUserRateLimiter,
  concurrencyGuard,
  clearConcurrency,
  activeLocks
} = require('../src/middleware/resourceProtection');

describe('Resource Protection & Rate Limiting System Tests', () => {

  test('createUserRateLimiter tracks by Clerk user ID and enforces max limit', async () => {
    const limiter = createUserRateLimiter({
      windowMs: 60 * 1000,
      max: 3,
      label: 'test_user_limit'
    });

    const mockReq = {
      user: { _id: 'user_test_123' },
      ip: '127.0.0.1',
      headers: {}
    };

    let callCount = 0;
    const mockNext = () => { callCount++; };
    const mockRes = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k] = v; },
      status(code) { this.statusCode = code; return this; },
      json(payload) { this.payload = payload; return this; }
    };

    // 1st request -> ok
    await limiter(mockReq, mockRes, mockNext);
    assert.equal(callCount, 1);

    // 2nd request -> ok
    await limiter(mockReq, mockRes, mockNext);
    assert.equal(callCount, 2);

    // 3rd request -> ok
    await limiter(mockReq, mockRes, mockNext);
    assert.equal(callCount, 3);

    // 4th request -> blocked (429)
    await limiter(mockReq, mockRes, mockNext);
    assert.equal(callCount, 3, 'Next should not be called when limit exceeded');
    assert.equal(mockRes.statusCode, 429, 'Expected HTTP 429');
    assert.equal(mockRes.payload.success, false);
    assert.equal(mockRes.payload.error, 'RATE_LIMIT_EXCEEDED');
    assert.ok(mockRes.payload.retryAfter > 0, 'Must include retryAfter seconds');
  });

  test('Different users have isolated independent rate limits', async () => {
    const limiter = createUserRateLimiter({
      windowMs: 60 * 1000,
      max: 2,
      label: 'test_isolated_users'
    });

    const userA = { user: { _id: 'user_A' }, ip: '1.1.1.1', headers: {} };
    const userB = { user: { _id: 'user_B' }, ip: '1.1.1.1', headers: {} };

    let nextA = 0;
    let nextB = 0;
    const resA = { status() { return this; }, json() {}, setHeader() {} };
    const resB = { status() { return this; }, json() {}, setHeader() {} };

    await limiter(userA, resA, () => { nextA++; });
    await limiter(userA, resA, () => { nextA++; });
    assert.equal(nextA, 2);

    // userB should not be affected by userA reaching limit
    await limiter(userB, resB, () => { nextB++; });
    assert.equal(nextB, 1, 'User B must not be throttled by User A usage');
  });

  test('concurrencyGuard blocks simultaneous operations for the same user and resource', async () => {
    const guard = concurrencyGuard('pdf_test');
    const req1 = { user: { _id: 'user_lock_1' }, params: { id: 'res_999' } };
    const req2 = { user: { _id: 'user_lock_1' }, params: { id: 'res_999' } };

    let res1Status = 200;
    let res2Status = 200;
    let res2Payload = null;

    const res1 = {
      on(event, fn) { this[event] = fn; },
      status(code) { res1Status = code; return this; },
      json(p) { return this; }
    };
    const res2 = {
      on(event, fn) { this[event] = fn; },
      status(code) { res2Status = code; return this; },
      json(p) { res2Payload = p; return this; }
    };

    let next1Called = false;
    let next2Called = false;

    guard(req1, res1, () => { next1Called = true; });
    assert.equal(next1Called, true, 'First request should acquire the lock');

    guard(req2, res2, () => { next2Called = true; });
    assert.equal(next2Called, false, 'Second request must be blocked while lock is held');
    assert.equal(res2Status, 429, 'Blocked concurrent request should return 429');
    assert.equal(res2Payload.error, 'OPERATION_IN_PROGRESS');

    // Release lock via res1 finish event
    if (res1.finish) res1.finish();

    // Now a 3rd request should succeed
    let next3Called = false;
    const res3 = { on(event, fn) {} };
    guard(req1, res3, () => { next3Called = true; });
    assert.equal(next3Called, true, 'Should acquire lock after previous finishes');
    clearConcurrency('pdf_test:user_lock_1:res_999');
  });

  test('Guest users fall back cleanly to IP-based rate limiting', async () => {
    const limiter = createUserRateLimiter({
      windowMs: 60 * 1000,
      max: 1,
      label: 'test_guest_ip'
    });

    const guestReq = {
      user: null,
      ip: '192.168.10.50',
      headers: {}
    };

    let count = 0;
    let status = 200;
    const res = {
      status(c) { status = c; return this; },
      json(p) {},
      setHeader() {}
    };

    await limiter(guestReq, res, () => { count++; });
    assert.equal(count, 1);

    await limiter(guestReq, res, () => { count++; });
    assert.equal(count, 1, 'Guest should be limited on 2nd request');
    assert.equal(status, 429);
  });
});
