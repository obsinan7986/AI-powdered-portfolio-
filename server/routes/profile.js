import { Router } from 'express';
import { getPublicProfile } from '../controllers/profileController.js';

const router = Router();

// GET /api/profile
router.get('/', getPublicProfile);

export default router;
