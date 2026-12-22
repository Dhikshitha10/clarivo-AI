import fs from 'fs';
import crypto from 'crypto';
import exifr from 'exifr';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import Tesseract from 'tesseract.js';
import Evidence from '../models/Evidence.js';
import VerificationResult from '../models/VerificationResult.js';
import {
  getCurrentDateInTimezone,
  runAiEvidenceAnalysis,
} from './aiProviderService.js';
import {
  computeEvidenceScoreDetails,
  recalculateTrustScore,
} from './trustScoreService.js';

const EDITING_SOFTWARE_PATTERNS = [
  'photoshop',
  'canva',
  'illustrator',
  'gimp',
  'picsart',
  'snapseed',
  'ilovepdf',
  'sejda',
  'smallpdf',
  'pdf24',
  'coreldraw',
  'figma',
];

const PLACEHOLDER_PATTERNS = [
  'lorem ipsum',
  'sample document',
  'specimen',
  'for testing only',
  'not valid',
  'template only',
  'dummy text',
];

const CATEGORY_KEYWORDS = {
  'News and Information': ['source', 'report', 'date', 'published', 'news'],
  'Internship Certificates': [
    'intern',
    'internship',
    'certificate',
    'completed',
    'duration',
  ],
  'Payment Proofs': [
    'amount',
    'payment',
    'transaction',
    'receipt',
    'paid',
    'total',
    'invoice',
    'utr',
    'ref',
  ],
  'Educational Certificates': [
    'university',
    'college',
    'degree',
    'certificate',
    'grade',
    'graduated',
    'diploma',
  ],
  'Identity and Professional Documents': [
    'name',
    'id',
    'issued',
    'valid',
    'authority',
    'license',
  ],
  'Other Supporting Evidence': [],
};

/**
 * Computes SHA-256 hash of a file on disk.
 */
export const computeFileSha256 = (filePath) => {
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
};

/**
 * Verifies file magic bytes match the declared MIME type.
 */
