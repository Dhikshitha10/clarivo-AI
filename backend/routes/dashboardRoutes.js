import { Router } from 'express';
import {
  getOverview,
  getRecentActivity,
} from '../controllers/dashboardController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/overview', getOverview);
router.get('/recent-activity', getRecentActivity);

export default router;
