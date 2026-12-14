import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const DATA_DIR = path.resolve("data");
const HISTORY_FILE = path.join(DATA_DIR, "history.json");

const SEED_RECORDS = [
    {
        id: "00000000-0000-4000-8000-000000000001",
        memberName: "Nurbek Aktai",
        studentId: "252817",
        input: {
            dueDate: "2026-09-01",
            returnDate: "2026-09-06",
            bookType: "regular"
        },
        result: {
            overdueDays: 5,
            fee: 250,
            status: "late"
        },
        createdAt: "2026-09-06T12:00:00.000Z"
    }
];

let writeQueue = Promise.resolve();

function enqueueWrite(task) {
    const next = writeQueue.then(task, task);
    writeQueue = next.catch(() => { });
    return next;
}

async function ensureHistoryFile() {
    await fs.mkdir(DATA_DIR, { recursive: true });
    try {
        await fs.access(HISTORY_FILE);
    } catch {
        await fs.writeFile(HISTORY_FILE, JSON.stringify(SEED_RECORDS, null, 2), "utf8");
    }
}

export async function readHistory() {
    await ensureHistoryFile();
    const raw = await fs.readFile(HISTORY_FILE, "utf8");
    let parsed;
    try {
        parsed = JSON.parse(raw);
    } catch (err) {
        const error = new Error("Corrupted history JSON file");
        error.code = "CORRUPT_HISTORY";
        error.cause = err;
        throw error;
    }
    if (!Array.isArray(parsed)) {
        const error = new Error("History file root must be an array");
        error.code = "CORRUPT_HISTORY";
        throw error;
    }
    return parsed;
}

export async function appendHistoryEntry(input, result) {
    return enqueueWrite(async () => {
        const records = await readHistory();
        const entry = {
            id: crypto.randomUUID(),
            input,
            result,
            createdAt: new Date().toISOString()
        };
        records.push(entry);
        await fs.writeFile(HISTORY_FILE, JSON.stringify(records, null, 2), "utf8");
        return entry;
    });
}

export async function clearHistory() {
    return enqueueWrite(async () => {
        await fs.mkdir(DATA_DIR, { recursive: true });
        await fs.writeFile(HISTORY_FILE, JSON.stringify([], null, 2), "utf8");
    });
}