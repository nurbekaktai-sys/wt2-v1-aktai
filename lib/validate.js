const ALLOWED_BOOK_TYPES = new Set(["regular", "rare"]);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidCalendarDate(dateStr) {
    if (!DATE_REGEX.test(dateStr)) return false;
    const [year, month, day] = dateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(year, month - 1, day));
    return (
        dt.getUTCFullYear() === year &&
        dt.getUTCMonth() === month - 1 &&
        dt.getUTCDate() === day
    );
}

export function validateCalculatorInput(rawInput = {}) {
    const errors = {};
    const values = {
        dueDate: rawInput.dueDate !== undefined ? String(rawInput.dueDate).trim() : "",
        returnDate: rawInput.returnDate !== undefined ? String(rawInput.returnDate).trim() : "",
        bookType: rawInput.bookType !== undefined ? String(rawInput.bookType).trim() : ""
    };

    if (!values.dueDate) {
        errors.dueDate = "Due date is required.";
    } else if (!isValidCalendarDate(values.dueDate)) {
        errors.dueDate = "Due date must be a valid date in YYYY-MM-DD format.";
    }

    if (!values.returnDate) {
        errors.returnDate = "Return date is required.";
    } else if (!isValidCalendarDate(values.returnDate)) {
        errors.returnDate = "Return date must be a valid date in YYYY-MM-DD format.";
    }

    if (!values.bookType) {
        errors.bookType = "Book type is required.";
    } else if (!ALLOWED_BOOK_TYPES.has(values.bookType)) {
        errors.bookType = "Book type must be either 'regular' or 'rare'.";
    }

    if (Object.keys(errors).length > 0) {
        return { ok: false, values, errors };
    }

    return {
        ok: true,
        values: {
            dueDate: values.dueDate,
            returnDate: values.returnDate,
            bookType: values.bookType
        },
        errors: {}
    };
}

export function validateHistoryLimit(rawLimit) {
    if (rawLimit === undefined || rawLimit === null || String(rawLimit).trim() === "") {
        return { ok: true, value: 20 };
    }
    const str = String(rawLimit).trim();
    if (!/^\d+$/.test(str)) {
        return { ok: false, error: "limit must be an integer between 1 and 100." };
    }
    const num = Number(str);
    if (num < 1 || num > 100) {
        return { ok: false, error: "limit must be between 1 and 100." };
    }
    return { ok: true, value: num };
}