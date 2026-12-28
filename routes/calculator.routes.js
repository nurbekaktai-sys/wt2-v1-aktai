import { Router } from 'express';
import { calculatorController } from '../controllers/calculator.controller.js';

const router = Router();

router.get('/', calculatorController.page);

export default router;