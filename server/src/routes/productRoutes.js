const express = require('express');
const { createProduct, getProducts, getProductById, updateProductStock } = require('../controllers/productController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// Public: View all products
router.get('/', getProducts);
router.get('/:id', getProductById);

// Protected: Farmers/Admins can add products
router.post('/', authenticateToken, requireRole('FARMER'), createProduct);

// Protected: Update Stock
router.patch('/:id/stock', authenticateToken, updateProductStock);

module.exports = router;
