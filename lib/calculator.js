const MS_PER_DAY = 24 * 60 * 60 * 1000;
const RATE_BY_TYPE = {
    regular: 50,
    rare: 200
};
const MAX_FEE_KZT = 5000;

function parseUtcDayMs(dateStr) {
    const [year, month, day] = dateStr.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
}

/**
 * Pure calculator for Variant 1 (Library and Book Loans):
 * Inputs: { dueDate: "YYYY-MM-DD", returnDate: "YYYY-MM-DD", bookType: "regular" | "rare" }
 */
export function calculateLateFee({ dueDate, returnDate, bookType }) {
    const dueMs = parseUtcDayMs(dueDate);
    const returnMs = parseUtcDayMs(returnDate);
    const diffDays = Math.floor((returnMs - dueMs) / MS_PER_DAY);

    if (diffDays <= 0) {
        return {
            overdueDays: 0,
            fee: 0,
            status: "on time"
        };
    }

    const rate = RATE_BY_TYPE[bookType];
    const rawFee = diffDays * rate;
    const isCapped = rawFee >= MAX_FEE_KZT;
    const fee = isCapped ? MAX_FEE_KZT : rawFee;

    return {
        overdueDays: diffDays,
        fee,
        status: isCapped ? "capped" : "late"
    };
}