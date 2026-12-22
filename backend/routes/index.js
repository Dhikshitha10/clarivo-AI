import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import evidenceRoutes from './evidenceRoutes.js';
import trustScoreRoutes from './trustScoreRoutes.js';
import reportRoutes from './reportRoutes.js';
import publicRoutes from './publicRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/evidence', evidenceRoutes);
router.use('/trust-score', trustScoreRoutes);
router.use('/reports', reportRoutes);
router.use('/public', publicRoutes);
router.use('/admin', adminRoutes);

export default router;
