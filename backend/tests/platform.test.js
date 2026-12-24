import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import env from '../config/env.js';
import Evidence from '../models/Evidence.js';
import User from '../models/User.js';

let mongoServer;

const buildValidPdf = (textContent) => {
  const escaped = textContent.replace(/[()\\]/g, '\\$&');
  const stream = `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET`;
  const objs = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];
  let pdf = '%PDF-1.4\n';
  const off = [0];
  for (const o of objs) {
    off.push(pdf.length);
    pdf += o;
  }
  const xr = pdf.length;
  pdf += 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i += 1) {
    pdf += `${String(off[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF`;
  return Buffer.from(pdf, 'ascii');
};

const getCsrfHeaders = async (agent) => {
  const res = await agent.get('/api/auth/csrf-token');
  return { 'X-CSRF-Token': res.body.csrfToken };
};

describe('CLARIVO 2.0 Trust Score, PDF Reports, QR & Admin Panel', () => {
  let userAgent;
  let adminAgent;
  let regularUserId;
  let evidenceId;
  let reportMongoId;
  let reportVerificationId;
  const originalGeminiKey = env.ai.geminiApiKey;

  before(async () => {
    env.ai.geminiApiKey = '';
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    // Register normal user
    userAgent = request.agent(app);
    const h1 = await getCsrfHeaders(userAgent);
    const regRes = await userAgent.post('/api/auth/register').set(h1).send({
      fullName: 'Jordan Lee',
      email: 'jordan@clarivo.ai',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
    });
    assert.equal(regRes.status, 201);
    regularUserId = regRes.body.data.user._id;

    // Seed admin server-side
    const adminHash = await bcrypt.hash('AdminPass123', 12);
    await User.create({
      fullName: 'System Admin',
      email: 'admin@clarivo.ai',
      passwordHash: adminHash,
      role: 'admin',
      isActive: true,
    });

    adminAgent = request.agent(app);
    const h2 = await getCsrfHeaders(adminAgent);
    const adminLogin = await adminAgent.post('/api/auth/login').set(h2).send({
      email: 'admin@clarivo.ai',
      password: 'AdminPass123',
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.body.data.user.role, 'admin');
  });

  after(async () => {
    env.ai.geminiApiKey = originalGeminiKey;
    const allEv = await Evidence.find({}).select('+files.storagePath');
    for (const ev of allEv) {
      for (const f of ev.files) {
        if (f.storagePath && fs.existsSync(f.storagePath)) {
          fs.unlinkSync(f.storagePath);
        }
      }
    }
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('1. Handles insufficient evidence without defaulting to 100', async () => {
    const res = await userAgent.get('/api/trust-score');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.trustScore.score, 0);
    assert.equal(res.body.data.trustScore.hasSufficientEvidence, false);
    assert.equal(res.body.data.trustScore.trustLevel, 'Insufficient Evidence');
  });

  it('2. Updates trust score after verification and prevents duplicate inflation', async () => {
    const h = await getCsrfHeaders(userAgent);
    const pdf = buildValidPdf('Payment Receipt Amount 450 Paid Invoice 7712');

    const upRes = await userAgent
      .post('/api/evidence/upload')
      .set(h)
      .field('title', 'Primary Invoice')
      .field('category', 'Payment Proofs')
      .attach('files', pdf, {
        filename: 'invoice.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(upRes.status, 201);
    evidenceId = upRes.body.data.evidence._id;

    const verRes = await userAgent
      .post(`/api/evidence/${evidenceId}/verify`)
      .set(h);
    assert.equal(verRes.status, 200);

    const scoreRes = await userAgent.get('/api/trust-score');
    assert.equal(scoreRes.status, 200);
    assert.equal(scoreRes.body.data.trustScore.hasSufficientEvidence, true);
    assert.ok(scoreRes.body.data.trustScore.score > 0);
    assert.ok(scoreRes.body.data.trustScore.score <= 60);
    const initialScore = scoreRes.body.data.trustScore.score;

    // Upload duplicate of same PDF -> must NOT increase score
    const dupUp = await userAgent
      .post('/api/evidence/upload')
      .set(h)
      .field('title', 'Duplicate Invoice')
      .field('category', 'Payment Proofs')
      .attach('files', pdf, {
        filename: 'invoice-dup.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(dupUp.status, 201);
    assert.equal(dupUp.body.data.duplicateDetected, true);

    const scoreAfterDup = await userAgent.get('/api/trust-score');
    assert.equal(scoreAfterDup.body.data.trustScore.score, initialScore);
    assert.equal(scoreAfterDup.body.data.trustScore.duplicateCount, 1);

    const histRes = await userAgent.get('/api/trust-score/history');
    assert.equal(histRes.status, 200);
    assert.ok(histRes.body.data.history.length >= 2);
  });

  it('3. Blocks normal users from admin APIs (403) and lets admin review evidence to boost score', async () => {
    const blocked = await userAgent.get('/api/admin/overview');
    assert.equal(blocked.status, 403);

    const hAdmin = await getCsrfHeaders(adminAgent);
    const reviewRes = await adminAgent
      .patch(`/api/admin/evidence/${evidenceId}/review`)
      .set(hAdmin)
      .send({
        status: 'Verified',
        reviewNote: 'Verified against issuer ledger.',
      });
    assert.equal(reviewRes.status, 200);
    assert.equal(reviewRes.body.data.evidence.status, 'Verified');

    const updatedScore = await userAgent.get('/api/trust-score');
    assert.ok(updatedScore.body.data.trustScore.score >= 80);
    assert.ok(
      ['High', 'Very High'].includes(updatedScore.body.data.trustScore.trustLevel)
    );
  });

  it('4. Generates PDF Trust Report, streams valid PDF, and validates via public QR endpoint', async () => {
    const h = await getCsrfHeaders(userAgent);
    const genRes = await userAgent.post('/api/reports/generate').set(h);
    assert.equal(genRes.status, 201);
    assert.ok(genRes.body.data.report.reportId.startsWith('CLR-'));
    assert.ok(genRes.body.data.qrCodeDataUrl.startsWith('data:image/png;base64,'));

    reportMongoId = genRes.body.data.report._id;
    reportVerificationId = genRes.body.data.report.verificationId;

    // Download PDF
    const pdfRes = await userAgent
      .get(`/api/reports/${reportMongoId}/download`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    assert.equal(pdfRes.status, 200);
    assert.match(pdfRes.headers['content-type'], /application\/pdf/);
    assert.equal(pdfRes.body.subarray(0, 5).toString('ascii'), '%PDF-');

    // Public QR verification (unauthenticated, no sensitive PII)
    const pubRes = await request(app).get(
      `/api/public/verify/${reportVerificationId}`
    );
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.body.data.status, 'Valid');
    assert.equal(pubRes.body.data.email, undefined);
    assert.equal(pubRes.body.data.userId, undefined);
  });

  it('5. Admin revokes report, suspends user, and audit logs capture actions', async () => {
    const hAdmin = await getCsrfHeaders(adminAgent);

    // Revoke report
    const revRes = await adminAgent
      .patch(`/api/admin/reports/${reportMongoId}/revoke`)
      .set(hAdmin)
      .send({ reason: 'Audit revocation test' });
    assert.equal(revRes.status, 200);

    // Public verification now shows Revoked
    const pubAfter = await request(app).get(
      `/api/public/verify/${reportVerificationId}`
    );
    assert.equal(pubAfter.status, 200);
    assert.equal(pubAfter.body.data.status, 'Revoked');

    // Suspend normal user -> revokes sessions
    const suspRes = await adminAgent
      .patch(`/api/admin/users/${regularUserId}/status`)
      .set(hAdmin)
      .send({ isActive: false });
    assert.equal(suspRes.status, 200);

    const meAfterSuspend = await userAgent.get('/api/auth/me');
    assert.equal(meAfterSuspend.status, 401);

    // Audit logs recorded
    const logsRes = await adminAgent.get('/api/admin/audit-logs');
    assert.equal(logsRes.status, 200);
    const actions = logsRes.body.data.logs.map((l) => l.action);
    assert.ok(actions.includes('EVIDENCE_REVIEWED'));
    assert.ok(actions.includes('REPORT_REVOKED'));
    assert.ok(actions.includes('USER_SUSPENDED'));
  });

  it('6. Serves /robots.txt and /sitemap.xml with proper Content-Type (not SPA HTML)', async () => {
    const robotsRes = await request(app).get('/robots.txt');
    assert.equal(robotsRes.status, 200);
    assert.match(robotsRes.headers['content-type'], /text\/plain/);
    assert.match(robotsRes.text, /User-agent: \*/);
    assert.match(robotsRes.text, /Allow: \//);
    assert.match(
      robotsRes.text,
      /Sitemap: https:\/\/clarivo-ai\.onrender\.com\/sitemap\.xml/
    );

    const sitemapRes = await request(app).get('/sitemap.xml');
    assert.equal(sitemapRes.status, 200);
    assert.match(sitemapRes.headers['content-type'], /application\/xml/);
    assert.match(
      sitemapRes.text,
      /<loc>https:\/\/clarivo-ai\.onrender\.com\/<\/loc>/
    );
  });
});
