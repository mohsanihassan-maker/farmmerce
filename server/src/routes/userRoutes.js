const express = require('express');
const { getAllUsers, updateUserRole } = require('../controllers/userController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

// Get all users (Admin only)
router.get('/', authenticateToken, requireRole('ADMIN'), getAllUsers);

// Update user role (Admin only)
router.patch('/:id/role', authenticateToken, requireRole('ADMIN'), updateUserRole);

module.exports = router;
