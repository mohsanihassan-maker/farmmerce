const express = require('express');
const { generateBatchQR, getBatchJourney, addEvent } = require('../controllers/traceabilityController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// Public: Anyone can scan/view a journey
router.get('/:code', getBatchJourney);

// Protected: Farmers generate batches
router.post('/generate', authenticateToken, requireRole(['FARMER', 'ADMIN']), generateBatchQR);

// Protected: Logistics/Farmers add events
router.post('/:batchId/events', authenticateToken, addEvent);

module.exports = router;
