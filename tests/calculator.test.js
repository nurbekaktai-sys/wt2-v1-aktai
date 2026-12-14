import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateLateFee } from "../lib/calculator.js";

describe("Variant 1 - calculateLateFee", () => {
    it("returns 0 fee and 'on time' when returned on due date", () => {
        const res = calculateLateFee({
            dueDate: "2026-09-10",
            returnDate: "2026-09-10",
            bookType: "regular"
        });
        assert.deepEqual(res, {
            overdueDays: 0,
            fee: 0,
            status: "on time"
        });
    });

    it("returns 0 fee and 'on time' when returned early", () => {
        const res = calculateLateFee({
            dueDate: "2026-09-10",
            returnDate: "2026-09-07",
            bookType: "rare"
        });
        assert.deepEqual(res, {
            overdueDays: 0,
            fee: 0,
            status: "on time"
        });
    });

    it("calculates typical regular book late fee (hand-checked: 4 days * 50 = 200 KZT)", () => {
        const res = calculateLateFee({
            dueDate: "2026-09-01",
            returnDate: "2026-09-05",
            bookType: "regular"
        });
        assert.deepEqual(res, {
            overdueDays: 4,
            fee: 200,
            status: "late"
        });
    });

    it("calculates typical rare book late fee (hand-checked: 3 days * 200 = 600 KZT)", () => {
        const res = calculateLateFee({
            dueDate: "2026-09-01",
            returnDate: "2026-09-04",
            bookType: "rare"
        });
        assert.deepEqual(res, {
            overdueDays: 3,
            fee: 600,
            status: "late"
        });
    });

    it("handles exact cap boundary for regular book (100 days * 50 = 5000 KZT -> capped)", () => {
        const res = calculateLateFee({
            dueDate: "2026-01-01",
            returnDate: "2026-04-11",
            bookType: "regular"
        });
        assert.deepEqual(res, {
            overdueDays: 100,
            fee: 5000,
            status: "capped"
        });
    });

    it("caps rare book fee at 5000 KZT when overdue days exceed 25", () => {
        const res = calculateLateFee({
            dueDate: "2026-08-01",
            returnDate: "2026-09-05",
            bookType: "rare"
        });
        assert.equal(res.overdueDays, 35);
        assert.equal(res.fee, 5000);
        assert.equal(res.status, "capped");
    });
});