import { resourceRoutes } from './resourceRoutes.js';
import { makeResourceController } from '../controllers/resourceController.js';
import FeedingPlan from '../models/FeedingPlan.js';
export default resourceRoutes(makeResourceController(FeedingPlan, { required: ['foodName', 'horse', 'amount'] }));
