import { calculateLateFee } from '../lib/calculator.js';

function isValidIsoDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }
    const [y, m, d] = value.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function validateCalcInput(query) {
    const dueDate = String(query.dueDate ?? '').trim();
    const returnDate = String(query.returnDate ?? '').trim();
    const bookType = String(query.bookType ?? 'regular').trim();
    const errors = {};

    if (!isValidIsoDate(dueDate)) errors.dueDate = 'Valid dueDate (YYYY-MM-DD) is required.';
    if (!isValidIsoDate(returnDate)) errors.returnDate = 'Valid returnDate (YYYY-MM-DD) is required.';
    if (bookType !== 'regular' && bookType !== 'rare') {
        errors.bookType = 'bookType must be regular or rare.';
    }

    if (Object.keys(errors).length > 0) {
        const err = new Error('Invalid calculator parameters.');
        err.status = 400;
        err.fieldErrors = errors;
        throw err;
    }

    return { dueDate, returnDate, bookType };
}

export const calculatorController = {
    async page(req, res) {
        const hasInput =
            req.query.dueDate !== undefined ||
            req.query.returnDate !== undefined ||
            req.query.bookType !== undefined;

        if (!hasInput) {
            return res.render('calculator', {
                title: 'Late Fee Calculator',
                input: { dueDate: '', returnDate: '', bookType: 'regular' },
                result: null,
                error: '',
            });
        }

        try {
            const input = validateCalcInput(req.query);
            const result = calculateLateFee(input);
            return res.render('calculator', {
                title: 'Late Fee Calculator',
                input,
                result,
                error: '',
            });
        } catch (err) {
            if (err.status === 400) {
                return res.status(400).render('calculator', {
                    title: 'Late Fee Calculator',
                    input: {
                        dueDate: req.query.dueDate || '',
                        returnDate: req.query.returnDate || '',
                        bookType: req.query.bookType || 'regular',
                    },
                    result: null,
                    error: err.message,
                });
            }
            throw err;
        }
    },

    async apiCalculate(req, res) {
        const input = validateCalcInput(req.query);
        const result = calculateLateFee(input);
        res.json({ input, result });
    },
};