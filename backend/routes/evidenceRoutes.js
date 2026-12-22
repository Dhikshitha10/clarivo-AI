import { Router } from 'express';
import {
  deleteEvidence,
  getEvidenceById,
  getEvidenceResult,
  listEvidence,
  streamEvidenceFile,
  uploadEvidence,
  verifyEvidence,
} from '../controllers/evidenceController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadEvidenceFiles } from '../middleware/evidenceUploadMiddleware.js';

const router = Router();

router.use(protect);

router.post('/upload', uploadEvidenceFiles.array('files', 5), uploadEvidence);
router.get('/', listEvidence);
router.get('/:id', getEvidenceById);
router.delete('/:id', deleteEvidence);
router.post('/:id/verify', verifyEvidence);
router.get('/:id/result', getEvidenceResult);
router.get('/:id/files/:fileIndex', streamEvidenceFile);

export default router;
