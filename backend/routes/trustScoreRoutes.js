import { Router } from 'express';
import {
  getTrustScore,
  getTrustScoreHistory,
} from '../controllers/trustScoreController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = Router();

router.use(protect);

router.get('/', getTrustScore);
router.get('/history', getTrustScoreHistory);

export default router;
