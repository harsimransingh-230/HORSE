import { resourceRoutes } from './resourceRoutes.js';
import { makeResourceController } from '../controllers/resourceController.js';
import InventoryItem from '../models/InventoryItem.js';
export default resourceRoutes(makeResourceController(InventoryItem, { populateHorse: false, required: ['name', 'quantity'] }));
