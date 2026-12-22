import Evidence from '../models/Evidence.js';
import TrustScore from '../models/TrustScore.js';
import TrustScoreHistory from '../models/TrustScoreHistory.js';
import VerificationResult from '../models/VerificationResult.js';

export const mapScoreToTrustLevel = (score, hasSufficientEvidence) => {
  if (!hasSufficientEvidence) return 'Insufficient Evidence';
  if (score <= 29) return 'Very Low';
  if (score <= 49) return 'Low';
  if (score <= 69) return 'Moderate';
  if (score <= 84) return 'High';
  return 'Very High';
};

/**
 * Computes a transparent, finding-driven Individual Evidence Trust Score (0-98)
 * and a detailed breakdown from actual verification findings.
 * Never uses fixed category scores, never defaults to 100, and never double-penalizes.
 */
export const computeEvidenceScoreDetails = (item) => {
  const vr = item.verificationResultId || item.result || {};
  const checks = Array.isArray(vr.checksPerformed) ? vr.checksPerformed : [];
  const ai = vr.aiAnalysis || {};

  const positiveFindings = [];
  const negativeFindings = [];
  const missingFindings = [];

  // 1. Deterministic Verification Contribution (0..35)
  const deterministicChecks = checks.filter(
    (c) => !String(c.name || '').toLowerCase().includes('ai ')
  );
  const evaluatedChecks = deterministicChecks.filter(
    (c) => c.status !== 'skipped'
  );
  const passedChecks = evaluatedChecks.filter((c) => c.status === 'passed');
  const warningChecks = evaluatedChecks.filter((c) => c.status === 'warning');
  const failedChecks = evaluatedChecks.filter((c) => c.status === 'failed');

  for (const c of passedChecks) {
    positiveFindings.push(`${c.name}: passed`);
  }
  for (const c of warningChecks) {
    negativeFindings.push(`${c.name}: ${c.detail}`);
  }
  for (const c of failedChecks) {
    negativeFindings.push(`${c.name} failed: ${c.detail}`);
  }

  let deterministicContribution = 0;
  if (evaluatedChecks.length > 0) {
    deterministicContribution =
      (passedChecks.length / evaluatedChecks.length) * 35 -
      warningChecks.length * 4 -
      failedChecks.length * 14;
  } else if (item.status === 'Verified') {
    deterministicContribution = 30;
    positiveFindings.push('Administrative verification approved');
  }
  deterministicContribution = Math.max(
    0,
    Math.min(35, Math.round(deterministicContribution))
  );

  // 2. Content Extraction & Completeness Contribution (0..25)
  const textLen = String(vr.extractedTextPreview || '').trim().length;
  let textPoints = 1;
  if (textLen >= 300) {
    textPoints = 12;
    positiveFindings.push(`Rich text extracted (${textLen}+ chars)`);
  } else if (textLen >= 120) {
    textPoints = 9;
    positiveFindings.push(`Readable text extracted (${textLen} chars)`);
  } else if (textLen >= 30) {
    textPoints = 5;
  } else {
    missingFindings.push('Minimal or no readable text extracted');
  }

  const info = ai.extractedInfo || {};
  const structuralFields = [
    { key: 'organizationName', label: 'Organization / issuer' },
    { key: 'holderName', label: 'Holder / recipient name' },
    { key: 'issueDate', label: 'Issue date' },
    { key: 'referenceNumber', label: 'Reference / certificate number' },
    { key: 'authorizedSignatory', label: 'Authorized signatory' },
  ];

  let fieldPoints = 0;
  if (ai.status === 'completed') {
    let presentCount = 0;
    for (const f of structuralFields) {
      if (info[f.key] || (f.key === 'organizationName' && info.organization)) {
        presentCount += 1;
      } else {
        missingFindings.push(`${f.label} not detected`);
      }
    }
    fieldPoints = Math.round((presentCount / structuralFields.length) * 13);
    if (presentCount > 0) {
      positiveFindings.push(
        `${presentCount}/${structuralFields.length} core document identity fields extracted`
      );
    }
  } else {
    const completenessCheck = deterministicChecks.find((c) =>
      String(c.name || '').toLowerCase().includes('completeness')
    );
    if (completenessCheck?.status === 'passed') {
      fieldPoints = 8;
    } else if (item.status === 'Verified') {
      fieldPoints = 10;
    } else {
      fieldPoints = 3;
    }
  }

  if (Array.isArray(ai.missingInformation)) {
    for (const m of ai.missingInformation) {
      if (!missingFindings.includes(m)) missingFindings.push(m);
    }
  }

  const completenessContribution = Math.max(
    0,
    Math.min(25, Math.round(textPoints + fieldPoints))
  );

  // 3. AI Analysis Contribution (0..40; 0 when unavailable or failed)
  let aiContribution = 0;
  let aiPenalty = 0;

  if (ai.status === 'completed') {
    const conf =
      typeof ai.confidenceScore === 'number'
        ? Math.max(0, Math.min(100, ai.confidenceScore))
        : 70;

    const authCount = Array.isArray(ai.authenticityIndicators)
      ? ai.authenticityIndicators.length
      : Array.isArray(ai.positiveObservations)
        ? ai.positiveObservations.length
        : 0;
    const missingCount = Array.isArray(ai.missingInformation)
      ? ai.missingInformation.length
      : 0;
    const inconsistencyCount = Array.isArray(ai.inconsistencies)
      ? ai.inconsistencies.length
      : 0;

    if (ai.riskClassification === 'LOW RISK') {
      aiContribution = 28 + Math.round((12 * conf) / 100);
      positiveFindings.push(`AI risk classification: LOW RISK (${conf}% confidence)`);
    } else if (ai.riskClassification === 'NEEDS REVIEW') {
      aiContribution =
        18 +
        Math.min(6, authCount * 2) -
        Math.min(8, missingCount * 2) -
        Math.min(10, inconsistencyCount * 4);
      if (inconsistencyCount > 0) {
        for (const inc of ai.inconsistencies) {
          negativeFindings.push(`Inconsistency: ${inc}`);
        }
      }
    } else if (ai.riskClassification === 'HIGH RISK') {
      aiContribution = 0;
      aiPenalty = 20;
      for (const susp of ai.suspiciousIndicators || []) {
        negativeFindings.push(`AI suspicious indicator: ${susp}`);
      }
    }
  } else if (item.status === 'Verified') {
    aiContribution = 34;
  } else if (ai.status === 'failed') {
    negativeFindings.push(
      ai.errorMessage || 'AI analysis failed; scored on deterministic checks only'
    );
  }

  aiContribution = Math.max(0, Math.min(40, Math.round(aiContribution)));

  let rawScore =
    deterministicContribution +
    completenessContribution +
    aiContribution -
    aiPenalty;

  // 4. Risk & Status Safety Caps
  if (item.status === 'Failed') {
    rawScore = Math.min(15, rawScore);
  } else if (item.status === 'Suspicious') {
    rawScore = Math.min(25, rawScore);
  } else if (
    item.status === 'AI Analysis Unavailable' ||
    item.status === 'Pending Manual Review'
  ) {
    rawScore = Math.min(60, rawScore);
  } else if (item.status === 'Inconclusive') {
    rawScore = Math.min(72, rawScore);
  } else {
    rawScore = Math.min(98, rawScore);
  }

  const score = Math.max(0, Math.min(98, Math.round(rawScore)));

  return {
    score,
    scoreBreakdown: {
      deterministicContribution,
      completenessContribution,
      aiContribution,
      positiveFindings: positiveFindings.slice(0, 8),
      negativeFindings: negativeFindings.slice(0, 8),
      missingFindings: missingFindings.slice(0, 8),
      summary: `Deterministic (${deterministicContribution}/35) + Content & Completeness (${completenessContribution}/25) + AI Analysis (${aiContribution}/40)${
        aiPenalty > 0 ? ` - Risk Penalty (${aiPenalty})` : ''
      } = ${score}/100`,
    },
  };
};

