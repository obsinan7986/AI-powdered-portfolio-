import { Router } from 'express';
import { trackCvDownload } from '../controllers/statsController.js';
import { downloadActiveCv, getActiveCvInfo, getPublicCvById } from '../controllers/cvController.js';

const router = Router();

// Public CV endpoints
router.get('/active', getActiveCvInfo);
router.get('/download', downloadActiveCv);
router.get('/file/:id', getPublicCvById);

// Legacy POST /api/cv-download counter
router.post('/', trackCvDownload);

export default router;
