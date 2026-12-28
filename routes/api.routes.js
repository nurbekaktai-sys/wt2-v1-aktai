import { Router } from 'express';
import { itemsController } from '../controllers/items.controller.js';
import { calculatorController } from '../controllers/calculator.controller.js';
import { loadItem } from '../middlewares/load-item.js';

const router = Router();

router.get('/loans', itemsController.apiList);
router.get('/loans/:id', loadItem, itemsController.apiShow);
router.get('/calculate', calculatorController.apiCalculate);

export default router;