import { Router } from 'express';
import { createAppointment, deleteAppointment, listAppointments, updateAppointment } from '../controllers/appointmentController.js';
import { protect, allowRoles } from '../middleware/auth.js';

const router = Router();
router.use(protect, allowRoles('OWNER'));
router.route('/').get(listAppointments).post(createAppointment);
router.route('/:id').put(updateAppointment).delete(deleteAppointment);
export default router;
