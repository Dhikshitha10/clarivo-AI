import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import User from '../models/User.js';
import Session from '../models/Session.js';
import { generateSecureToken, hashToken } from '../utils/crypto.js';

let mongoServer;

const extractCookies = (res) => {
  const setCookie = res.headers['set-cookie'] || [];
  const cookieMap = {};
  for (const header of setCookie) {
    const [pair] = header.split(';');
    const [key, value] = pair.split('=');
    cookieMap[key.trim()] = value;
  }
  return { raw: setCookie, map: cookieMap };
};

const getCsrfHeaders = async (agent) => {
  const csrfRes = await agent.get('/api/auth/csrf-token');
  assert.equal(csrfRes.status, 200);
  return { 'X-CSRF-Token': csrfRes.body.csrfToken };
};

describe('CLARIVO 2.0 Authentication, Profile & Dashboard API', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('1. Registers a new user, sets HTTP-only session cookie, and hides passwordHash', async () => {
    const agent = request.agent(app);
    const headers = await getCsrfHeaders(agent);

    const res = await agent
      .post('/api/auth/register')
      .set(headers)
      .send({
        fullName: 'Aria Vance',
        email: 'aria@clarivo.ai',
        password: 'Password123',
        confirmPassword: 'Password123',
        acceptTerms: true,
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.email, 'aria@clarivo.ai');
    assert.equal(res.body.data.user.role, 'user');
    assert.equal(res.body.data.user.passwordHash, undefined);

    const cookies = extractCookies(res);
    assert.ok(cookies.map.clarivo_sid, 'clarivo_sid cookie should be set');
    const sidHeader = cookies.raw.find((c) => c.startsWith('clarivo_sid='));
    assert.match(sidHeader, /HttpOnly/i);

    const dbUser = await User.findOne({ email: 'aria@clarivo.ai' });
    assert.ok(dbUser);
    assert.equal(await Session.countDocuments({ userId: dbUser._id }), 1);
  });

  it('2. Rejects duplicate email registration with 409', async () => {
    const agent = request.agent(app);
    const headers = await getCsrfHeaders(agent);

    const res = await agent
      .post('/api/auth/register')
      .set(headers)
      .send({
        fullName: 'Duplicate Aria',
        email: 'aria@clarivo.ai',
        password: 'Password123',
        confirmPassword: 'Password123',
        acceptTerms: true,
      });

    assert.equal(res.status, 409);
    assert.equal(res.body.success, false);
  });

  it('3 & 4. Rejects invalid credentials (401) and accepts valid login (200)', async () => {
    const agent = request.agent(app);
    const headers = await getCsrfHeaders(agent);

    const badRes = await agent
      .post('/api/auth/login')
      .set(headers)
      .send({
        email: 'aria@clarivo.ai',
        password: 'WrongPassword1',
      });
    assert.equal(badRes.status, 401);

    const goodRes = await agent
      .post('/api/auth/login')
      .set(headers)
      .send({
        email: 'aria@clarivo.ai',
        password: 'Password123',
        rememberMe: false,
      });
    assert.equal(goodRes.status, 200);
    assert.equal(goodRes.body.data.user.passwordHash, undefined);
  });

  it('5 & 6. Enforces Remember Me persistent vs session cookie behavior', async () => {
    const sessionAgent = request.agent(app);
    const headers1 = await getCsrfHeaders(sessionAgent);
    const sessionLogin = await sessionAgent
      .post('/api/auth/login')
      .set(headers1)
      .send({
        email: 'aria@clarivo.ai',
        password: 'Password123',
        rememberMe: false,
      });
    assert.equal(sessionLogin.status, 200);
    assert.equal(sessionLogin.body.data.session.rememberMe, false);
    const sidSession = extractCookies(sessionLogin).raw.find((c) =>
      c.startsWith('clarivo_sid=')
    );
    assert.equal(/Max-Age=/i.test(sidSession), false);

    const rememberAgent = request.agent(app);
    const headers2 = await getCsrfHeaders(rememberAgent);
    const rememberLogin = await rememberAgent
      .post('/api/auth/login')
      .set(headers2)
      .send({
        email: 'aria@clarivo.ai',
        password: 'Password123',
        rememberMe: true,
      });
    assert.equal(rememberLogin.status, 200);
    assert.equal(rememberLogin.body.data.session.rememberMe, true);
    const sidRemember = extractCookies(rememberLogin).raw.find((c) =>
      c.startsWith('clarivo_sid=')
    );
    assert.match(sidRemember, /Max-Age=/i);
  });

  it('7 & 8. Logs out, revokes session, and blocks dashboard access afterwards', async () => {
    const agent = request.agent(app);
    const headers = await getCsrfHeaders(agent);

    await agent.post('/api/auth/login').set(headers).send({
      email: 'aria@clarivo.ai',
      password: 'Password123',
    });

    const dashBefore = await agent.get('/api/dashboard/overview');
    assert.equal(dashBefore.status, 200);
    assert.deepEqual(dashBefore.body.data, {
      totalFilesAnalyzed: 0,
      verifiedEvidence: 0,
      suspiciousEvidence: 0,
      pendingReviews: 0,
    });

    const recentRes = await agent.get('/api/dashboard/recent-activity');
    assert.equal(recentRes.status, 200);
    assert.deepEqual(recentRes.body.data.activities, []);

    const csrfAfterLogin = await getCsrfHeaders(agent);
    const logoutRes = await agent
      .post('/api/auth/logout')
      .set(csrfAfterLogin);
    assert.equal(logoutRes.status, 200);

    const dashAfter = await agent.get('/api/dashboard/overview');
    assert.equal(dashAfter.status, 401);
  });

  it('9 & 10. Handles forgot-password token generation, reset, and session revocation', async () => {
    const agent = request.agent(app);
    const headers = await getCsrfHeaders(agent);

    const forgotRes = await agent
      .post('/api/auth/forgot-password')
      .set(headers)
      .send({ email: 'aria@clarivo.ai' });
    assert.equal(forgotRes.status, 200);

    // Verify hashed reset token was stored in MongoDB
    const userWithToken = await User.findOne({ email: 'aria@clarivo.ai' }).select(
      '+resetPasswordTokenHash +resetPasswordExpiresAt'
    );
    assert.ok(userWithToken.resetPasswordTokenHash);
    assert.ok(userWithToken.resetPasswordExpiresAt > new Date());

    // Set a known raw token to test the reset-password endpoint end-to-end
    const knownToken = generateSecureToken(32);
    userWithToken.resetPasswordTokenHash = hashToken(knownToken);
    userWithToken.resetPasswordExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await userWithToken.save();

    const resetRes = await agent
      .post('/api/auth/reset-password')
      .set(headers)
      .send({
        token: knownToken,
        password: 'NewPassword123',
        confirmPassword: 'NewPassword123',
      });
    assert.equal(resetRes.status, 200);

    // Token should be invalidated and all sessions revoked
    const afterResetUser = await User.findOne({ email: 'aria@clarivo.ai' }).select(
      '+resetPasswordTokenHash'
    );
    assert.equal(afterResetUser.resetPasswordTokenHash, null);
    assert.equal(await Session.countDocuments({ userId: afterResetUser._id }), 0);
  });

  it('11 & 12. Updates profile (without role escalation) and changes password', async () => {
    const agent = request.agent(app);
    let headers = await getCsrfHeaders(agent);

    const loginRes = await agent
      .post('/api/auth/login')
      .set(headers)
      .send({
        email: 'aria@clarivo.ai',
        password: 'NewPassword123',
      });
    assert.equal(loginRes.status, 200);

    headers = await getCsrfHeaders(agent);
    const profileRes = await agent
      .put('/api/users/profile')
      .set(headers)
      .send({
        fullName: 'Aria Vance Updated',
        role: 'admin', // Must be ignored
      });
    assert.equal(profileRes.status, 200);
    assert.equal(profileRes.body.data.user.fullName, 'Aria Vance Updated');
    assert.equal(profileRes.body.data.user.role, 'user');

    const changePwRes = await agent
      .post('/api/auth/change-password')
      .set(headers)
      .send({
        currentPassword: 'NewPassword123',
        newPassword: 'FinalPassword123',
        confirmNewPassword: 'FinalPassword123',
      });
    assert.equal(changePwRes.status, 200);
  });

  it('13. Rejects state-changing requests without CSRF token (403)', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'aria@clarivo.ai',
      password: 'FinalPassword123',
    });
    assert.equal(res.status, 403);
  });
});
