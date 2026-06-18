/**
 * controllers/qrController.js
 * -----------------------------
 * The "C" in MVC. Controllers are the middlemen: they read the
 * request, ask the Model to do the actual work, and decide what
 * the View should show. They never talk to the qrcode library
 * directly — that's the Model's job — which keeps this file thin
 * and easy to follow.
 */

const {
  formatQRData,
  generateQRCodeDataURL,
  generateQRCodeBuffer,
} = require('../models/qrModel');

/**
 * GET /
 * Renders the empty form on first visit. No QR code yet, no errors yet.
 */
function renderHome(req, res) {
  res.render('index', {
    errors: [],
    qrImage: null,
    encodedData: null,
    formData: {},
  });
}

/**
 * POST /generate
 * Runs only after `validateQRInput` middleware has confirmed the
 * input is well-formed. Builds the final string to encode, generates
 * the QR code as a Data URL, and re-renders the same page with the
 * result section now populated.
 */
async function generateQR(req, res) {
  try {
    const { qrType, qrText, qrSize } = req.body;

    // Turn "5551234567" + type "phone" into "tel:5551234567", etc.
    const encodedData = formatQRData(qrType, qrText);
    const width = qrSize ? parseInt(qrSize, 10) : 300;

    // Ask the model for a ready-to-display base64 image.
    const qrImage = await generateQRCodeDataURL(encodedData, { width });

    res.render('index', {
      errors: [],
      qrImage,
      encodedData,
      formData: req.body,
    });
  } catch (err) {
    // Anything unexpected (e.g. the encoding library throwing because
    // the input is too large for a QR code's data capacity) lands here
    // instead of crashing the server.
    console.error('QR generation failed:', err);
    res.status(500).render('index', {
      errors: [{ msg: 'Something went wrong while generating your QR code. Please try again.' }],
      qrImage: null,
      encodedData: null,
      formData: req.body,
    });
  }
}

/**
 * GET /download?data=...&size=...
 * Regenerates the exact same QR code server-side as a raw PNG buffer
 * and streams it back with headers that force the browser to save it
 * as a real qrcode.png file (instead of just navigating to an image).
 *
 * We regenerate rather than re-using the data URL from the page
 * because it keeps the route stateless and reusable independently
 * (e.g. it could be linked to directly, bookmarked, or hit from an API).
 */
async function downloadQR(req, res) {
  try {
    const { data, size } = req.query;

    if (!data || !data.trim()) {
      return res.status(400).send('Missing "data" query parameter for QR code download.');
    }

    const width = size ? parseInt(size, 10) : 300;
    const buffer = await generateQRCodeBuffer(data, { width });

    res.set({
      'Content-Type': 'image/png',
      'Content-Disposition': 'attachment; filename="qrcode.png"',
      'Content-Length': buffer.length,
    });
    res.send(buffer);
  } catch (err) {
    console.error('QR download failed:', err);
    res.status(500).send('Failed to generate the QR code file for download.');
  }
}

module.exports = { renderHome, generateQR, downloadQR };
