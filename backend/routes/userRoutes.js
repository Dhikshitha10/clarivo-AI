import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadProfileImage } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', uploadProfileImage.single('profileImage'), updateProfile);

export default router;
