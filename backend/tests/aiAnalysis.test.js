import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import env from '../config/env.js';
import Evidence from '../models/Evidence.js';

let mongoServer;

const buildInternshipPdf = () => {
  const text =
    'INTERNSHIP CERTIFICATE Acme Tech Labs hereby certifies Priya Sharma completed Software Engineering Internship from June 2026 to August 2026 Ref INT-2026-042';
  const stream = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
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

describe('CLARIVO AI Evidence Analysis (Gemini Integration)', () => {
  let agent;
  let evidenceId;
  const originalKey = env.ai.geminiApiKey;
  const originalFetch = global.fetch;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    agent = request.agent(app);
    const h = await getCsrfHeaders(agent);
    const reg = await agent.post('/api/auth/register').set(h).send({
      fullName: 'Priya Sharma',
      email: 'priya@clarivo.ai',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
    });
    assert.equal(reg.status, 201);

    const h2 = await getCsrfHeaders(agent);
    const up = await agent
      .post('/api/evidence/upload')
      .set(h2)
      .field('title', 'Acme Internship Certificate')
      .field('category', 'Internship Certificates')
      .attach('files', buildInternshipPdf(), {
        filename: 'internship.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(up.status, 201);
    evidenceId = up.body.data.evidence._id;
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

  it('1. Reports unavailable AI analysis cleanly when GEMINI_API_KEY is missing', async () => {
    env.ai.geminiApiKey = '';
    const h = await getCsrfHeaders(agent);
    const res = await agent.post(`/api/evidence/${evidenceId}/verify`).set(h);

    assert.equal(res.status, 200);
    assert.equal(res.body.data.result.aiAnalysis.status, 'unavailable');
    assert.equal(res.body.data.result.aiAnalysis.riskClassification, null);
    assert.equal(
      res.body.data.result.aiAnalysis.errorMessage,
      'AI provider is not configured.'
    );
    assert.equal(
      res.body.data.result.confidenceNote,
      'AI provider is not configured.'
    );
  });

  it('2. Retries HTTP 429 up to 2 times and reports failed without faking results', async () => {
    env.ai.geminiApiKey = 'test-key-for-mock';
    let callCount = 0;
    global.fetch = async () => {
      callCount += 1;
      return {
        ok: false,
        status: 429,
        json: async () => ({}),
      };
    };

    const h = await getCsrfHeaders(agent);
    const res = await agent.post(`/api/evidence/${evidenceId}/verify`).set(h);

    assert.equal(res.status, 200);
    assert.equal(callCount, 3);
    assert.equal(res.body.data.result.aiAnalysis.status, 'failed');
    assert.equal(res.body.data.result.aiAnalysis.riskClassification, null);
    assert.match(res.body.data.result.aiAnalysis.errorMessage, /HTTP 429/);
  });

  it('3. Validates, stores in MongoDB, and returns structured Gemini analysis', async () => {
    env.ai.geminiApiKey = 'test-key-for-mock';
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
                    confidence: 78,
                    extractedInfo: {
                      organizationName: 'Acme Tech Labs',
                      holderName: 'Priya Sharma',
                      documentTitle: 'Internship Certificate',
                      details: 'Software Engineering Internship',
                      duration: 'June 2026 to August 2026',
                      issueDate: null,
                      referenceNumber: 'INT-2026-042',
                      authorizedSignatory: null,
                    },
                    positiveObservations: [
                      'Clear organization name, holder name, and reference number present.',
                    ],
                    missingInformation: [
                      'Issue date is not stated.',
                      'Authorized signatory name/designation is missing.',
                    ],
                    inconsistencies: [],
                    suspiciousIndicators: [],
                    unverifiedClaims: [
                      'Completion of internship at Acme Tech Labs has not been externally confirmed.',
                    ],
                    externalChecksNotPerformed: [
                      'Issuer registry or signatory verification not performed.',
                    ],
                    explanation:
                      'Core internship details are present, but issue date and authorized signatory are missing.',
                    recommendedAction:
                      'Confirm the certificate reference INT-2026-042 with Acme Tech Labs HR.',
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const h = await getCsrfHeaders(agent);
    const verifyRes = await agent
      .post(`/api/evidence/${evidenceId}/verify`)
      .set(h);
    assert.equal(verifyRes.status, 200);

    // Fetch persisted result from MongoDB
    const getRes = await agent.get(`/api/evidence/${evidenceId}/result`);
    assert.equal(getRes.status, 200);

    const ai = getRes.body.data.result.aiAnalysis;
    assert.equal(ai.status, 'completed');
    assert.equal(ai.provider, 'gemini');
    assert.equal(ai.riskClassification, 'NEEDS REVIEW');
    assert.equal(getRes.body.data.result.status, 'Inconclusive');
    assert.equal(ai.extractedInfo.organizationName, 'Acme Tech Labs');
    assert.equal(ai.extractedInfo.holderName, 'Priya Sharma');
    assert.equal(ai.extractedInfo.referenceNumber, 'INT-2026-042');
    assert.equal(ai.missingInformation.length, 2);
    assert.equal(ai.unverifiedClaims.length, 1);
  });

  it('4. Handles malformed JSON from Gemini as failed without crashing', async () => {
    env.ai.geminiApiKey = 'test-key-for-mock';
    global.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: '{not-valid-json' }],
            },
          },
        ],
      }),
    });

    const h = await getCsrfHeaders(agent);
    const res = await agent.post(`/api/evidence/${evidenceId}/verify`).set(h);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.result.aiAnalysis.status, 'failed');
    assert.match(res.body.data.result.aiAnalysis.errorMessage, /malformed JSON/i);
  });

  it('5. Handles HTTP 503 retry exhaustion without classifying as Suspicious or misreporting config', async () => {
    env.ai.geminiApiKey = 'test-key-for-mock';
    let callCount = 0;
    global.fetch = async () => {
      callCount += 1;
      return {
        ok: false,
        status: 503,
        json: async () => ({}),
      };
    };

    const h = await getCsrfHeaders(agent);
    const res = await agent.post(`/api/evidence/${evidenceId}/verify`).set(h);

    assert.equal(res.status, 200);
    assert.equal(callCount, 3);
    assert.equal(res.body.data.result.aiAnalysis.status, 'failed');
    assert.equal(res.body.data.result.confidenceScore, null);
    assert.equal(
      res.body.data.result.confidenceNote,
      'AI analysis could not be completed because the AI provider returned an error (HTTP 503).'
    );
    assert.notEqual(res.body.data.evidence.status, 'Suspicious');
    assert.ok(
      res.body.data.result.checksPerformed.some(
        (c) => c.name.includes('File Signature') && c.status === 'passed'
      )
    );
  });

  it('6. Succeeds when HTTP 503 recovers on retry', async () => {
    env.ai.geminiApiKey = 'test-key-for-mock';
    let callCount = 0;
    global.fetch = async () => {
      callCount += 1;
      if (callCount === 1) {
        return { ok: false, status: 503, json: async () => ({}) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      riskClassification: 'LOW RISK',
                      confidence: 88,
                      extractedInfo: {
                        organizationName: 'Acme Tech Labs',
                        holderName: 'Priya Sharma',
                        documentTitle: 'Internship Certificate',
                        details: 'Software Engineering Internship',
                        duration: 'June 2026 to August 2026',
                        issueDate: null,
                        referenceNumber: 'INT-2026-042',
                        authorizedSignatory: null,
                      },
                      positiveObservations: ['Recovered on retry.'],
                      missingInformation: [],
                      inconsistencies: [],
                      suspiciousIndicators: [],
                      unverifiedClaims: [],
                      externalChecksNotPerformed: [],
                      explanation: 'Completed cleanly after transient 503.',
                      recommendedAction: 'Archive report.',
                    }),
                  },
                ],
              },
            },
          ],
        }),
      };
    };

    const h = await getCsrfHeaders(agent);
    const res = await agent.post(`/api/evidence/${evidenceId}/verify`).set(h);

    assert.equal(res.status, 200);
    assert.equal(callCount, 2);
    assert.equal(res.body.data.result.aiAnalysis.status, 'completed');
    assert.equal(
      res.body.data.result.aiAnalysis.riskClassification,
      'LOW RISK'
    );
  });

  it('7. Does not retry authentication failures (401)', async () => {
    env.ai.geminiApiKey = 'bad-key';
    let callCount = 0;
    global.fetch = async () => {
      callCount += 1;
      return { ok: false, status: 401, json: async () => ({}) };
    };

    const h = await getCsrfHeaders(agent);
    const res = await agent.post(`/api/evidence/${evidenceId}/verify`).set(h);

    assert.equal(res.status, 200);
    assert.equal(callCount, 1);
    assert.equal(res.body.data.result.aiAnalysis.status, 'failed');
    assert.match(res.body.data.result.confidenceNote, /HTTP 401/);
  });

  it('8. Calibrates blank/non-document HIGH RISK responses down to NEEDS REVIEW', async () => {
    env.ai.geminiApiKey = 'test-key-for-mock';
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
                    riskClassification: 'HIGH RISK',
                    confidenceScore: 95,
                    documentType: null,
                    organization: null,
                    holderName: null,
                    issueDate: null,
                    authenticityIndicators: [],
                    missingInformation: ['No readable text or structure'],
                    inconsistencies: [],
                    suspiciousIndicators: ['Solid blank image'],
                    explanation: 'Image is blank with no readable text.',
                    recommendations: ['Upload a clearer image.'],
                  }),
                },
              ],
            },
          },
        ],
      }),
    });

    const h = await getCsrfHeaders(agent);
    const res = await agent.post(`/api/evidence/${evidenceId}/verify`).set(h);

    assert.equal(res.status, 200);
    assert.equal(
      res.body.data.result.aiAnalysis.riskClassification,
      'NEEDS REVIEW'
    );
    assert.ok(res.body.data.result.aiAnalysis.confidenceScore <= 55);
    assert.notEqual(res.body.data.evidence.status, 'Suspicious');
  });

  it('9. Reports HTTP 400 API_KEY_INVALID as authentication failure without retrying', async () => {
    env.ai.geminiApiKey = 'bad-key';
    let callCount = 0;
    global.fetch = async () => {
      callCount += 1;
      return {
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            status: 'INVALID_ARGUMENT',
            message: 'API key not valid. Please pass a valid API key.',
          },
        }),
      };
    };

    const h = await getCsrfHeaders(agent);
    const res = await agent.post(`/api/evidence/${evidenceId}/verify`).set(h);

    assert.equal(res.status, 200);
    assert.equal(callCount, 1);
    assert.equal(res.body.data.result.aiAnalysis.status, 'failed');
    assert.match(res.body.data.result.confidenceNote, /authentication failed/i);
  });

  it('10. Falls back to text-only when inline media causes HTTP 400 and extracted text exists', async () => {
    env.ai.geminiApiKey = 'valid-key';
    let callCount = 0;
    global.fetch = async (_url, init) => {
      callCount += 1;
      const body = JSON.parse(init.body);
      const parts = body.contents[0].parts;
      if (parts.length > 1) {
        return {
          ok: false,
          status: 400,
          json: async () => ({
            error: {
              status: 'INVALID_ARGUMENT',
              message: 'Unable to process input: the file or media data is empty, corrupted, or malformed.',
            },
          }),
        };
      }
      return {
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
                      confidenceScore: 76,
                      documentType: 'Internship Certificate',
                      organization: 'Acme Tech Labs',
                      holderName: 'Priya Sharma',
                      issueDate: null,
                      authenticityIndicators: ['Extracted text analyzed.'],
                      missingInformation: ['Issue date missing'],
                      inconsistencies: [],
                      suspiciousIndicators: [],
                      explanation: 'Analyzed using extracted text fallback.',
                      recommendations: ['Confirm issue date.'],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      };
    };

    const h = await getCsrfHeaders(agent);
    const res = await agent.post(`/api/evidence/${evidenceId}/verify`).set(h);

    assert.equal(res.status, 200);
    assert.equal(callCount, 2);
    assert.equal(res.body.data.result.aiAnalysis.status, 'completed');
    assert.equal(
      res.body.data.result.aiAnalysis.extractedInfo.organizationName,
      'Acme Tech Labs'
    );
  });
});
