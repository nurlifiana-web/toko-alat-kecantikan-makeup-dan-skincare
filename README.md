# Alya's Beauty — Beauty E-Commerce + Inventory Management System

> A complete, functional B2C beauty storefront combined with an inventory
> management dashboard. Built with **vanilla HTML, CSS, and JavaScript** —
> no frameworks, no build step, no npm install. Data persists in the browser
> via `localStorage`.

**Demo admin credentials:** `admin` / `alya2026`

---

## 1. Features

### Public Storefront (`index.html`)
- Elegant, responsive landing page with hero, brand intro, featured products, best sellers, new arrivals, and customer testimonials (clearly labeled as demonstration).
- Product catalog with **search, category filter, and sorting** (popularity / price / name).
- Product detail page with large image, description, usage, stock status, and add-to-cart.
- Shopping cart drawer with quantity controls, stock guards (cannot exceed available stock), subtotal/shipping/total calculation, and empty-cart state.
- Checkout **demonstration** with customer info form, shipping address, payment method selection, and order confirmation. No real payment or shipping is processed.
- About Us and Contact pages.
- Footer with contact info and navigation.

### Admin Dashboard (`admin.html`)
- **Login** (demo, localStorage-based) with logout. Clearly marked as not production-secure.
- **Dashboard overview**: summary cards (total products, total units, stock-in count, stock-out count, low stock, out of stock), inventory value (purchase-price based), 14-day activity chart, recent transactions, low-stock notifications, and status summary.
- **Product management (CRUD)**: SKU, name, image, brand, category, description, usage, purchase price, selling price, current stock, minimum stock, unit, status. Search, filter, sort, validation, and auto stock-status.
- **Stock-In (Barang Masuk)**: select product, enter quantity, supplier, purchase price; auto-calculates total purchase value; automatically increases product stock; records history.
- **Stock-Out (Barang Keluar)**: customer sales / damaged / expired / internal use / other; prevents negative stock; auto-calculates sales value for customer sales; records history.
- **Supplier management (CRUD)**: supplier ID, name, contact person, phone, address, notes.
- **Inventory history**: every stock movement (IN / OUT / ADJUSTMENT) with date, transaction ID, product, quantity, previous stock, new stock, notes. Auto-generated, cannot be manually deleted.
- **Reports**: current stock, stock-in, stock-out, low stock, out of stock, inventory value — with date range, category filter, search, summary totals, **CSV export**, and **print**.

### Inventory Business Logic
1. Stock-In **increases** product quantity.
2. Stock-Out **decreases** product quantity.
3. Stock **cannot become negative** (validated centrally).
4. Every movement is **recorded** in history.
5. Product deletion **preserves** all historical transactions.
6. Stock at or below minimum → **Low Stock** status.
7. Zero stock → **Out of Stock** status.
8. All monetary values use **Indonesian Rupiah (IDR)**, formatted as `Rp150.000`.
9. Dates follow **Indonesian formatting** (e.g. `15 Desember 2026`).
10. Historical records stay **consistent** with inventory changes via a single centralized `Inventory` module.

---

## 2. Project Structure

```
alyas-beauty/
├── index.html              # Public storefront
├── admin.html              # Admin dashboard
├── vercel.json             # Vercel deployment config
├── netlify.toml            # Netlify deployment config
├── .nojekyll               # GitHub Pages: skip Jekyll
├── README.md               # This file
├── css/
│   ├── style.css           # Public storefront styles
│   └── admin.css           # Admin dashboard styles
├── js/
│   ├── utils.js            # IDR/date formatting, DOM helpers, toasts, CSV, print
│   ├── storage.js          # localStorage data layer + seed data
│   ├── inventory.js        # Centralized stock engine (single source of truth)
│   ├── products.js         # Catalog rendering, search/filter/sort
│   ├── cart.js             # Cart logic with stock guards
│   ├── main.js             # Storefront orchestration + routing
│   ├── admin.js            # Admin dashboard controller
│   └── reports.js          # Inventory reports, CSV export, print
└── assets/
    └── images/             # SVG product images, hero, and logo
```

---

## 3. Tech Stack

- **HTML5** (semantic markup)
- **CSS3** (custom design tokens, flexbox/grid, responsive, `prefers-reduced-motion`)
- **Vanilla JavaScript (ES6+)** — no frameworks, no bundler, no dependencies
- **localStorage** for persistence (browser-only, demo)
- **Canvas 2D** for the dashboard activity chart
- Fonts loaded from Google Fonts (Playfair Display + Inter)

---

## 4. Running Locally

No build step. Just open the files in a browser.

### Option A — Double-click
1. Extract the ZIP to any folder.
2. Open `index.html` in your browser.

> Note: Some browsers restrict `localStorage` on the `file://` protocol.
> If you see data not persisting, use a local server (Option B).

