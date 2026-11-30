import { resourceRoutes } from './resourceRoutes.js';
import { makeResourceController } from '../controllers/resourceController.js';
import Expense from '../models/Expense.js';
export default resourceRoutes(makeResourceController(Expense, { required: ['description', 'amount', 'date'] }));
