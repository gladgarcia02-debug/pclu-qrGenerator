/**
 * routes/qrRoutes.js
 * --------------------
 * Maps URLs + HTTP verbs to controller functions. Keeping routing
 * separate from controller logic means server.js stays tiny and this
 * file gives a one-glance map of every endpoint the app exposes.
 */

const express = require('express');
const router = express.Router();

const qrController = require('../controllers/qrController');
const { validateQRInput } = require('../middleware/validateInput');

// Show the form (GET, no data yet)
router.get('/', qrController.renderHome);

// Handle form submission: validate first, then generate the QR code
router.post('/generate', validateQRInput, qrController.generateQR);

// Stream a real PNG file back for the user to save
router.get('/download', qrController.downloadQR);

module.exports = router;