const verifyMagicBytes = (buffer, mimeType) => {
  if (!buffer || buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  return false;
};

/**
 * Runs OCR on an image buffer with a bounded timeout so offline/slow environments fail gracefully.
 */
const extractImageOcrWithTimeout = async (buffer, timeoutMs = 12000) => {
  let timer;
  try {
    const ocrPromise = Tesseract.recognize(buffer, 'eng', {
      logger: () => {},
    });
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('OCR timeout exceeded')), timeoutMs);
    });
    const result = await Promise.race([ocrPromise, timeoutPromise]);
    return {
      ok: true,
      text: (result?.data?.text || '').trim(),
      confidence:
        typeof result?.data?.confidence === 'number'
          ? Math.round(result.data.confidence)
          : null,
    };
  } catch (error) {
    return {
      ok: false,
      text: '',
      error: error.message,
    };
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Validates dates in document text against the current calendar date in Asia/Kolkata.
 * Same-day and past dates are never flagged as future dates.
 */
export const validateDocumentDates = (
  text,
  now = new Date(),
  timeZone = 'Asia/Kolkata'
) => {
  const current = getCurrentDateInTimezone(now, timeZone);
  const todayNumeric =
    current.year * 10000 + current.month * 100 + current.day;
  const issues = [];
  const seen = new Set();

  const pushUnique = (msg) => {
    if (!seen.has(msg)) {
      seen.add(msg);
      issues.push({ severity: 'medium', message: msg });
    }
  };

  const str = String(text || '');

  // YYYY-MM-DD or YYYY/MM/DD
  const isoRegex = /\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/g;
  let match;
  while ((match = isoRegex.exec(str)) !== null) {
    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    const val = y * 10000 + m * 100 + d;
    if (val > todayNumeric) {
      pushUnique(`Document text references a future date (${match[0]}).`);
    }
  }

  // DD-MM-YYYY or DD/MM/YYYY
  const dmyRegex = /\b(0?[1-9]|[12]\d|3[01])[-/](0?[1-9]|1[0-2])[-/](20\d{2})\b/g;
  while ((match = dmyRegex.exec(str)) !== null) {
    const d = Number(match[1]);
    const m = Number(match[2]);
    const y = Number(match[3]);
    const val = y * 10000 + m * 100 + d;
    if (val > todayNumeric) {
      pushUnique(`Document text references a future date (${match[0]}).`);
    }
  }

  // Standalone future years strictly greater than current year
  if (issues.length === 0) {
    const yearMatches = str.match(/\b(20\d{2})\b/g) || [];
    const futureYear = yearMatches.find((y) => Number(y) > current.year);
    if (futureYear) {
      pushUnique(`Document text references a future year (${futureYear}).`);
    }
  }

  return issues;
};

/**
 * Checks extracted text for future dates or suspicious placeholder phrases.
 */
const inspectTextSignals = (text, category) => {
  const lower = (text || '').toLowerCase();
  const issues = [];

  const matchedPlaceholder = PLACEHOLDER_PATTERNS.find((p) =>
    lower.includes(p)
  );
  if (matchedPlaceholder) {
    issues.push({
      severity: 'high',
      message: `Placeholder or template wording detected ("${matchedPlaceholder}").`,
    });
  }

  issues.push(...validateDocumentDates(text));

  // Category completeness keywords
  const expected = CATEGORY_KEYWORDS[category] || [];
  let completenessMatched = 0;
  for (const kw of expected) {
    if (lower.includes(kw)) completenessMatched += 1;
  }

  return {
    issues,
    completenessMatched,
    expectedCount: expected.length,
  };
};

/**
 * Executes the full deterministic + optional modular AI verification pipeline for an Evidence record.
 */
export const verifyEvidenceById = async (evidenceId, userId) => {
  const evidence = await Evidence.findOne({ _id: evidenceId, userId }).select(
    '+files.storagePath'
  );
  if (!evidence) {
    return null;
  }

  evidence.status = 'Processing';
  await evidence.save();

  const checksPerformed = [];
  const issuesDetected = [];
  const metadataSummary = { files: [] };
  const visualAttachments = [];
  let combinedText = '';

  try {
    // 1. Duplicate hash check across prior Evidence records
    const priorDuplicate = await Evidence.findOne({
      _id: { $ne: evidence._id },
      'files.sha256Hash': { $in: evidence.files.map((f) => f.sha256Hash) },
    }).select('_id title createdAt userId');

    if (priorDuplicate) {
      evidence.isDuplicate = true;
      evidence.duplicateOf = priorDuplicate._id;
      checksPerformed.push({
        name: 'Duplicate Document Detection',
        status: 'warning',
        detail: `Exact SHA-256 file hash matches an earlier submission ("${priorDuplicate.title}").`,
      });
      issuesDetected.push({
        severity: 'medium',
        message:
          'This file is an exact cryptographic duplicate of a previously submitted document.',
      });
    } else {
      checksPerformed.push({
        name: 'Duplicate Document Detection',
        status: 'passed',
        detail: 'No prior submissions share this SHA-256 file hash.',
      });
    }

    // 2. Per-file signature, metadata, and text/OCR inspection
    for (const file of evidence.files) {
      if (!fs.existsSync(file.storagePath)) {
        throw new Error(`Stored evidence file missing: ${file.originalName}`);
      }

      const buffer = fs.readFileSync(file.storagePath);
      const signatureValid = verifyMagicBytes(buffer, file.mimeType);

      if (!signatureValid) {
        checksPerformed.push({
          name: `File Signature (${file.originalName})`,
          status: 'failed',
          detail: `File header bytes do not match declared MIME type (${file.mimeType}).`,
        });
        issuesDetected.push({
          severity: 'high',
          message: `${file.originalName} failed magic-byte signature validation (possible spoofed extension).`,
        });
        continue;
      }

      checksPerformed.push({
        name: `File Signature (${file.originalName})`,
        status: 'passed',
        detail: `Verified binary signature matches ${file.mimeType}.`,
      });

      // Attach up to 2 files (<= 4 MB each) for multimodal AI inspection when configured
      if (visualAttachments.length < 2 && buffer.length <= 4 * 1024 * 1024) {
        visualAttachments.push({
          mimeType: file.mimeType,
          base64Data: buffer.toString('base64'),
        });
      }

      if (file.mimeType === 'application/pdf') {
        try {
          const pdfData = await pdfParse(new Uint8Array(buffer));
          const text = (pdfData.text || '').trim();
          combinedText += `\n${text}`;

          const info = pdfData.info || {};
          metadataSummary.files.push({
            name: file.originalName,
            type: 'PDF',
            pages: pdfData.numpages,
            creator: info.Creator || null,
            producer: info.Producer || null,
            creationDate: info.CreationDate || null,
            modDate: info.ModDate || null,
            extractedCharacters: text.length,
          });

          const producerString = `${info.Creator || ''} ${info.Producer || ''}`.toLowerCase();
          const editorMatch = EDITING_SOFTWARE_PATTERNS.find((sw) =>
            producerString.includes(sw)
          );

          if (editorMatch) {
            checksPerformed.push({
              name: `PDF Metadata Inspection (${file.originalName})`,
              status: 'warning',
              detail: `PDF metadata references editing tool "${editorMatch}" (Creator: ${info.Creator || 'N/A'}, Producer: ${info.Producer || 'N/A'}).`,
            });
            issuesDetected.push({
              severity: 'medium',
              message: `${file.originalName} metadata indicates creation or modification with "${editorMatch}".`,
            });
          } else {
            checksPerformed.push({
              name: `PDF Metadata Inspection (${file.originalName})`,
              status: 'passed',
              detail: `Extracted ${pdfData.numpages} page(s); Producer: ${info.Producer || 'Not specified'}.`,
            });
          }

          if (text.length < 25) {
            checksPerformed.push({
              name: `PDF Text Extraction (${file.originalName})`,
              status: 'warning',
              detail:
                'Minimal or no selectable text found (document may be a scanned image PDF).',
            });
          } else {
            checksPerformed.push({
              name: `PDF Text Extraction (${file.originalName})`,
              status: 'passed',
              detail: `Extracted ${text.length} characters of text.`,
            });
          }
        } catch (pdfErr) {
          checksPerformed.push({
            name: `PDF Parsing (${file.originalName})`,
            status: 'failed',
            detail: `Unable to parse PDF structure: ${pdfErr.message}`,
          });
          issuesDetected.push({
            severity: 'high',
            message: `${file.originalName} could not be parsed as a valid PDF.`,
          });
        }
      } else {
        // Image metadata via exifr
        let exifData = null;
        try {
          exifData = await exifr.parse(buffer);
        } catch {
          exifData = null;
        }

        const software = String(exifData?.Software || '').trim();
        metadataSummary.files.push({
          name: file.originalName,
          type: 'Image',
          make: exifData?.Make || null,
          model: exifData?.Model || null,
          software: software || null,
          dateTimeOriginal: exifData?.DateTimeOriginal || null,
        });

        const swLower = software.toLowerCase();
        const imageEditor = EDITING_SOFTWARE_PATTERNS.find((sw) =>
          swLower.includes(sw)
        );

        if (imageEditor) {
          checksPerformed.push({
            name: `Image Metadata Inspection (${file.originalName})`,
            status: 'warning',
            detail: `EXIF Software tag indicates editing software ("${software}").`,
          });
          issuesDetected.push({
            severity: 'medium',
            message: `${file.originalName} contains image-editing software metadata (${software}).`,
          });
        } else {
          checksPerformed.push({
            name: `Image Metadata Inspection (${file.originalName})`,
            status: 'passed',
            detail: exifData
              ? `EXIF metadata inspected (${exifData.Make || 'No camera make'} / ${software || 'No editor tag'}).`
              : 'No EXIF metadata embedded (common in screenshots or stripped uploads).',
          });
        }

        // Image OCR
        const ocr = await extractImageOcrWithTimeout(buffer);
        if (ocr.ok) {
          combinedText += `\n${ocr.text}`;
          checksPerformed.push({
            name: `Image OCR (${file.originalName})`,
            status: ocr.text.length > 15 ? 'passed' : 'warning',
            detail:
              ocr.text.length > 15
                ? `Extracted ${ocr.text.length} characters via OCR.`
                : 'OCR completed with minimal readable text.',
          });
        } else {
          checksPerformed.push({
            name: `Image OCR (${file.originalName})`,
            status: 'skipped',
            detail: `OCR skipped (${ocr.error}).`,
          });
        }
      }
    }

    // 3. Text consistency, date & completeness checks
    const textInspection = inspectTextSignals(combinedText, evidence.category);
    issuesDetected.push(...textInspection.issues);

    if (combinedText.trim().length > 0) {
      checksPerformed.push({
        name: 'Text Consistency & Date Validation',
        status: textInspection.issues.length > 0 ? 'warning' : 'passed',
        detail:
          textInspection.issues.length > 0
            ? `Detected ${textInspection.issues.length} text/date anomaly signal(s).`
            : 'No placeholder text or future-date anomalies detected.',
      });

      if (textInspection.expectedCount > 0) {
        checksPerformed.push({
          name: 'Evidence Completeness Check',
          status:
            textInspection.completenessMatched > 0 ? 'passed' : 'warning',
          detail: `Matched ${textInspection.completenessMatched}/${textInspection.expectedCount} expected "${evidence.category}" indicators.`,
        });
      }
    } else {
      checksPerformed.push({
        name: 'Text Consistency & Completeness',
        status: 'skipped',
        detail:
          'No extractable text available to evaluate linguistic consistency.',
      });
    }

    // 4. AI Evidence Analysis (Gemini via GEMINI_API_KEY)
    const aiResult = await runAiEvidenceAnalysis({
      title: evidence.title,
      category: evidence.category,
      description: evidence.description,
      extractedText: combinedText,
      metadataSummary,
      visualAttachments,
    });

    if (aiResult.used) {
      checksPerformed.push({
        name: 'AI Evidence Analysis (Gemini)',
        status: aiResult.assessment === 'consistent' ? 'passed' : 'warning',
        detail:
          aiResult.summary ||
          `AI risk classification: ${aiResult.analysis?.riskClassification}.`,
      });
      for (const flag of aiResult.flags) {
        if (!issuesDetected.some((i) => i.message === flag)) {
          issuesDetected.push({ severity: 'medium', message: flag });
        }
      }
    } else {
      checksPerformed.push({
        name: 'AI Evidence Analysis (Gemini)',
        status: aiResult.status === 'failed' ? 'warning' : 'skipped',
        detail: aiResult.reason,
      });
    }

    // 5. Honest Status Determination (never claim 100% authenticity guarantee)
    const hasHighIssue = issuesDetected.some((i) => i.severity === 'high');
    const hasMediumIssue = issuesDetected.some((i) => i.severity === 'medium');
    const hasFailedCheck = checksPerformed.some((c) => c.status === 'failed');

    let finalStatus = 'AI Analysis Unavailable';
    let explanation = '';
    let recommendedAction = '';

    if (hasFailedCheck && issuesDetected.every((i) => i.severity !== 'high')) {
      finalStatus = 'Failed';
      explanation =
        'One or more technical file parsing checks failed. The file may be corrupted or unreadable.';
      recommendedAction =
        'Re-upload a clean, uncorrupted PDF, PNG, or JPEG file and run verification again.';
    } else if (hasHighIssue || hasMediumIssue || aiResult.assessment === 'suspicious') {
      finalStatus = 'Suspicious';
      explanation =
        'Inspection surfaced one or more anomaly signals (such as editing-tool metadata, duplicate hashes, signature mismatches, text/date inconsistencies, or high-risk AI findings). These findings warrant closer scrutiny.';
      recommendedAction =
        'Verify the document directly with the issuing organization or request an original digitally signed source file.';
    } else if (aiResult.used && aiResult.assessment === 'consistent') {
      finalStatus = 'AI Analysis Completed';
      explanation =
        'Deterministic technical checks and Gemini AI document analysis completed with LOW RISK and no anomalies detected. Note: automated analysis evaluates technical integrity and document consistency, not legal issuer authenticity.';
      recommendedAction =
        'Review the extracted details and archive this report. For high-stakes decisions, retain independent issuer confirmation.';
    } else if (aiResult.used && aiResult.assessment === 'inconclusive') {
      finalStatus = 'Inconclusive';
      explanation =
        'Gemini AI document analysis completed with a NEEDS REVIEW classification due to missing information, formatting uncertainty, or unverified details.';
      recommendedAction =
        'Review the missing information and inconsistencies listed below and confirm key details with the issuing authority.';
    } else if (combinedText.trim().length < 20) {
      finalStatus = 'Inconclusive';
      explanation =
        'File integrity checks passed, but insufficient text was extracted to evaluate document consistency and AI analysis could not be completed.';
      recommendedAction =
        'Upload a clearer high-resolution document or selectable-text PDF and re-run verification.';
    } else {
      finalStatus = 'AI Analysis Unavailable';
      explanation =
        aiResult.status === 'failed'
          ? `Deterministic technical integrity, metadata, and text consistency checks passed without anomalies, but ${aiResult.reason} This is a provisional technical assessment only.`
          : 'Deterministic technical integrity, metadata, and text consistency checks passed without anomalies. AI provider is not configured. This is a provisional technical assessment only.';
      recommendedAction =
        aiResult.status === 'failed'
          ? 'Retry verification shortly once the AI provider recovers.'
          : 'Configure GEMINI_API_KEY on the server and re-run analysis to obtain an AI-assisted document evaluation.';
    }

    const aiAnalysisPayload = aiResult.used
      ? aiResult.analysis
      : {
          status: aiResult.status || 'unavailable',
          provider: aiResult.provider || 'gemini',
          model: aiResult.model || '',
          riskClassification: null,
          confidenceScore: null,
          documentType: null,
          extractedInfo: {
            organizationName: null,
            organization: null,
            holderName: null,
            documentTitle: null,
            details: null,
            duration: null,
            issueDate: null,
            expiryDate: null,
            referenceNumber: null,
            authorizedSignatory: null,
          },
          authenticityIndicators: [],
          positiveObservations: [],
          missingInformation: [],
          inconsistencies: [],
          suspiciousIndicators: [],
          unverifiedClaims: [],
          externalChecksNotPerformed: [],
          explanation: '',
          recommendations: [],
          recommendedAction: '',
          errorMessage: aiResult.reason || '',
          analyzedAt: new Date(),
        };

    const scoreDetails = computeEvidenceScoreDetails({
      category: evidence.category,
      status: finalStatus,
      result: {
        checksPerformed,
        extractedTextPreview: combinedText.trim().slice(0, 600),
        aiAnalysis: aiAnalysisPayload,
      },
    });

    const resultDoc = await VerificationResult.findOneAndUpdate(
      { evidenceId: evidence._id },
      {
        evidenceId: evidence._id,
        userId: evidence.userId,
        status: finalStatus,
        confidenceScore: aiResult.used ? aiResult.confidence : null,
        confidenceNote: aiResult.used
          ? 'Estimated by configured AI provider alongside deterministic checks. Not a guarantee of authenticity.'
          : aiResult.status === 'failed'
            ? aiResult.reason
            : 'AI provider is not configured.',
        checksPerformed,
        issuesDetected,
        explanation,
        recommendedAction,
        aiProviderUsed: aiResult.used,
        aiAnalysis: aiAnalysisPayload,
        individualScore: scoreDetails.score,
        scoreBreakdown: scoreDetails.scoreBreakdown,
        metadataSummary,
        extractedTextPreview: combinedText.trim().slice(0, 600),
        completedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    evidence.status = finalStatus;
    evidence.verificationResultId = resultDoc._id;
    await evidence.save();

    await recalculateTrustScore(
      evidence.userId,
      `Verification completed for "${evidence.title}" (${finalStatus})`
    );

    return { evidence, result: resultDoc };
  } catch (error) {
    const failedResult = await VerificationResult.findOneAndUpdate(
      { evidenceId: evidence._id },
      {
        evidenceId: evidence._id,
        userId: evidence.userId,
        status: 'Failed',
        confidenceScore: null,
        confidenceNote: 'Verification failed before completion.',
        checksPerformed,
        issuesDetected: [
          ...issuesDetected,
          { severity: 'high', message: error.message },
        ],
        explanation:
          'Verification was interrupted or failed due to an unexpected file processing error.',
        recommendedAction:
          'Verify the uploaded file is intact and retry verification.',
        aiProviderUsed: false,
        metadataSummary,
        completedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    evidence.status = 'Failed';
    evidence.verificationResultId = failedResult._id;
    await evidence.save();

    return { evidence, result: failedResult };
  }
};
