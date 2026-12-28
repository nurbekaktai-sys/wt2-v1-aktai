export function validate(schema) {
    return (req, res, next) => {
        const fieldErrors = {};
        const data = req.body ?? {};

        for (const [field, rules] of Object.entries(schema)) {
            const raw = data[field];
            const isEmpty = raw === undefined || raw === null || String(raw).trim() === '';

            if (rules.required && isEmpty) {
                fieldErrors[field] = `${field} is required`;
                continue;
            }
            if (isEmpty) continue;

            const strVal = String(raw).trim();

            if (rules.type === 'string') {
                if (rules.min !== undefined && strVal.length < rules.min) {
                    fieldErrors[field] = `${field} must be at least ${rules.min} characters`;
                } else if (rules.max !== undefined && strVal.length > rules.max) {
                    fieldErrors[field] = `${field} must be at most ${rules.max} characters`;
                }
            } else if (rules.type === 'number' || rules.type === 'integer') {
                const num = Number(strVal);
                if (Number.isNaN(num) || (rules.type === 'integer' && !Number.isInteger(num))) {
                    fieldErrors[field] = `${field} must be a valid ${rules.type}`;
                } else {
                    if (rules.min !== undefined && num < rules.min) {
                        fieldErrors[field] = `${field} must be at least ${rules.min}`;
                    }
                    if (rules.max !== undefined && num > rules.max) {
                        fieldErrors[field] = `${field} must be at most ${rules.max}`;
                    }
                }
            } else if (rules.type === 'date') {
                if (Number.isNaN(Date.parse(strVal))) {
                    fieldErrors[field] = `${field} must be a valid date`;
                }
            } else if (rules.type === 'enum') {
                if (!Array.isArray(rules.values) || !rules.values.includes(strVal)) {
                    fieldErrors[field] = `${field} must be one of: ${(rules.values || []).join(', ')}`;
                }
            }
        }

        if (Object.keys(fieldErrors).length > 0) {
            const err = new Error('Validation failed');
            err.status = 400;
            err.fieldErrors = fieldErrors;
            err.values = data;
            return next(err);
        }

        next();
    };
}