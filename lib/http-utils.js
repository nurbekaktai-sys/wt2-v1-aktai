export const MAX_BODY_BYTES = 10 * 1024; // 10 KB

export function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

export function sendHtml(res, statusCode, html, extraHeaders = {}) {
    if (res.headersSent) return;
    res.writeHead(statusCode, {
        "Content-Type": "text/html; charset=utf-8",
        ...extraHeaders
    });
    res.end(html);
}

export function sendJson(res, statusCode, payload, extraHeaders = {}) {
    if (res.headersSent) return;
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        ...extraHeaders
    });
    res.end(JSON.stringify(payload, null, 2));
}

export function parseQuery(urlObj) {
    const params = {};
    for (const [key, val] of urlObj.searchParams.entries()) {
        params[key] = val;
    }
    return params;
}

export async function readBody(req, maxBytes = MAX_BODY_BYTES) {
    let totalBytes = 0;
    const chunks = [];

    for await (const chunk of req) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        totalBytes += buf.length;
        if (totalBytes > maxBytes) {
            const err = new Error("Request body exceeds 10 KB limit");
            err.code = "PAYLOAD_TOO_LARGE";
            req.destroy();
            throw err;
        }
        chunks.push(buf);
    }

    const rawText = Buffer.concat(chunks).toString("utf8");
    const parsed = new URLSearchParams(rawText);
    const data = {};
    for (const [key, value] of parsed.entries()) {
        data[key] = value;
    }
    return { rawText, data };
}

export function toCsv(records) {
    const headers = [
        "id",
        "createdAt",
        "dueDate",
        "returnDate",
        "bookType",
        "overdueDays",
        "fee",
        "status"
    ];
    const escapeCell = (v) => `"${String(v ?? "").replaceAll('"', '""')}"`;
    const lines = [
        headers.join(","),
        ...records.map((r) =>
            [
                r.id,
                r.createdAt,
                r.input?.dueDate,
                r.input?.returnDate,
                r.input?.bookType,
                r.result?.overdueDays,
                r.result?.fee,
                r.result?.status
            ]
                .map(escapeCell)
                .join(",")
        )
    ];
    return lines.join("\n");
}