### Option B — Local server (recommended)

```bash
# Python 3
python3 -m http.server 8000

# or Node (with http-server)
npx http-server -p 8000
```

Then visit:
- Storefront: http://localhost:8000/index.html
- Admin:      http://localhost:8000/admin.html  (login: `admin` / `alya2026`)

---

## 5. Deployment

The project is **fully static** and deploys to any static host. All asset paths are relative.

### Vercel
1. Push the project to a GitHub/GitLab repository.
2. In Vercel, click **New Project** → import the repo.
3. Framework preset: **Other**. Build command: leave empty. Output directory: `.` (root).
4. `vercel.json` is included and applies security headers + pretty URLs automatically.
5. Deploy. Visit the provided URL.

Alternative (CLI):
```bash
npm i -g vercel
vercel        # preview
vercel --prod # production
```

### Netlify
1. Push the project to a Git repository.
2. In Netlify, **Add new site** → **Import an existing project**.
3. Build command: leave empty. Publish directory: `.` (root).
4. `netlify.toml` is included (headers + redirects).
5. Deploy.

Alternative (drag & drop): open Netlify Drop (https://app.netlify.com/drop) and drag the extracted project folder.

### GitHub Pages
1. Create a new GitHub repository and push all files (including the hidden `.nojekyll`).
2. In the repo: **Settings** → **Pages**.
3. Source: **Deploy from a branch**. Branch: `main` / root. Save.
4. Wait ~1 minute. Your site will be at `https://<username>.github.io/<repo>/`.
5. `.nojekyll` ensures the `_`-prefixed files (if any) and the asset structure are served as-is.

> For GitHub Pages project sites, the site is served from `/<repo-name>/`. The app
> uses relative paths and hash-based routing, so it works under a subpath without
> configuration changes.

---

## 6. How the Inventory Logic Works

All stock changes go through `js/inventory.js`. Direct mutation of a product's
`currentStock` elsewhere is intentionally avoided.

```
recordStockIn(product, qty, supplier, price, notes, date)
    -> increases product.currentStock
    -> appends to ab_stock_in
    -> appends to ab_history (type: IN, previousStock, newStock)

recordStockOut(product, qty, category, sellingPrice, notes, date)
    -> validates qty <= currentStock (prevents negative stock)
    -> decreases product.currentStock
    -> appends to ab_stock_out
    -> appends to ab_history (type: OUT)

recordAdjustment(product, newQty, reason)
    -> for manual corrections; still recorded in history as ADJUSTMENT
```

Product deletion removes the product from the catalog but **never** touches
`ab_stock_in`, `ab_stock_out`, or `ab_history` — historical integrity is preserved.

Inventory value in reports uses the **purchase price**:
`Inventory Value = Current Stock × Purchase Price`.

---

## 7. Resetting the Demo Data

The app seeds demonstration data on first load. To reset everything to the
original demo state, open the browser console on either page and run:

```js
Storage.resetAll();
location.reload();
```

To wipe all data (including seed) and start empty:

```js
Object.keys(Storage.KEYS).forEach(k => localStorage.removeItem(Storage.KEYS[k]));
location.reload();
```

---

## 8. Important Security Limitations

This is a **frontend demonstration**. It is **not** a production-ready inventory system.

- **Admin credentials are demonstration-only** and visible in the source code (`admin` / `alya2026`).
- **Authentication uses `localStorage`** — trivially bypassable, not secure.
- **Data is stored in the browser** (per-device, per-browser). Different devices and different users do **not** share inventory data.
- **Browser data can be cleared** by the user, by storage limits, or by private/incognito mode.
- **No server-side validation** exists; all logic runs client-side and can be tampered with.
- **No real payment or shipping integration** — checkout is a demonstration that only decrements stock.

For real multi-user business deployment, this application should be rebuilt with:
- A backend API (Node/Express, Django, Laravel, etc.)
- A relational database (MySQL or PostgreSQL) with transactional integrity
- Server-side authentication and role-based authorization (JWT / sessions)
- Server-side stock validation and audit logging
- A real payment gateway and shipping integration
- Regular database backups

---

## 9. Browser Support

Tested on recent versions of Chrome, Firefox, Edge, and Safari. Uses standard
ES6+ features, `localStorage`, `Canvas 2D`, `fetch`-free Blob downloads, and
CSS grid/flexbox. No WebGPU dependency — the app is fully functional without it.

---

## 10. License & Attribution

This project is provided as a demonstration. Product images are SVG placeholders
generated in the brand palette. Brand names used inside the demo data
(Alya's Couture, Lumière, Botanica Glow, Atelier Alya, Maison Alya) are
fictional. Testimonials are illustrative.

© 2026 Alya's Beauty (demo project).
