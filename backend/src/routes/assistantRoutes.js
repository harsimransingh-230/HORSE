import { Router } from 'express';
import { askAssistant } from '../controllers/assistantController.js';
import { protect, allowRoles } from '../middleware/auth.js';
const router = Router();
router.post('/ask', protect, allowRoles('OWNER'), askAssistant);
export default router;
