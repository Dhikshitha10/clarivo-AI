import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { scoreEvidenceItem } from '../services/trustScoreService.js';

describe('CLARIVO Dynamic Trust Score Engine Unit Tests', () => {
  const basePassedChecks = [
    { name: 'Duplicate Document Detection', status: 'passed', detail: 'ok' },
    { name: 'File Signature (doc.pdf)', status: 'passed', detail: 'ok' },
    { name: 'PDF Metadata Inspection (doc.pdf)', status: 'passed', detail: 'ok' },
    { name: 'PDF Text Extraction (doc.pdf)', status: 'passed', detail: 'ok' },
    { name: 'Text Consistency & Date Validation', status: 'passed', detail: 'ok' },
    { name: 'Evidence Completeness Check', status: 'passed', detail: 'ok' },
  ];

  it('1. Produces distinct scores for different findings (not fixed category scores)', () => {
    const richItem = {
      category: 'Payment Proofs',
      status: 'AI Analysis Unavailable',
      verificationResultId: {
        checksPerformed: basePassedChecks,
        extractedTextPreview: 'x'.repeat(320),
        aiAnalysis: { status: 'unavailable' },
      },
    };

    const weakItem = {
      category: 'Payment Proofs',
      status: 'AI Analysis Unavailable',
      verificationResultId: {
        checksPerformed: [
          ...basePassedChecks.slice(0, 4),
          { name: 'Evidence Completeness Check', status: 'warning', detail: 'minimal' },
        ],
        extractedTextPreview: 'short text',
        aiAnalysis: { status: 'unavailable' },
      },
    };

    const richScore = scoreEvidenceItem(richItem);
    const weakScore = scoreEvidenceItem(weakItem);

    assert.notEqual(richScore, 51);
    assert.notEqual(richScore, weakScore);
    assert.ok(richScore > weakScore);
    assert.ok(richScore <= 60);
  });

  it('2. Differentiates LOW RISK, NEEDS REVIEW, and HIGH RISK AI classifications', () => {
    const lowRisk = scoreEvidenceItem({
      category: 'Internship Certificates',
      status: 'AI Analysis Completed',
      verificationResultId: {
        checksPerformed: basePassedChecks,
        extractedTextPreview: 'x'.repeat(320),
        aiAnalysis: {
          status: 'completed',
          riskClassification: 'LOW RISK',
          confidenceScore: 90,
          extractedInfo: {
            organizationName: 'Acme Tech',
            holderName: 'Jane Doe',
            issueDate: '22-12-2026',
            referenceNumber: 'INT-101',
            authorizedSignatory: 'Director',
          },
          authenticityIndicators: ['All fields present'],
          missingInformation: [],
          inconsistencies: [],
          positiveObservations: ['All fields present'],
        },
      },
    });

    const needsReview = scoreEvidenceItem({
      category: 'Internship Certificates',
      status: 'Inconclusive',
      verificationResultId: {
        checksPerformed: basePassedChecks,
        extractedTextPreview: 'x'.repeat(200),
        aiAnalysis: {
          status: 'completed',
          riskClassification: 'NEEDS REVIEW',
          confidence: 65,
          missingInformation: ['Issue date missing', 'Signatory missing'],
          inconsistencies: ['Date mismatch'],
          positiveObservations: ['Org present'],
        },
      },
    });

    const highRisk = scoreEvidenceItem({
      category: 'Internship Certificates',
      status: 'Suspicious',
      verificationResultId: {
        checksPerformed: basePassedChecks,
        extractedTextPreview: 'x'.repeat(200),
        aiAnalysis: {
          status: 'completed',
          riskClassification: 'HIGH RISK',
          confidence: 85,
          missingInformation: [],
          inconsistencies: ['Contradictory dates'],
          positiveObservations: [],
        },
      },
    });

    assert.ok(lowRisk >= 85 && lowRisk <= 98);
    assert.ok(needsReview < lowRisk);
    assert.ok(highRisk <= 25);
  });

  it('3. Handles historical Pending Manual Review records safely and consistently', () => {
    const historical = {
      category: 'Educational Certificates',
      status: 'Pending Manual Review',
      verificationResultId: {
        checksPerformed: basePassedChecks.slice(0, 4),
        extractedTextPreview: 'University Degree Certificate 2026',
        aiAnalysis: { status: 'unavailable' },
      },
    };

    const scoreRun1 = scoreEvidenceItem(historical);
    const scoreRun2 = scoreEvidenceItem(historical);
    assert.equal(scoreRun1, scoreRun2);
    assert.ok(scoreRun1 > 0 && scoreRun1 <= 60);
  });

  it('4. Caps Failed evidence at <= 15', () => {
    const failedScore = scoreEvidenceItem({
      category: 'Payment Proofs',
      status: 'Failed',
      verificationResultId: {
        checksPerformed: [
          { name: 'PDF Parsing', status: 'failed', detail: 'corrupted' },
        ],
        extractedTextPreview: '',
        aiAnalysis: { status: 'unavailable' },
      },
    });
    assert.ok(failedScore <= 15);
  });
});
