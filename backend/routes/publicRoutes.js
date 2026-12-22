import { Router } from 'express';
import { verifyPublicReport } from '../controllers/publicController.js';

const router = Router();

router.get('/verify/:verificationId', verifyPublicReport);

export default router;
