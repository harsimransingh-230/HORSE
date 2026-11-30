import { Router } from 'express';
import { protect, allowRoles } from '../middleware/auth.js';

export function resourceRoutes(controller) {
  const router = Router();
  router.use(protect, allowRoles('OWNER'));
  router.route('/').get(controller.list).post(controller.create);
  router.route('/:id').put(controller.update).delete(controller.remove);
  return router;
}
