import { Router } from 'express';
import { listVets } from '../controllers/directoryController.js';
import { protect, allowRoles } from '../middleware/auth.js';
const router = Router();
router.get('/vets', protect, allowRoles('OWNER'), listVets);
export default router;
