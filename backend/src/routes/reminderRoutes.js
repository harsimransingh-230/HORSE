import { Router } from 'express';
import { listReminders } from '../controllers/reminderController.js';
import { protect, allowRoles } from '../middleware/auth.js';
const router = Router();
router.get('/', protect, allowRoles('OWNER'), listReminders);
export default router;
