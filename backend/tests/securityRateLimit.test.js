import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createRateLimiter, resetRateLimiters } from '../src/middlewares/rateLimiter.js';

describe('API Rate Limiting & Security Hardening', () => {
  it('enforces sliding-window rate limits and returns 429 with Retry-After header', async () => {
    resetRateLimiters();
    const testApp = express();
    const limiter = createRateLimiter({
      windowMs: 60000,
      max: 3,
      message: 'Rate limit triggered for test.',
    });

    testApp.get('/ping', limiter, (_req, res) => res.json({ ok: true }));

    let server;
    await new Promise((resolve) => {
      server = testApp.listen(0, resolve);
    });

    const { port } = server.address();
    const url = `http://127.0.0.1:${port}/ping`;

    try {
      for (let i = 0; i < 3; i += 1) {
        const res = await fetch(url);
        assert.equal(res.status, 200);
        assert.equal(res.headers.get('x-ratelimit-limit'), '3');
      }

      const blocked = await fetch(url);
      assert.equal(blocked.status, 429);
      assert.equal(blocked.headers.get('x-ratelimit-remaining'), '0');
      assert.ok(Number(blocked.headers.get('retry-after')) >= 1);
      const body = await blocked.json();
      assert.equal(body.success, false);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
