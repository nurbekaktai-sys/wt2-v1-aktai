import { Router } from 'express';
import { itemsController, loanSchema } from '../controllers/items.controller.js';
import { validate } from '../middlewares/validate.js';
import { loadItem } from '../middlewares/load-item.js';

const router = Router();

router.get('/', itemsController.listPage);
router.get('/new', itemsController.newForm);
router.post('/', validate(loanSchema), itemsController.create);

router.get('/:id', loadItem, itemsController.showPage);
router.get('/:id/edit', loadItem, itemsController.editForm);
router.post('/:id', loadItem, validate(loanSchema), itemsController.update);
router.post('/:id/delete', loadItem, itemsController.remove);

export default router;