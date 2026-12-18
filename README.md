# WT2 Assignment 2 — Library and Book Loans (Express 5 MVC)

## Overview
- **Author:** Nurbek Aktai
- **Student ID:** 252817
- **Variant:** Variant 1 — Library and Book Loans (Late Fee Calculator)
- **Branch / Tag:** `a2` / `a2-final`

## Late Fee Rules
- **Regular books:** 50 KZT/day overdue
- **Rare books:** 200 KZT/day overdue
- **Cap:** 5,000 KZT maximum
- **Statuses:** `on time`, `late`, `capped`

## Architecture
- **Runtime & Framework:** Node.js (ES Modules), Express 5, EJS
- **Layers:** MVC + Service + Repository (`fs/promises` with write-queue integrity)
- **Patterns & Middleware:** PRG (`303`) redirects on mutations, request logger, validation (`400`), business-rule conflict handling (`409`), centralized error handler, and XSS-safe EJS escaping

## Project Structure
- `server.js` — Express entry point
- `app.js` — App configuration, middleware order, view engine, and route mounting
- `routes/` — `pages.routes.js`, `items.routes.js`, `calculator.routes.js`, `api.routes.js`
- `controllers/`, `services/`, `models/`, `middlewares/` — MVC and domain logic
- `views/` — EJS templates (`partials/`, `items/`, `home.ejs`, `about.ejs`, `calculator.ejs`, `error.ejs`)
- `public/css/style.css` — Stylesheet
- `tests/` — Automated test suite (`node --test`)

## Getting Started
1. Install dependencies:
   ```bash
   npm install