export const scoreEvidenceItem = (item) =>
  computeEvidenceScoreDetails(item).score;

/**
 * Computes an explainable, evidence-based Overall Account Trust Score (0-98)
 * from all eligible (non-duplicate, evaluated) Evidence records.
 */
export const recalculateTrustScore = async (
  userId,
  reason = 'Verification state updated'
) => {
  const allEvidence = await Evidence.find({ userId })
    .populate('verificationResultId')
    .sort({ createdAt: -1 });

  const previousDoc = await TrustScore.findOne({ userId });
  const previousScore = previousDoc ? previousDoc.score : null;

  const evidenceCount = allEvidence.length;
  const duplicateItems = allEvidence.filter((e) => e.isDuplicate);
  const uniqueItems = allEvidence.filter((e) => !e.isDuplicate);

  const verifiedItems = uniqueItems.filter(
    (e) => e.status === 'Verified' || e.status === 'AI Analysis Completed'
  );
  const suspiciousItems = uniqueItems.filter((e) => e.status === 'Suspicious');
  const inconclusiveItems = uniqueItems.filter(
    (e) => e.status === 'Inconclusive'
  );
  const unavailableOrPendingItems = uniqueItems.filter(
    (e) =>
      e.status === 'AI Analysis Unavailable' ||
      e.status === 'Pending Manual Review' ||
      e.status === 'Processing'
  );
  const failedItems = uniqueItems.filter((e) => e.status === 'Failed');

  const evaluatedUnique = uniqueItems.filter((e) => e.status !== 'Processing');
  const hasSufficientEvidence = evaluatedUnique.length > 0;

  let finalScore = 0;
  const breakdown = [];
  let explanation = '';

  if (!hasSufficientEvidence) {
    finalScore = 0;
    explanation =
      duplicateItems.length > 0
        ? 'Only duplicate evidence submissions were found. Unique, verified evidence is required to calculate a meaningful trust score.'
        : 'Insufficient evidence submitted. Upload and analyze at least one unique evidence item to compute a trust score.';
    breakdown.push({
      label: 'Insufficient Evidence',
      impact: '0',
      detail: 'No unique evaluated evidence records are available yet.',
    });
  } else {
    const itemScores = [];
    for (const item of evaluatedUnique) {
      const details = computeEvidenceScoreDetails(item);
      if (item.verificationResultId?._id) {
        await VerificationResult.updateOne(
          { _id: item.verificationResultId._id },
          {
            $set: {
              individualScore: details.score,
              scoreBreakdown: details.scoreBreakdown,
            },
          }
        );
      }
      itemScores.push({
        title: item.title,
        category: item.category,
        status: item.status,
        score: details.score,
      });
    }

    const totalPoints = itemScores.reduce((acc, s) => acc + s.score, 0);
    finalScore = Math.max(
      0,
      Math.min(98, Math.round(totalPoints / evaluatedUnique.length))
    );

    if (verifiedItems.length > 0) {
      breakdown.push({
        label: 'AI Completed / Verified',
        impact: `${verifiedItems.length} item(s)`,
        detail: `${verifiedItems.length} unique item(s) passed deterministic checks and AI/admin evaluation.`,
      });
    }
    if (inconclusiveItems.length > 0) {
      breakdown.push({
        label: 'Inconclusive Evidence',
        impact: `${inconclusiveItems.length} item(s)`,
        detail: `${inconclusiveItems.length} item(s) had missing details, NEEDS REVIEW AI classification, or minimal extractable text.`,
      });
    }
    if (unavailableOrPendingItems.length > 0) {
      breakdown.push({
        label: 'Provisional (AI Unavailable)',
        impact: `${unavailableOrPendingItems.length} item(s)`,
        detail: `${unavailableOrPendingItems.length} item(s) were scored on deterministic technical checks only (capped below AI-verified scores).`,
      });
    }
    if (suspiciousItems.length > 0) {
      breakdown.push({
        label: 'Suspicious Evidence Cap',
        impact: `${suspiciousItems.length} item(s) capped ≤ 25`,
        detail: `${suspiciousItems.length} suspicious item(s) were capped at ≤ 25/100 due to detected anomalies or HIGH RISK findings.`,
      });
    }
    if (failedItems.length > 0) {
      breakdown.push({
        label: 'Failed Checks',
        impact: `${failedItems.length} item(s)`,
        detail: `${failedItems.length} item(s) failed technical processing and could not contribute positively.`,
      });
    }
    if (duplicateItems.length > 0) {
      breakdown.push({
        label: 'Duplicate Prevention',
        impact: '0 pts (excluded)',
        detail: `${duplicateItems.length} duplicate submission(s) were excluded from positive scoring.`,
      });
    }

    const scoreSummaryList = itemScores
      .slice(0, 4)
      .map((s) => `${s.title}: ${s.score}/100`)
      .join('; ');

    explanation = `Account score averaged across ${evaluatedUnique.length} unique evaluated evidence item(s) [${scoreSummaryList}]. ${
      duplicateItems.length > 0
        ? `${duplicateItems.length} duplicate file(s) were excluded from positive scoring. `
        : ''
    }This score is an internal evidence-based indicator, not a legal identity verification or guarantee of authenticity.`;
  }

  const trustLevel = mapScoreToTrustLevel(finalScore, hasSufficientEvidence);
  const now = new Date();

  const updated = await TrustScore.findOneAndUpdate(
    { userId },
    {
      userId,
      score: finalScore,
      hasSufficientEvidence,
      trustLevel,
      evidenceCount,
      uniqueEvidenceCount: uniqueItems.length,
      verifiedCount: verifiedItems.length,
      suspiciousCount: suspiciousItems.length,
      inconclusiveCount: inconclusiveItems.length,
      pendingCount: unavailableOrPendingItems.length,
      failedCount: failedItems.length,
      duplicateCount: duplicateItems.length,
      breakdown,
      explanation,
      lastCalculatedAt: now,
    },
    { upsert: true, new: true }
  );

  const shouldLogHistory =
    !previousDoc ||
    previousDoc.score !== finalScore ||
    previousDoc.evidenceCount !== evidenceCount ||
    previousDoc.trustLevel !== trustLevel;

  if (shouldLogHistory) {
    await TrustScoreHistory.create({
      userId,
      score: finalScore,
      previousScore,
      trustLevel,
      reason,
      evidenceCount,
    });
  }

  return updated;
};

export const getTrustScoreForUser = async (userId) => {
  const existing = await TrustScore.findOne({ userId });
  if (existing) return existing;
  return recalculateTrustScore(userId, 'Initial trust score evaluation');
};

export const getTrustScoreHistoryForUser = async (userId, limit = 20) => {
  return TrustScoreHistory.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit);
};
