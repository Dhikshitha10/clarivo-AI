import { Router } from 'express';
import {
  downloadReportPdf,
  generateReport,
  getReportById,
  listReports,
  revokeOwnReport,
} from '../controllers/reportController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.post('/generate', generateReport);
router.get('/', listReports);
router.get('/:id', getReportById);
router.get('/:id/download', downloadReportPdf);
router.post('/:id/revoke', revokeOwnReport);

export default router;
