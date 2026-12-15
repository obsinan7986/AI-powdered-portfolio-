import { Router } from 'express';
import { getCertificates } from '../controllers/certificateController.js';

const router = Router();

// GET /api/certificates
router.get('/', getCertificates);

export default router;
