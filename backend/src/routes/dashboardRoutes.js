import { Router } from 'express';
import { getDashboard } from '../controllers/dashboardController.js';
import { protect, allowRoles } from '../middleware/auth.js';

const router = Router();
router.get('/', protect, allowRoles('OWNER'), getDashboard);
export default router;
