import { itemsService } from '../services/items.service.js';

export const loanSchema = {
    bookTitle: { type: 'string', required: true, min: 2, max: 200 },
    borrowerName: { type: 'string', required: true, min: 2, max: 120 },
    bookType: { type: 'enum', required: true, values: ['regular', 'rare'] },
    status: { type: 'enum', required: true, values: ['active', 'overdue', 'returned'] },
    loanDate: { type: 'date', required: true },
    dueDate: { type: 'date', required: true },
    returnDate: { type: 'date', required: false },
};

const MESSAGES = {
    created: 'Loan created.',
    updated: 'Loan updated.',
    deleted: 'Loan deleted.',
};

export const itemsController = {
    async listPage(req, res) {
        const items = await itemsService.list(req.query);
        res.render('items/list', {
            title: 'Library Loans',
            items,
            query: {
                q: req.query.q || '',
                bookType: req.query.bookType || '',
                status: req.query.status || '',
                sort: req.query.sort || 'createdAt',
                order: req.query.order || 'desc',
            },
            notice: MESSAGES[req.query.msg] || '',
        });
    },

    async newForm(req, res) {
        res.render('items/form', {
            title: 'New Loan',
            item: {
                bookTitle: '',
                borrowerName: '',
                bookType: 'regular',
                status: 'active',
                loanDate: '',
                dueDate: '',
                returnDate: '',
            },
            errors: {},
            formError: '',
            isEdit: false,
            actionUrl: '/loans',
        });
    },

    async create(req, res) {
        const created = await itemsService.create(req.body);
        res.redirect(303, `/loans/${created.id}?msg=created`);
    },

    async showPage(req, res) {
        res.render('items/show', {
            title: req.item.bookTitle,
            item: req.item,
            notice: MESSAGES[req.query.msg] || '',
        });
    },

    async editForm(req, res) {
        res.render('items/form', {
            title: 'Edit Loan',
            item: req.item,
            errors: {},
            formError: '',
            isEdit: true,
            actionUrl: `/loans/${req.item.id}`,
        });
    },

    async update(req, res) {
        const updated = await itemsService.update(req.params.id, req.body);
        res.redirect(303, `/loans/${updated.id}?msg=updated`);
    },

    async remove(req, res) {
        await itemsService.remove(req.params.id);
        res.redirect(303, '/loans?msg=deleted');
    },

    async apiList(req, res) {
        const items = await itemsService.list(req.query);
        res.json(items);
    },

    async apiShow(req, res) {
        res.json(req.item);
    },
};