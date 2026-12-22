import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import env from '../config/env.js';
import Evidence from '../models/Evidence.js';
import { validateDocumentDates } from '../services/verificationService.js';

let mongoServer;

const buildNewsPdf = (textContent) => {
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

describe('CLARIVO Date, AI Status & Trust Score Regression Tests', () => {
  const originalKey = env.ai.geminiApiKey;
  const originalFetch = global.fetch;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  after(async () => {
    env.ai.geminiApiKey = originalKey;
    global.fetch = originalFetch;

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

  it('1 & 2. Validates past, same-day, and future dates in Asia/Kolkata', () => {
    const fixedNow = new Date('2026-12-22T20:30:00+05:30');

    const pastIssues = validateDocumentDates(
      'Published on 21-12-2026 in Mumbai.',
      fixedNow,
      'Asia/Kolkata'
    );
    assert.equal(pastIssues.length, 0);

    const sameDayIssues = validateDocumentDates(
      'Recent news published 22-12-2026 and 2026-12-22.',
      fixedNow,
      'Asia/Kolkata'
    );
    assert.equal(sameDayIssues.length, 0);

    const futureIssues = validateDocumentDates(
      'Scheduled release 23-12-2026.',
      fixedNow,
      'Asia/Kolkata'
    );
    assert.equal(futureIssues.length, 1);
    assert.match(futureIssues[0].message, /23-12-2026/);
  });

  it('3, 5 & 7. Gemini completed + NEEDS REVIEW sets non-skipped check and fair News & Information score', async () => {
    const agent = request.agent(app);
    let h = await getCsrfHeaders(agent);
    await agent.post('/api/auth/register').set(h).send({
      fullName: 'News Analyst',
      email: 'news@clarivo.ai',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
    });

    h = await getCsrfHeaders(agent);
    const pdf = buildNewsPdf(
      'Recent news report published on 22-12-2026 by City Desk. Source confirmed local update and public statement.'
    );
    const up = await agent
      .post('/api/evidence/upload')
      .set(h)
      .field('title', 'Recent news')
      .field('category', 'News and Information')
      .attach('files', pdf, {
        filename: 'recent-news.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(up.status, 201);
    const evidenceId = up.body.data.evidence._id;

    env.ai.geminiApiKey = 'mock-key';
    global.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    riskClassification: 'NEEDS REVIEW',
                    confidence: 74,
                    extractedInfo: {
                      organizationName: 'City Desk',
                      holderName: null,
                      documentTitle: 'Recent news report',
                      details: 'Local update and public statement',
                      duration: null,
                      issueDate: '22-12-2026',
                      referenceNumber: null,
                      authorizedSignatory: null,
                    },
                    positiveObservations: [
                      'Publication date 22-12-2026 matches current date.',
                      'Publisher name City Desk is stated.',
                    ],
                    missingInformation: ['Author byline is not stated.'],
                    inconsistencies: [],
                    suspiciousIndicators: [],
                    unverifiedClaims: ['External source verification pending.'],
                    externalChecksNotPerformed: ['Publisher domain lookup.'],
                    explanation:
                      'Article details are internally consistent, though author byline is missing.',
                    recommendedAction: 'Cross-check with City Desk official archive.',
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const verRes = await agent.post(`/api/evidence/${evidenceId}/verify`).set(h);
    assert.equal(verRes.status, 200);

    const { evidence, result } = verRes.body.data;
    assert.equal(evidence.status, 'Inconclusive');
    assert.equal(result.aiAnalysis.status, 'completed');
    assert.equal(result.aiAnalysis.riskClassification, 'NEEDS REVIEW');

    const aiCheck = result.checksPerformed.find((c) =>
      c.name.includes('AI Evidence Analysis')
    );
    assert.ok(aiCheck);
    assert.notEqual(aiCheck.status, 'skipped');
    assert.equal(aiCheck.status, 'warning');

    const scoreRes = await agent.get('/api/trust-score');
    assert.equal(scoreRes.status, 200);
    // Should be a fair Moderate score (50-68), never crushed to 9/100
    assert.ok(
      scoreRes.body.data.trustScore.score >= 50 &&
        scoreRes.body.data.trustScore.score <= 68,
      `Expected score between 50 and 68, got ${scoreRes.body.data.trustScore.score}`
    );
  });

  it('4. Gemini genuinely skipped sets aiAnalysis.status=unavailable and check=skipped', async () => {
    const agent = request.agent(app);
    let h = await getCsrfHeaders(agent);
    await agent.post('/api/auth/register').set(h).send({
      fullName: 'Offline User',
      email: 'offline@clarivo.ai',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
    });

    h = await getCsrfHeaders(agent);
    const pdf = buildNewsPdf(
      'News report published 22-12-2026 by Regional Press with verified date.'
    );
    const up = await agent
      .post('/api/evidence/upload')
      .set(h)
      .field('title', 'Offline News')
      .field('category', 'News and Information')
      .attach('files', pdf, {
        filename: 'offline-news.pdf',
        contentType: 'application/pdf',
      });

    env.ai.geminiApiKey = '';
    const verRes = await agent
      .post(`/api/evidence/${up.body.data.evidence._id}/verify`)
      .set(h);
    assert.equal(verRes.status, 200);
    assert.equal(verRes.body.data.evidence.status, 'AI Analysis Unavailable');
    assert.equal(verRes.body.data.result.aiAnalysis.status, 'unavailable');

    const aiCheck = verRes.body.data.result.checksPerformed.find((c) =>
      c.name.includes('AI Evidence Analysis')
    );
    assert.equal(aiCheck.status, 'skipped');
  });

  it('6. Does not double-penalize suspicious or duplicate items in Trust Score', async () => {
    const agent = request.agent(app);
    let h = await getCsrfHeaders(agent);
    await agent.post('/api/auth/register').set(h).send({
      fullName: 'Penalty Check User',
      email: 'penalty@clarivo.ai',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
    });

    h = await getCsrfHeaders(agent);
    env.ai.geminiApiKey = '';

    // Upload spoofed PDF -> Suspicious (capped at 25, not 25 - 15 = 10 or 9)
    const up = await agent
      .post('/api/evidence/upload')
      .set(h)
      .field('title', 'Spoofed News')
      .field('category', 'News and Information')
      .attach('files', Buffer.from('NOT_A_PDF'), {
        filename: 'spoof.pdf',
        contentType: 'application/pdf',
      });
    const evId = up.body.data.evidence._id;
    await agent.post(`/api/evidence/${evId}/verify`).set(h);

    const score1 = (await agent.get('/api/trust-score')).body.data.trustScore
      .score;
    assert.ok(score1 <= 25);

    // Upload duplicate -> excluded, must NOT further reduce score
    await agent
      .post('/api/evidence/upload')
      .set(h)
      .field('title', 'Duplicate Spoof')
      .field('category', 'News and Information')
      .attach('files', Buffer.from('NOT_A_PDF'), {
        filename: 'spoof-dup.pdf',
        contentType: 'application/pdf',
      });

    const score2 = (await agent.get('/api/trust-score')).body.data.trustScore
      .score;
    assert.equal(score2, score1);
  });
});
