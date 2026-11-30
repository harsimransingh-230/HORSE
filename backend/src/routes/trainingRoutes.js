import { resourceRoutes } from './resourceRoutes.js';
import { makeResourceController } from '../controllers/resourceController.js';
import TrainingSession from '../models/TrainingSession.js';
export default resourceRoutes(makeResourceController(TrainingSession, { required: ['activity', 'horse', 'date'] }));
