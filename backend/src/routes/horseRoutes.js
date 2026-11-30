import { Router } from 'express';
import { createHorse, deleteHorse, listHorses, updateHorse } from '../controllers/horseController.js';
import { protect, allowRoles } from '../middleware/auth.js';

const router = Router();
router.use(protect, allowRoles('OWNER'));
router.route('/').get(listHorses).post(createHorse);
router.route('/:id').put(updateHorse).delete(deleteHorse);
export default router;
