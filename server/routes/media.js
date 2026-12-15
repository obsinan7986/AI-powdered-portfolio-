import { Router } from 'express';
import { getMediaById } from '../controllers/mediaController.js';

const router = Router();

// GET /api/media/:id
router.get('/:id', getMediaById);

export default router;
