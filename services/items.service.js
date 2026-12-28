import crypto from 'node:crypto';
import { itemsRepository } from '../models/items.repository.js';

const ALLOWED_SORT_FIELDS = new Set(['bookTitle', 'borrowerName', 'bookType', 'status', 'dueDate', 'createdAt']);
const ALLOWED_BOOK_TYPES = new Set(['regular', 'rare']);
const ALLOWED_STATUSES = new Set(['active', 'overdue', 'returned']);

function createHttpError(status, message, code = 'Error') {
    const err = new Error(message);
    err.status = status;
    err.code = code;
    return err;
}

function validateDatesRelation(loanDate, dueDate, returnDate) {
    if (loanDate && dueDate && dueDate < loanDate) {
        const err = createHttpError(400, 'Due date cannot be earlier than loan date.', 'ValidationError');
        err.fieldErrors = { dueDate: 'Due date must be on or after loan date.' };
        throw err;
    }
    if (returnDate && loanDate && returnDate < loanDate) {
        const err = createHttpError(400, 'Return date cannot be earlier than loan date.', 'ValidationError');
        err.fieldErrors = { returnDate: 'Return date must be on or after loan date.' };
        throw err;
    }
}

export const itemsService = {
    async list(query = {}) {
        const q = typeof query.q === 'string' ? query.q.trim().toLowerCase() : '';
        const bookType = typeof query.bookType === 'string' ? query.bookType.trim() : '';
        const status = typeof query.status === 'string' ? query.status.trim() : '';
        const sort = typeof query.sort === 'string' && query.sort.trim() !== '' ? query.sort.trim() : 'createdAt';
        const order = typeof query.order === 'string' && query.order.trim() !== '' ? query.order.trim().toLowerCase() : 'desc';

        if (bookType && !ALLOWED_BOOK_TYPES.has(bookType)) {
            throw createHttpError(400, `Invalid bookType filter: ${bookType}`, 'BadRequest');
        }
        if (status && !ALLOWED_STATUSES.has(status)) {
            throw createHttpError(400, `Invalid status filter: ${status}`, 'BadRequest');
        }
        if (!ALLOWED_SORT_FIELDS.has(sort)) {
            throw createHttpError(400, `Invalid sort field: ${sort}`, 'BadRequest');
        }
        if (order !== 'asc' && order !== 'desc') {
            throw createHttpError(400, `Invalid order value: ${order}`, 'BadRequest');
        }

        let items = await itemsRepository.findAll();

        if (q) {
            items = items.filter((item) =>
                String(item.bookTitle || '').toLowerCase().includes(q) ||
                String(item.borrowerName || '').toLowerCase().includes(q)
            );
        }
        if (bookType) {
            items = items.filter((item) => item.bookType === bookType);
        }
        if (status) {
            items = items.filter((item) => item.status === status);
        }

        const dir = order === 'asc' ? 1 : -1;
        items.sort((a, b) => {
            const av = String(a[sort] ?? '');
            const bv = String(b[sort] ?? '');
            return av.localeCompare(bv) * dir;
        });

        return items;
    },

    async getById(id) {
        return itemsRepository.findById(id);
    },

    async create(input) {
        const loanDate = String(input.loanDate).trim();
        const dueDate = String(input.dueDate).trim();
        const returnDate = input.returnDate && String(input.returnDate).trim() !== '' ? String(input.returnDate).trim() : null;

        validateDatesRelation(loanDate, dueDate, returnDate);

        const now = new Date().toISOString();
        const newItem = {
            id: crypto.randomUUID(),
            bookTitle: String(input.bookTitle).trim(),
            borrowerName: String(input.borrowerName).trim(),
            bookType: String(input.bookType).trim(),
            status: input.status ? String(input.status).trim() : 'active',
            loanDate,
            dueDate,
            returnDate,
            createdAt: now,
            updatedAt: now,
        };

        return itemsRepository.create(newItem);
    },

    async update(id, input) {
        const existing = await itemsRepository.findById(id);
        if (!existing) {
            throw createHttpError(404, `Loan with id "${id}" not found`, 'NotFound');
        }

        const nextStatus = input.status ? String(input.status).trim() : existing.status;
        if (existing.status === 'returned' && nextStatus !== 'returned') {
            const err = createHttpError(409, 'A returned loan cannot be reopened to another status.', 'Conflict');
            err.fieldErrors = { status: 'Returned loans cannot change status back to active or overdue.' };
            err.values = { ...existing, ...input };
            throw err;
        }

        const loanDate = String(input.loanDate).trim();
        const dueDate = String(input.dueDate).trim();
        const returnDate = input.returnDate && String(input.returnDate).trim() !== '' ? String(input.returnDate).trim() : null;

        validateDatesRelation(loanDate, dueDate, returnDate);

        const updated = {
            ...existing,
            bookTitle: String(input.bookTitle).trim(),
            borrowerName: String(input.borrowerName).trim(),
            bookType: String(input.bookType).trim(),
            status: nextStatus,
            loanDate,
            dueDate,
            returnDate,
            updatedAt: new Date().toISOString(),
        };

        return itemsRepository.update(id, updated);
    },

    async remove(id) {
        const deleted = await itemsRepository.remove(id);
        if (!deleted) {
            throw createHttpError(404, `Loan with id "${id}" not found`, 'NotFound');
        }
        return true;
    },
};