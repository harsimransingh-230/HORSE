import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { createActivity, deleteActivity, listActivities } from '../controllers/activityController.js';

const router = Router();
router.use(protect);
router.get('/', listActivities);
router.post('/', createActivity);
router.delete('/:id', deleteActivity);
export default router;
