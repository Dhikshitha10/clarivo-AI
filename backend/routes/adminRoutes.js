import { Router } from 'express';
import {
  getAdminEvidence,
  getAdminOverview,
  getAdminReports,
  getAdminUsers,
  getAuditLogs,
  reviewEvidence,
  revokeAdminReport,
  updateUserStatus,
} from '../controllers/adminController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/overview', getAdminOverview);
router.get('/users', getAdminUsers);
router.patch('/users/:id/status', updateUserStatus);
router.get('/evidence', getAdminEvidence);
router.patch('/evidence/:id/review', reviewEvidence);
router.get('/reports', getAdminReports);
router.patch('/reports/:id/revoke', revokeAdminReport);
router.get('/audit-logs', getAuditLogs);

export default router;
