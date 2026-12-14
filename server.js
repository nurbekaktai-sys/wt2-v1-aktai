import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { calculateLateFee } from "./lib/calculator.js";
import { validateCalculatorInput, validateHistoryLimit } from "./lib/validate.js";
import { appendHistoryEntry, clearHistory, readHistory } from "./lib/storage.js";
import {
    escapeHtml,
    parseQuery,
    readBody,
    sendHtml,
    sendJson,
    toCsv
} from "./lib/http-utils.js";

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.resolve("public");

const AUTHOR_NAME = "Nurbek Aktai";
const STUDENT_ID = "252817";
const VARIANT_INFO = "Variant 1 — Library and Book Loans (Late Fee Calculator)";

function renderFooter() {
    return `
    <footer class="site-footer">
      <p>${escapeHtml(AUTHOR_NAME)} &middot; Student ID: ${escapeHtml(STUDENT_ID)} &middot; ${escapeHtml(VARIANT_INFO)}</p>
    </footer>
  `;
}

function renderLayout(title, content) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <nav class="top-nav">
      <a href="/">Calculator</a>
      <a href="/api/history">History JSON</a>
      <a href="/about">About</a>
    </nav>
    ${content}
    ${renderFooter()}
  </main>
</body>
</html>`;
}

function renderFormPage({ values = {}, errors = {}, statusCode = 200 } = {}) {
    const dueDate = escapeHtml(values.dueDate ?? "");
    const returnDate = escapeHtml(values.returnDate ?? "");
    const bookType = values.bookType ?? "regular";

    const errorSummary =
        Object.keys(errors).length > 0
            ? `<div class="alert alert-error" role="alert">
           <h2>Please fix the following errors:</h2>
           <ul>
             ${Object.entries(errors)
                .map(([field, msg]) => `<li><strong>${escapeHtml(field)}:</strong> ${escapeHtml(msg)}</li>`)
                .join("")}
           </ul>
         </div>`
            : "";

    const content = `
    <header>
      <h1>Library Book Loan Late Fee Calculator</h1>
      <p class="subtitle">Variant 1 — 50 KZT/day (regular) or 200 KZT/day (rare), capped at 5,000 KZT.</p>
    </header>
    ${errorSummary}
    <form method="POST" action="/calculate" class="calc-form" novalidate>
      <div class="form-group">
        <label for="dueDate">Due Date</label>
        <input id="dueDate" name="dueDate" type="date" value="${dueDate}" required />
        ${errors.dueDate ? `<span class="field-error">${escapeHtml(errors.dueDate)}</span>` : ""}
      </div>

      <div class="form-group">
        <label for="returnDate">Return Date</label>
        <input id="returnDate" name="returnDate" type="date" value="${returnDate}" required />
        ${errors.returnDate ? `<span class="field-error">${escapeHtml(errors.returnDate)}</span>` : ""}
      </div>

      <div class="form-group">
        <label for="bookType">Book Type</label>
        <select id="bookType" name="bookType" required>
          <option value="regular" ${bookType === "regular" ? "selected" : ""}>regular (50 KZT/day)</option>
          <option value="rare" ${bookType === "rare" ? "selected" : ""}>rare (200 KZT/day)</option>
        </select>
        ${errors.bookType ? `<span class="field-error">${escapeHtml(errors.bookType)}</span>` : ""}
      </div>

      <button type="submit" class="btn">Calculate Fee</button>
    </form>
  `;

    return { statusCode, html: renderLayout("Late Fee Calculator — Library", content) };
}

function statusBadgeClass(status) {
    switch (status) {
        case "on time":
            return "badge badge-green";
        case "late":
            return "badge badge-yellow";
        case "capped":
            return "badge badge-red";
        default:
            return "badge badge-neutral";
    }
}

function renderResultPage({ input, result, recentHistory }) {
    const badgeClass = statusBadgeClass(result.status);
    const historyItems = recentHistory
        .slice(0, 10)
        .map(
            (item) => `
      <li>
        <span>${escapeHtml(item.createdAt)}</span> —
        <strong>${escapeHtml(item.result?.fee)} KZT</strong>
        (${escapeHtml(item.result?.status)}, ${escapeHtml(item.result?.overdueDays)} overdue days)
        [due: ${escapeHtml(item.input?.dueDate)}, returned: ${escapeHtml(item.input?.returnDate)}, type: ${escapeHtml(item.input?.bookType)}]
      </li>`
        )
        .join("");

    const content = `
    <header>
      <h1>Late Fee Calculation Result</h1>
    </header>
    <section class="card">
      <h2>Input</h2>
      <p>
        Due Date: <strong>${escapeHtml(input.dueDate)}</strong> |
        Return Date: <strong>${escapeHtml(input.returnDate)}</strong> |
        Book Type: <strong>${escapeHtml(input.bookType)}</strong>
      </p>

      <h2>Result</h2>
      <p>Overdue Days: <strong>${escapeHtml(result.overdueDays)}</strong></p>
      <p>Fee: <strong>${escapeHtml(result.fee)} KZT</strong></p>
      <p>
        Status:
        <span class="${badgeClass}">${escapeHtml(result.status)}</span>
      </p>
    </section>

    <div class="actions">
      <a href="/" class="btn">Calculate again</a>
      <a href="/api/history?limit=10" class="btn btn-secondary">View history JSON</a>
    </div>

    <section class="card">
      <h2>Last 10 Calculations</h2>
      <ul class="history-list">
        ${historyItems || "<li>No history entries yet.</li>"}
      </ul>
    </section>
  `;

    return renderLayout("Late Fee Result", content);
}

const KNOWN_PATHS = new Map([
    ["/", ["GET"]],
    ["/style.css", ["GET"]],
    ["/calculate", ["POST"]],
    ["/api/calculate", ["GET"]],
    ["/api/history", ["GET", "DELETE"]],
    ["/api/history.csv", ["GET"]],
    ["/about", ["GET"]]
]);

const ROUTES = new Map([
    [
        "GET /",
        async (_req, res) => {
            const page = renderFormPage();
            sendHtml(res, page.statusCode, page.html);
        }
    ],
    [
        "GET /style.css",
        async (_req, res) => {
            const css = await fs.readFile(path.join(PUBLIC_DIR, "style.css"), "utf8");
            res.writeHead(200, { "Content-Type": "text/css; charset=utf-8" });
            res.end(css);
        }
    ],
    [
        "POST /calculate",
        async (req, res) => {
            let bodyData;
            try {
                const parsed = await readBody(req);
                bodyData = parsed.data;
            } catch (err) {
                if (err.code === "PAYLOAD_TOO_LARGE") {
                    return sendHtml(
                        res,
                        413,
                        renderLayout(
                            "413 Payload Too Large",
                            `<h1>413 Payload Too Large</h1><p>Request body exceeds the 10 KB limit.</p><a href="/">Back to form</a>`
                        )
                    );
                }
                throw err;
            }

            const validation = validateCalculatorInput(bodyData);
            if (!validation.ok) {
                const page = renderFormPage({
                    values: validation.values,
                    errors: validation.errors,
                    statusCode: 400
                });
                return sendHtml(res, page.statusCode, page.html);
            }

            const result = calculateLateFee(validation.values);
            await appendHistoryEntry(validation.values, result);
            const history = await readHistory();
            const newestFirst = [...history].reverse();

            const html = renderResultPage({
                input: validation.values,
                result,
                recentHistory: newestFirst
            });
            return sendHtml(res, 200, html);
        }
    ],
    [
        "GET /api/calculate",
        async (_req, res, urlObj) => {
            const query = parseQuery(urlObj);
            const validation = validateCalculatorInput(query);
            if (!validation.ok) {
                return sendJson(res, 400, {
                    error: "ValidationError",
                    details: validation.errors
                });
            }

            const result = calculateLateFee(validation.values);
            const entry = await appendHistoryEntry(validation.values, result);

            return sendJson(res, 200, {
                input: entry.input,
                result: entry.result,
                calculatedAt: entry.createdAt
            });
        }
    ],
    [
        "GET /api/history",
        async (_req, res, urlObj) => {
            const query = parseQuery(urlObj);
            const limitCheck = validateHistoryLimit(query.limit);
            if (!limitCheck.ok) {
                return sendJson(res, 400, {
                    error: "ValidationError",
                    details: { limit: limitCheck.error }
                });
            }

            const history = await readHistory();
            const newestFirst = [...history].reverse().slice(0, limitCheck.value);
            return sendJson(res, 200, newestFirst);
        }
    ],
    [
        "DELETE /api/history",
        async (_req, res) => {
            await clearHistory();
            res.writeHead(204);
            res.end();
        }
    ],
    [
        "GET /api/history.csv",
        async (_req, res) => {
            const history = await readHistory();
            const newestFirst = [...history].reverse();
            const csv = toCsv(newestFirst);
            res.writeHead(200, {
                "Content-Type": "text/csv; charset=utf-8",
                "Content-Disposition": 'attachment; filename="history.csv"'
            });
            res.end(csv);
        }
    ],
    [
        "GET /about",
        async (_req, res) => {
            const html = renderLayout(
                "About",
                `
        <header>
          <h1>About This Service</h1>
        </header>
        <section class="card">
          <p><strong>Student Name:</strong> ${escapeHtml(AUTHOR_NAME)}</p>
          <p><strong>Student ID:</strong> ${escapeHtml(STUDENT_ID)}</p>
          <p><strong>Variant:</strong> ${escapeHtml(VARIANT_INFO)}</p>
          <p><strong>Course:</strong> Web Technologies 2 (Back End) — Assignment 1</p>
        </section>
      `
            );
            sendHtml(res, 200, html);
        }
    ]
]);

const server = http.createServer(async (req, res) => {
    const startTime = process.hrtime.bigint();
    const method = (req.method || "GET").toUpperCase();
    const urlObj = new URL(req.url || "/", "http://localhost");
    const pathname = urlObj.pathname;

    res.on("finish", () => {
        const elapsedMs = (Number(process.hrtime.bigint() - startTime) / 1e6).toFixed(1);
        console.log(`${new Date().toISOString()} ${method} ${pathname} ${res.statusCode} ${elapsedMs}ms`);
    });

    const allowedMethods = KNOWN_PATHS.get(pathname);
    if (!allowedMethods) {
        if (pathname.startsWith("/api/")) {
            return sendJson(res, 404, { error: "NotFound", message: `Route ${pathname} not found.` });
        }
        return sendHtml(
            res,
            404,
            renderLayout("404 Not Found", `<h1>404 Not Found</h1><p>Page <code>${escapeHtml(pathname)}</code> does not exist.</p>`)
        );
    }

    if (!allowedMethods.includes(method)) {
        const allowHeader = allowedMethods.join(", ");
        if (pathname.startsWith("/api/")) {
            return sendJson(
                res,
                405,
                { error: "MethodNotAllowed", allowed: allowedMethods },
                { Allow: allowHeader }
            );
        }
        return sendHtml(
            res,
            405,
            renderLayout("405 Method Not Allowed", `<h1>405 Method Not Allowed</h1><p>Allowed methods: ${escapeHtml(allowHeader)}</p>`),
            { Allow: allowHeader }
        );
    }

    const handler = ROUTES.get(`${method} ${pathname}`);
    try {
        await handler(req, res, urlObj);
    } catch (err) {
        console.error("Unhandled server error:", err);
        if (pathname.startsWith("/api/")) {
            return sendJson(res, 500, { error: "InternalServerError", message: "An unexpected error occurred." });
        }
        return sendHtml(
            res,
            500,
            renderLayout("500 Internal Server Error", `<h1>500 Internal Server Error</h1><p>An unexpected error occurred.</p>`)
        );
    }
});

server.listen(PORT, () => {
    console.log(`A1 server running on http://localhost:${PORT}`);
});