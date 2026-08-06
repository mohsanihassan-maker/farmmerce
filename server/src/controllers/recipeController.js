const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const getRecipes = async (req, res) => {
    try {
        const recipes = await prisma.recipe.findMany({
            include: { ingredients: true }
        });

        // Fallback Mock Data if empty (since we don't have seed data script running)
        if (recipes.length === 0) {
            return res.json([
                {
                    id: 1,
                    name: "Roasted Root Vegetables",
                    description: "A healthy and hearty side dish.",
                    prepTime: 45,
                    difficulty: "Easy",
                    image: "https://images.unsplash.com/photo-1592119747782-d8c12165343d?auto=format&fit=crop&q=80&w=800",
                    ingredients: [
                        { name: "Carrots", quantity: "4 large" },
                        { name: "Potatoes", quantity: "3 medium" },
                        { name: "Olive Oil", quantity: "2 tbsp" }
                    ],
                    estimatedCost: 4500
                },
                {
                    id: 2,
                    name: "Fresh Kale Salad",
                    description: "Crispy kale with a lemon vinaigrette.",
                    prepTime: 15,
                    difficulty: "Easy",
                    image: "https://images.unsplash.com/photo-1524179091875-bf9055f446ce?auto=format&fit=crop&q=80&w=800",
                    ingredients: [
                        { name: "Kale", quantity: "1 bunch" },
                        { name: "Lemon", quantity: "1" },
                        { name: "Almonds", quantity: "1/4 cup" }
                    ],
                    estimatedCost: 3200
                }
            ]);
        }

        res.json(recipes);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching recipes' });
    }
};

const createRecipe = async (req, res) => {
    try {
        const { name, description, instructions, prepTime, difficulty, ingredients } = req.body;
        const recipe = await prisma.recipe.create({
            data: {
                name, description, instructions, prepTime: parseInt(prepTime), difficulty,
                ingredients: {
                    create: ingredients // expects array of { name, quantity }
                }
            },
            include: { ingredients: true }
        });
        res.status(201).json(recipe);
    } catch (error) {
        res.status(500).json({ message: 'Error creating recipe' });
    }
}

// Suggest recipes based on budget
const suggestRecipes = async (req, res) => {
    try {
        const { budget } = req.query; // e.g. ?budget=20000

        // Mock data from getRecipes (duplicated here for simplicity until we have a real DB seed)
        const mockRecipes = [
            {
                id: 1,
                name: "Roasted Root Vegetables",
                description: "A healthy and hearty side dish.",
                prepTime: 45,
                difficulty: "Easy",
                image: "https://images.unsplash.com/photo-1592119747782-d8c12165343d?auto=format&fit=crop&q=80&w=800",
                ingredients: [
                    { name: "Carrots", quantity: "4 large" },
                    { name: "Potatoes", quantity: "3 medium" },
                    { name: "Olive Oil", quantity: "2 tbsp" }
                ],
                estimatedCost: 4500
            },
            {
                id: 2,
                name: "Fresh Kale Salad",
                description: "Crispy kale with a lemon vinaigrette.",
                prepTime: 15,
                difficulty: "Easy",
                image: "https://images.unsplash.com/photo-1524179091875-bf9055f446ce?auto=format&fit=crop&q=80&w=800",
                ingredients: [
                    { name: "Kale", quantity: "1 bunch" },
                    { name: "Lemon", quantity: "1" },
                    { name: "Almonds", quantity: "1/4 cup" }
                ],
                estimatedCost: 3200
            },
            {
                id: 3,
                name: "Jollof Rice & Chicken",
                description: "Classic Nigerian dish with grilled chicken.",
                prepTime: 60,
                difficulty: "Medium",
                image: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f1a?auto=format&fit=crop&q=80&w=800",
                ingredients: [
                    { name: "Rice", quantity: "4 cups" },
                    { name: "Chicken", quantity: "1kg" },
                    { name: "Tomatoes", quantity: "500g" }
                ],
                estimatedCost: 8500
            },
            {
                id: 4,
                name: "Yam Porridge",
                description: "Delicious yam pottage with vegetables.",
                prepTime: 30,
                difficulty: "Easy",
                image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&q=80&w=800",
                ingredients: [
                    { name: "Yam", quantity: "1 tuber" },
                    { name: "Palm Oil", quantity: "1 cup" },
                    { name: "Vegetables", quantity: "1 bunch" }
                ],
                estimatedCost: 4000
            }
        ];

        let recipes = await prisma.recipe.findMany({
            include: { ingredients: true }
        });

        if (recipes.length === 0) {
            recipes = mockRecipes;
        }

        if (budget) {
            const budgetVal = parseFloat(budget);
            // Filter where estimatedCost is less than or equal to budget
            // Note: In real app, we would sum ingredient costs dynamically from Product table
            recipes = recipes.filter(r => (r.estimatedCost || 0) <= budgetVal);
        }

        res.json(recipes);
    } catch (error) {
        console.error("Error suggesting recipes:", error);
        res.status(500).json({ message: 'Error suggesting recipes' });
    }
}

module.exports = { getRecipes, createRecipe, suggestRecipes };
