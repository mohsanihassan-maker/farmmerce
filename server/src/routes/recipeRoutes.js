const express = require('express');
const { getRecipes, createRecipe, suggestRecipes } = require('../controllers/recipeController');
const { authenticateToken, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getRecipes);
router.get('/suggest', suggestRecipes);
router.post('/', authenticateToken, requireRole('ADMIN'), createRecipe); // Only Admin currently adds recipes

module.exports = router;
