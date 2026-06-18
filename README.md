<<<<<<< HEAD
# QR Code Generator

A full-stack QR code generator built with **Node.js**, **Express.js**, and **EJS**, following the **MVC** (Model–View–Controller) pattern. Generate standard, permanent QR codes from text, URLs, emails, or phone numbers, preview them instantly, and download them as PNG images.

---

## Features

- Generate QR codes for **plain text, URLs, email addresses, and phone numbers**
- Produces **standard static QR codes** — they never expire and work with any QR scanner or phone camera, with no third-party service or account involved
- Instant preview after submission (no page reload delay, no extra request)
- One-click **download as a real PNG file**
- Server-side input validation (with helpful, specific error messages) plus light client-side UX touches
- Clean separation of concerns: routes → controllers → models → views
- Responsive, modern UI that works on mobile and desktop

---

## Tech Stack

| Layer | Technology |
|---|---|
| Server | Node.js + Express.js |
| Templating | EJS |
| QR generation | [`qrcode`](https://www.npmjs.com/package/qrcode) npm package |
| Validation | [`express-validator`](https://www.npmjs.com/package/express-validator) |
| Styling | Hand-written CSS (no framework) |

---

## Project Structure

```
qr-code-generator/
├── server.js                  # App entry point — config, middleware, start
├── package.json
├── routes/
│   └── qrRoutes.js            # URL → controller mapping
├── controllers/
│   └── qrController.js        # Request handling, talks to the model
├── models/
│   └── qrModel.js             # QR generation + data-formatting logic
├── middleware/
│   └── validateInput.js       # express-validator rules for the form
├── views/
│   ├── index.ejs              # Main page: form + result panel
│   ├── error.ejs              # 404 / 500 error page
│   └── partials/
│       ├── header.ejs         # <head>, fonts, top nav
│       └── footer.ejs         # footer + script tag
└── public/
    ├── css/
    │   └── style.css          # All styling
    └── js/
        └── script.js          # Client-side UX (no validation logic)
```

This maps directly onto MVC:

- **Model** → `models/qrModel.js` (and the validation rules in `middleware/`, which protect the model's inputs)
- **View** → everything in `views/` and `public/`
- **Controller** → `controllers/qrController.js`, wired up by `routes/qrRoutes.js`

---

## Setup Instructions

### 1. Prerequisites
- [Node.js](https://nodejs.org/) v16 or later (includes npm)

### 2. Install dependencies
From the project root:
```bash
npm install
```
This installs `express`, `ejs`, `qrcode`, and `express-validator` (listed in `package.json`).

### 3. Run the app

**Production / simple start:**
```bash
npm start
```

**Development (auto-restarts on file changes, requires `nodemon`):**
```bash
npm run dev
```

### 4. Open it in your browser
```
http://localhost:3000
```

The port can be overridden with an environment variable:
```bash
PORT=4000 npm start
```

---

## How It Works (file by file)

### `server.js`
The application's entry point. It:
1. Configures EJS as the view engine and points it at `views/`.
2. Adds `express.urlencoded()` so form submissions land in `req.body`.
3. Serves `public/` as static files (CSS/JS reachable at `/css/...`, `/js/...`).
4. Mounts all routes from `routes/qrRoutes.js`.
5. Registers a 404 handler and a global error-handling middleware (the one with 4 arguments `(err, req, res, next)`), so unexpected errors render a friendly page instead of crashing the process.

### `routes/qrRoutes.js`
A small Express `Router` with three endpoints:
- `GET /` → show the empty form (`qrController.renderHome`)
- `POST /generate` → validate (`validateQRInput` middleware), then generate (`qrController.generateQR`)
- `GET /download` → stream back a real PNG file (`qrController.downloadQR`)

### `middleware/validateInput.js`
Server-side validation using `express-validator`. Rules:
- `qrType` must be one of `text`, `url`, `email`, `phone`.
- `qrText` must not be empty and must be ≤ 2000 characters (a generous, practical ceiling — extremely long input also makes a QR code so dense it becomes hard to scan).
- A `.custom()` validator then applies **type-specific** checks: a real-looking email pattern for `email`, a phone-number pattern for `phone`, and a domain/URL pattern for `url`.
- If anything fails, the form re-renders immediately with status `400`, the specific error messages, and the user's previously-typed values preserved (so nothing is lost).

### `models/qrModel.js`
The core logic, deliberately framework-agnostic:
- `formatQRData(type, text)` — converts raw input into the string that actually gets encoded. For example, a phone number `5551234567` becomes `tel:5551234567`, and an email becomes `mailto:...`. These standard URI prefixes are what makes a phone offer to *call* or *email* directly after scanning, instead of just showing plain text.
- `generateQRCodeDataURL(data, options)` — uses the `qrcode` package to produce a base64 PNG `data:` URL, ideal for dropping straight into an `<img src="...">` with zero extra requests.
- `generateQRCodeBuffer(data, options)` — produces the same image as a raw PNG `Buffer`, used for the actual file download.
- Both generation functions use `errorCorrectionLevel: 'H'` (the highest tier), which adds redundancy so the code still scans correctly even if it's printed small, slightly damaged, or partially obscured.

### `controllers/qrController.js`
The glue between requests and the model:
- `renderHome` — renders the blank form.
- `generateQR` — pulls `qrType`/`qrText`/`qrSize` out of `req.body`, calls the model to format the data and generate the image, then re-renders `index.ejs` with the result. Wrapped in `try/catch` so a generation failure shows a friendly error instead of a stack trace.
- `downloadQR` — reads `data` and `size` from the query string, regenerates the PNG as a `Buffer`, and sends it with `Content-Disposition: attachment`, which tells the browser to save it as a file (`qrcode.png`) rather than just displaying it.

### `views/index.ejs`
The single page the user interacts with, split into two panels:
- **Left panel** — the form: a segmented "type" control (Text/URL/Email/Phone implemented as styled radio buttons), the content input, a size selector, and the submit button. Any validation errors are listed at the top.
- **Right panel** — the result: either a placeholder (before generation) or the actual `<img>` of the QR code, the exact string that was encoded, a **Download PNG** button, and a "Start over" link.

### `views/partials/header.ejs` / `footer.ejs`
Shared HTML shell (document `<head>`, fonts, top bar, footer, script tag) included by every page via EJS's `<%- include(...) %>`, so there's no duplicated boilerplate between `index.ejs` and `error.ejs`.

### `views/error.ejs`
A single reusable template for both 404 ("page not found") and 500 ("server error") responses, driven by the `statusCode`/`message` values passed in from `server.js`.

### `public/css/style.css`
All visual styling, using CSS variables for the color/typography system and a responsive two-column grid (`.workspace`) that collapses to one column under 860px. No external CSS framework — kept dependency-free and easy to customize.

### `public/js/script.js`
Purely cosmetic client-side behavior — **not** a substitute for server-side validation:
- Updates the input's placeholder, helper text, and HTML `type` (`url`/`email`/`tel`/`text`) when the user switches the content type, so the on-screen keyboard and basic browser hinting match what's expected.
- Shows a "Generating…" state on the submit button while the form posts.

---

## Why the QR Codes Don't Expire

These QR codes are **static** — the entire piece of content (the URL, email, phone number, or text) is encoded directly into the pattern of black-and-white squares itself. There is no shortened link, no database lookup, and no third-party redirect service involved. That means:
- They will keep working **forever**, even if this app is taken offline.
- They are scannable by **any** standard QR reader or smartphone camera.
- There is nothing to "expire," because nothing is being looked up remotely when scanned.

(The trade-off is that very long text produces a denser, more complex-looking QR code — which is why the form caps input at 2000 characters.)

---

## Possible Next Steps

- Add a color picker for custom foreground/background colors (the `qrcode` library already supports this via the `color` option in `models/qrModel.js`).
- Add a logo-overlay option (requires compositing with a library like `sharp`).
- Persist generated codes to a database if you want a "history" page.
- Add rate limiting (e.g. `express-rate-limit`) if deploying this publicly.
=======
# pclu-qrGenerator
a permanent qrcode generator, no expiry just qrcode
>>>>>>> e78bd8e313bf7ac8c6641d2f065773c047dbceba
