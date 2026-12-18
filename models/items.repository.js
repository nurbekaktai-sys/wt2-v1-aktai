import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_PATH = path.resolve(__dirname, '..', 'data', 'loans.json');

let writeQueue = Promise.resolve();

function enqueueWrite(task) {
    const next = writeQueue.then(task, task);
    writeQueue = next.catch(() => { });
    return next;
}

export const itemsRepository = {
    async findAll() {
        const raw = await fs.readFile(DATA_PATH, 'utf8');
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    },

    async findById(id) {
        const items = await this.findAll();
        return items.find((item) => item.id === id) || null;
    },

    async create(item) {
        return enqueueWrite(async () => {
            const items = await this.findAll();
            items.push(item);
            await fs.writeFile(DATA_PATH, JSON.stringify(items, null, 2) + '\n', 'utf8');
            return item;
        });
    },

    async update(id, updatedItem) {
        return enqueueWrite(async () => {
            const items = await this.findAll();
            const idx = items.findIndex((item) => item.id === id);
            if (idx === -1) return null;
            items[idx] = updatedItem;
            await fs.writeFile(DATA_PATH, JSON.stringify(items, null, 2) + '\n', 'utf8');
            return updatedItem;
        });
    },

    async remove(id) {
        return enqueueWrite(async () => {
            const items = await this.findAll();
            const idx = items.findIndex((item) => item.id === id);
            if (idx === -1) return false;
            items.splice(idx, 1);
            await fs.writeFile(DATA_PATH, JSON.stringify(items, null, 2) + '\n', 'utf8');
            return true;
        });
    },
};