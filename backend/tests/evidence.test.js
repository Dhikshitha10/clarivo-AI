import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import env from '../config/env.js';
import Evidence from '../models/Evidence.js';
import VerificationResult from '../models/VerificationResult.js';

let mongoServer;

const buildMinimalPdf = (textContent = 'Payment Receipt Amount 250.00 INR Ref 12345') => {
  const escaped = textContent.replace(/[()\\]/g, '\\$&');
  const stream = `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET`;
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n',
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf, 'ascii');
};

// 1x1 transparent PNG
const MINIMAL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

const getCsrfHeaders = async (agent) => {
  const res = await agent.get('/api/auth/csrf-token');
  return { 'X-CSRF-Token': res.body.csrfToken };
};

const registerAndLoginAgent = async (email, fullName) => {
  const agent = request.agent(app);
  const headers = await getCsrfHeaders(agent);
  const res = await agent.post('/api/auth/register').set(headers).send({
    fullName,
    email,
    password: 'Password123',
    confirmPassword: 'Password123',
    acceptTerms: true,
  });
  assert.equal(res.status, 201);
  return agent;
};

describe('CLARIVO 2.0 Evidence Upload & Verification Engine', () => {
  let agentA;
  let agentB;
  let uploadedPdfId;
  const originalGeminiKey = env.ai.geminiApiKey;

  before(async () => {
    env.ai.geminiApiKey = '';
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    agentA = await registerAndLoginAgent('owner@clarivo.ai', 'Owner User');
    agentB = await registerAndLoginAgent('other@clarivo.ai', 'Other User');
  });

  after(async () => {
    env.ai.geminiApiKey = originalGeminiKey;
    // Clean up any test files created in private_storage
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

  it('1. Uploads a valid PDF without exposing storagePath or marking Verified', async () => {
    const headers = await getCsrfHeaders(agentA);
    const pdfBuf = buildMinimalPdf('Official Payment Receipt Amount 500 Paid');

    const res = await agentA
      .post('/api/evidence/upload')
      .set(headers)
      .field('title', 'Vendor Payment Receipt')
      .field('description', 'Q4 invoice receipt')
      .field('category', 'Payment Proofs')
      .attach('files', pdfBuf, {
        filename: 'receipt.pdf',
        contentType: 'application/pdf',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.evidence.status, 'Processing');
    assert.equal(res.body.data.evidence.files[0].storagePath, undefined);
    assert.ok(res.body.data.evidence.primaryHash);

    uploadedPdfId = res.body.data.evidence._id;
  });

  it('2. Uploads a valid PNG image', async () => {
    const headers = await getCsrfHeaders(agentA);

    const res = await agentA
      .post('/api/evidence/upload')
      .set(headers)
      .field('title', 'Screenshot Proof')
      .field('category', 'Other Supporting Evidence')
      .attach('files', MINIMAL_PNG, {
        filename: 'proof.png',
        contentType: 'image/png',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.evidence.files[0].mimeType, 'image/png');
  });

  it('3. Rejects unsupported file types with 400', async () => {
    const headers = await getCsrfHeaders(agentA);

    const res = await agentA
      .post('/api/evidence/upload')
      .set(headers)
      .field('title', 'Invalid Text File')
      .field('category', 'News and Information')
      .attach('files', Buffer.from('plain text'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('4. Rejects oversized files (>10 MB) with 400', async () => {
    const headers = await getCsrfHeaders(agentA);
    const oversized = Buffer.alloc(10 * 1024 * 1024 + 1024, 0x25);

    const res = await agentA
      .post('/api/evidence/upload')
      .set(headers)
      .field('title', 'Oversized PDF')
      .field('category', 'Payment Proofs')
      .attach('files', oversized, {
        filename: 'huge.pdf',
        contentType: 'application/pdf',
      });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('5. Detects duplicate file submissions via SHA-256 hash', async () => {
    const headers = await getCsrfHeaders(agentA);
    const pdfBuf = buildMinimalPdf('Official Payment Receipt Amount 500 Paid');

    const res = await agentA
      .post('/api/evidence/upload')
      .set(headers)
      .field('title', 'Duplicate Receipt Submission')
      .field('category', 'Payment Proofs')
      .attach('files', pdfBuf, {
        filename: 'receipt-copy.pdf',
        contentType: 'application/pdf',
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.duplicateDetected, true);
    assert.equal(res.body.data.evidence.isDuplicate, true);
  });

  it('6. Prevents unauthorized and cross-user access to private evidence', async () => {
    const unauth = await request(app).get('/api/evidence');
    assert.equal(unauth.status, 401);

    const otherView = await agentB.get(`/api/evidence/${uploadedPdfId}`);
    assert.equal(otherView.status, 404);

    const otherFile = await agentB.get(
      `/api/evidence/${uploadedPdfId}/files/0`
    );
    assert.equal(otherFile.status, 404);

    const headersB = await getCsrfHeaders(agentB);
    const otherDelete = await agentB
      .delete(`/api/evidence/${uploadedPdfId}`)
      .set(headersB);
    assert.equal(otherDelete.status, 404);
  });

  it('7. Runs verification pipeline on a unique clean PDF and returns structured VerificationResult', async () => {
    const headers = await getCsrfHeaders(agentA);
    const uniquePdf = buildMinimalPdf('Unique Payment Receipt Amount 990 Paid Invoice 8821');

    const uploadUnique = await agentA
      .post('/api/evidence/upload')
      .set(headers)
      .field('title', 'Unique Clean Receipt')
      .field('category', 'Payment Proofs')
      .attach('files', uniquePdf, {
        filename: 'unique-receipt.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(uploadUnique.status, 201);
    const uniqueId = uploadUnique.body.data.evidence._id;

    const verifyRes = await agentA
      .post(`/api/evidence/${uniqueId}/verify`)
      .set(headers);

    assert.equal(verifyRes.status, 200);
    assert.deepEqual(verifyRes.body.data.result.issuesDetected, []);
    assert.equal(verifyRes.body.data.result.status, 'AI Analysis Unavailable');
    assert.equal(verifyRes.body.data.result.confidenceScore, null);
    assert.ok(verifyRes.body.data.result.checksPerformed.length >= 4);

    const resultRes = await agentA.get(`/api/evidence/${uniqueId}/result`);
    assert.equal(resultRes.status, 200);
    assert.equal(resultRes.body.data.result.evidenceId, uniqueId);

    // Owner can stream private file
    const fileRes = await agentA.get(`/api/evidence/${uniqueId}/files/0`);
    assert.equal(fileRes.status, 200);
  });

  it('8. Flags spoofed/corrupted file signature as Suspicious and handles missing disk file as Failed', async () => {
    const headers = await getCsrfHeaders(agentA);

    // Spoofed PDF bytes
    const uploadRes = await agentA
      .post('/api/evidence/upload')
      .set(headers)
      .field('title', 'Spoofed PDF')
      .field('category', 'Educational Certificates')
      .attach('files', Buffer.from('NOT_A_REAL_PDF'), {
        filename: 'fake.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(uploadRes.status, 201);
    const spoofedId = uploadRes.body.data.evidence._id;

    const verifySpoofed = await agentA
      .post(`/api/evidence/${spoofedId}/verify`)
      .set(headers);
    assert.equal(verifySpoofed.status, 200);
    assert.equal(verifySpoofed.body.data.result.status, 'Suspicious');

    // Simulate missing file on disk -> Failed status without crash
    const evWithPath = await Evidence.findById(spoofedId).select(
      '+files.storagePath'
    );
    fs.unlinkSync(evWithPath.files[0].storagePath);

    const verifyMissing = await agentA
      .post(`/api/evidence/${spoofedId}/verify`)
      .set(headers);
    assert.equal(verifyMissing.status, 200);
    assert.equal(verifyMissing.body.data.result.status, 'Failed');
  });

  it('9 & 10. Lists evidence history, syncs dashboard overview, and deletes owner evidence', async () => {
    const historyRes = await agentA.get('/api/evidence');
    assert.equal(historyRes.status, 200);
    assert.ok(historyRes.body.data.evidence.length >= 3);

    const overviewRes = await agentA.get('/api/dashboard/overview');
    assert.equal(overviewRes.status, 200);
    assert.ok(overviewRes.body.data.totalFilesAnalyzed >= 3);

    const headers = await getCsrfHeaders(agentA);
    const delRes = await agentA
      .delete(`/api/evidence/${uploadedPdfId}`)
      .set(headers);
    assert.equal(delRes.status, 200);

    const afterDel = await agentA.get(`/api/evidence/${uploadedPdfId}`);
    assert.equal(afterDel.status, 404);
    assert.equal(
      await VerificationResult.findOne({ evidenceId: uploadedPdfId }),
      null
    );
  });
});
