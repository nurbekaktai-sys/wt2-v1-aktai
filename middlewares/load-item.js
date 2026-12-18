import { itemsService } from '../services/items.service.js';

export async function loadItem(req, res, next) {
    const item = await itemsService.getById(req.params.id);
    if (!item) {
        const err = new Error(`Loan with id "${req.params.id}" not found`);
        err.status = 404;
        err.code = 'NotFound';
        return next(err);
    }
    req.item = item;
    res.locals.item = item;
    next();
}