import { Router } from 'express';
import { createCareRecord, deleteCareRecord, listCareRecords, updateCareRecord } from '../controllers/careController.js';
import { protect, allowRoles } from '../middleware/auth.js';

const router = Router();
router.use(protect, allowRoles('OWNER'));
router.route('/').get(listCareRecords).post(createCareRecord);
router.route('/:id').put(updateCareRecord).delete(deleteCareRecord);
export default router;
