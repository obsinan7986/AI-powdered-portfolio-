import { Router } from 'express';
import { getEducation } from '../controllers/educationController.js';

const router = Router();

// GET /api/education
router.get('/', getEducation);

export default router;
