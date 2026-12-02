import express from 'express';
import prisma from '../utils/prisma';
import { generateMarketplacePlan, plannerInput, PlannerInputError } from '../utils/mealPlanner';

const router = express.Router();

// GET /api/recipes - List all recipes
router.get('/', async (req, res) => {
    try {
        const recipes = await prisma.recipe.findMany({
            include: { ingredients: true }
        });
        res.json(recipes);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch recipes' });
    }
});

// POST /api/recipes - Create a new recipe
router.post('/', async (req, res) => {
    try {
        const { title, description, instructions, imageUrl, servings, mealType, ingredients } = req.body;

        if (!title || !ingredients || !Array.isArray(ingredients)) {
            return res.status(400).json({ error: 'Title and ingredients are required' });
        }

        const recipe = await prisma.recipe.create({
            data: {
                title,
                description,
                instructions,
                imageUrl,
                servings: parseInt(servings) || 4,
                mealType: mealType || 'LUNCH',
                ingredients: {
                    create: ingredients.map((ing: any) => ({
                        name: ing.name,
                        productKeyword: ing.productKeyword,
                        quantity: Math.max(1, Math.round(Number(ing.quantity) || 1))
                    }))
                }
            },
            include: { ingredients: true }
        });

        res.json(recipe);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to create recipe' });
    }
});

// DELETE /api/recipes/:id - Delete a recipe
router.delete('/:id', async (req, res) => {
    try {
        const recipeId = parseInt(req.params.id, 10);
        if (!Number.isSafeInteger(recipeId) || recipeId <= 0) {
            return res.status(400).json({ error: 'Invalid recipe ID' });
        }
        await prisma.$transaction([
            prisma.ingredient.deleteMany({ where: { recipeId } }),
            prisma.recipe.delete({ where: { id: recipeId } })
        ]);
        res.json({ message: 'Recipe deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to delete recipe' });
    }
});

// POST /api/recipes/seed - Idempotent helper to populate sample recipes
router.post('/seed', async (req, res) => {
    try {
        const samples = [
            {
                title: 'Fresh Tomato Basil Pasta',
                description: 'A simple, fresh classic.',
                instructions: 'Boil pasta. Chop tomatoes and basil. Mix with oil and serve.',
                imageUrl: 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=60',
                ingredients: [
                    { name: 'Fresh Tomatoes', productKeyword: 'tomato', quantity: 2 },
                    { name: 'Spinach / Greens', productKeyword: 'spinach', quantity: 1 }
                ]
            },
            {
                title: 'Vegetable Stir Fry',
                description: 'Healthy and quick dinner.',
                instructions: 'Chop all veggies. Stir fry in hot pan with seasoning.',
                imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=60',
                ingredients: [
                    { name: 'Onions', productKeyword: 'onion', quantity: 1 },
                    { name: 'Peppers', productKeyword: 'pepper', quantity: 2 }
                ]
            }
        ];

        for (const s of samples) {
            const exists = await prisma.recipe.findFirst({ where: { title: s.title } });
            if (!exists) {
                await prisma.recipe.create({
                    data: {
                        title: s.title,
                        description: s.description,
                        instructions: s.instructions,
                        imageUrl: s.imageUrl,
                        ingredients: { create: s.ingredients }
                    }
                });
            }
        }
        res.json({ message: 'Seeded recipes' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to seed recipes' });
    }
});

const FALLBACK_RECIPES = [
    {
        id: 1,
        title: 'Yam and Egg Sauce',
        description: 'Boiled yam with scrambled egg sauce.',
        instructions: 'Boil yam until soft. Fry eggs with tomatoes and peppers.',
        imageUrl: 'https://images.unsplash.com/photo-1593106578502-27f50a41dcf2?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=60',
        servings: 4,
        mealType: 'BREAKFAST',
        ingredients: [
            { id: 1, name: 'Yam', productKeyword: 'Yam', quantity: 1 },
            { id: 2, name: 'Eggs', productKeyword: 'Egg', quantity: 1 },
            { id: 3, name: 'Pepper Mix', productKeyword: 'Pepper', quantity: 1 },
            { id: 4, name: 'Onions', productKeyword: 'Onion', quantity: 1 }
        ]
    },
    {
        id: 2,
        title: 'Akara & Ogi',
        description: 'Fried bean cakes with fermented corn pudding.',
        instructions: 'Peel beans, blend with onions and peppers. Fry in hot oil. Serve with hot Ogi.',
        imageUrl: 'https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?ixlib=rb-4.2.1&auto=format&fit=crop&w=800&q=60',
        servings: 4,
        mealType: 'BREAKFAST',
        ingredients: [
            { id: 5, name: 'Beans', productKeyword: 'Beans', quantity: 1 },
            { id: 6, name: 'Onions', productKeyword: 'Onion', quantity: 1 },
            { id: 7, name: 'Pepper Mix', productKeyword: 'Pepper', quantity: 1 },
            { id: 8, name: 'Palm Oil', productKeyword: 'Palm Oil', quantity: 1 }
        ]
    },
    {
        id: 3,
        title: 'Village Rice & Chicken',
        description: 'Classic local rice with spicy chicken stew.',
        instructions: 'Parboil rice. Fry chicken. Make stew with tomatoes and peppers. Mix.',
        imageUrl: 'https://images.unsplash.com/photo-1574484284002-952d92456975?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=60',
        servings: 4,
        mealType: 'LUNCH',
        ingredients: [
            { id: 9, name: 'Ofada Rice', productKeyword: 'Rice', quantity: 1 },
            { id: 10, name: 'Chicken', productKeyword: 'Chicken', quantity: 1 },
            { id: 11, name: 'Pepper Mix', productKeyword: 'Pepper', quantity: 1 },
            { id: 12, name: 'Onions', productKeyword: 'Onion', quantity: 1 },
            { id: 13, name: 'Palm Oil', productKeyword: 'Palm Oil', quantity: 1 }
        ]
    },
    {
        id: 4,
        title: 'Egusi Soup with Eba',
        description: 'Rich melon seed soup served with Eba (Garri).',
        instructions: 'Make Eba with hot water. Fry egusi in palm oil with peppers and crayfish. Add spinach.',
        imageUrl: 'https://images.unsplash.com/photo-1604329760661-e71dc83f8f1a?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=60',
        servings: 4,
        mealType: 'LUNCH',
        ingredients: [
            { id: 14, name: 'Garri', productKeyword: 'Garri', quantity: 2 },
            { id: 15, name: 'Egusi', productKeyword: 'Egusi', quantity: 1 },
            { id: 16, name: 'Palm Oil', productKeyword: 'Palm Oil', quantity: 1 },
            { id: 17, name: 'Spinach', productKeyword: 'Spinach', quantity: 1 },
            { id: 18, name: 'Crayfish', productKeyword: 'Crayfish', quantity: 1 },
            { id: 19, name: 'Pepper Mix', productKeyword: 'Pepper', quantity: 1 }
        ]
    },
    {
        id: 5,
        title: 'Okra Soup with Beef',
        description: 'Delicious Okra soup with beef chunks.',
        instructions: 'Boil beef with spices. Add chopped okra and palm oil. Cook for 5 mins.',
        imageUrl: 'https://images.unsplash.com/photo-1547592180-85f173990554?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=60',
        servings: 4,
        mealType: 'DINNER',
        ingredients: [
            { id: 20, name: 'Okra', productKeyword: 'Okra', quantity: 1 },
            { id: 21, name: 'Beef', productKeyword: 'Beef', quantity: 1 },
            { id: 22, name: 'Palm Oil', productKeyword: 'Palm Oil', quantity: 1 },
            { id: 23, name: 'Crayfish', productKeyword: 'Crayfish', quantity: 1 },
            { id: 24, name: 'Pepper Mix', productKeyword: 'Pepper', quantity: 1 }
        ]
    },
    {
        id: 6,
        title: 'Fruit Salad Deluxe',
        description: 'A refreshing mix of watermelon and pineapple.',
        instructions: 'Cube watermelon and pineapple. Chill and serve.',
        imageUrl: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=60',
        servings: 4,
        mealType: 'DINNER',
        ingredients: [
            { id: 25, name: 'Watermelon', productKeyword: 'Watermelon', quantity: 1 },
            { id: 26, name: 'Pineapple', productKeyword: 'Pineapple', quantity: 1 }
        ]
    }
];

const FALLBACK_PRODUCTS = [
    { id: 101, name: 'White Yam', price: 2500, stock: 25, unit: 'tuber', categoryName: 'Tubers', imageUrl: 'https://images.unsplash.com/photo-1593106578502-27f50a41dcf2?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 1, name: 'Green Acres Co-op' } },
    { id: 102, name: 'Eggs (Half Dozen)', price: 800, stock: 80, unit: 'pack', categoryName: 'Livestock', imageUrl: 'https://images.unsplash.com/photo-1569288063643-5d29054b0125?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 2, name: "Mama Sarah's Garden" } },
    { id: 103, name: 'Pepper Mix (Small)', price: 500, stock: 120, unit: 'pack', categoryName: 'Vegetables', imageUrl: 'https://images.unsplash.com/photo-1563565375-f3fdf5dbc239?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 1, name: 'Green Acres Co-op' } },
    { id: 104, name: 'Onions', price: 600, stock: 80, unit: 'kg', categoryName: 'Vegetables', imageUrl: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 1, name: 'Green Acres Co-op' } },
    { id: 105, name: 'Beans (Oloyin)', price: 3000, stock: 50, unit: 'kg', categoryName: 'Grains', imageUrl: 'https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 3, name: "Joe's Organic Farm" } },
    { id: 106, name: 'Palm Oil', price: 1800, stock: 40, unit: 'liter', categoryName: 'Oils', imageUrl: 'https://images.unsplash.com/photo-1620706857370-e1b9770e8bb1?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 1, name: 'Green Acres Co-op' } },
    { id: 107, name: 'Local Rice (Ofada)', price: 4500, stock: 100, unit: 'kg', categoryName: 'Grains', imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 3, name: "Joe's Organic Farm" } },
    { id: 108, name: 'Chicken Parts (1kg)', price: 2500, stock: 40, unit: 'kg', categoryName: 'Livestock', imageUrl: 'https://images.unsplash.com/photo-1587593810167-a84920ea0781?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 2, name: "Mama Sarah's Garden" } },
    { id: 109, name: 'Garri (Cup)', price: 150, stock: 300, unit: 'cup', categoryName: 'Grains', imageUrl: 'https://images.unsplash.com/photo-1627308595229-7830a5c91f9f?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 2, name: "Mama Sarah's Garden" } },
    { id: 110, name: 'Egusi (Melon Seeds)', price: 1500, stock: 60, unit: 'cup', categoryName: 'Vegetables', imageUrl: 'https://images.unsplash.com/photo-1515543904379-3d757afe726e?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 1, name: 'Green Acres Co-op' } },
    { id: 111, name: 'Fresh Spinach (Efo)', price: 500, stock: 50, unit: 'bundle', categoryName: 'Vegetables', imageUrl: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 3, name: "Joe's Organic Farm" } },
    { id: 112, name: 'Ground Crayfish', price: 1000, stock: 100, unit: 'cup', categoryName: 'Spices', imageUrl: 'https://plus.unsplash.com/premium_photo-1675252369719-dd52bc69c3df?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 2, name: "Mama Sarah's Garden" } },
    { id: 113, name: 'Okra', price: 400, stock: 40, unit: 'basket', categoryName: 'Vegetables', imageUrl: 'https://images.unsplash.com/photo-1425543103986-226d3d8d13d8?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 3, name: "Joe's Organic Farm" } },
    { id: 114, name: 'Beef Chunks (500g)', price: 2000, stock: 50, unit: 'pack', categoryName: 'Livestock', imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 3, name: "Joe's Organic Farm" } },
    { id: 115, name: 'Sweet Watermelon', price: 1500, stock: 25, unit: 'fruit', categoryName: 'Fruits', imageUrl: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 2, name: "Mama Sarah's Garden" } },
    { id: 116, name: 'Pineapples', price: 1000, stock: 45, unit: 'fruit', categoryName: 'Fruits', imageUrl: 'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=400&q=80', availableFrom: null, farmer: { id: 2, name: "Mama Sarah's Garden" } }
];

// Read-only calculation: recipe ingredients resolve to actual food listings.
router.post('/generate-plan', async (req, res) => {
    try {
        const {budget,days}=plannerInput(req.body);
        let recipes: any[] = [];
        let products: any[] = [];
        try {
            [recipes,products]=await Promise.all([
                prisma.recipe.findMany({include:{ingredients:true}}),
                prisma.product.findMany({where:{stock:{gt:0}},select:{id:true,name:true,price:true,stock:true,unit:true,categoryName:true,imageUrl:true,availableFrom:true,farmer:{select:{id:true,name:true}}}})
            ]);
        } catch (dbErr) {
            console.warn('Database unreachable for meal planner; using seeded catalogue fallback.');
            recipes = FALLBACK_RECIPES;
            products = FALLBACK_PRODUCTS;
        }
        res.json(generateMarketplacePlan(recipes,products,budget,days));
    } catch(error) {
        if(error instanceof PlannerInputError)return void res.status(400).json({error:error.message});
        console.error('Meal planning failed',error);
        res.status(503).json({error:'The marketplace meal plan could not be generated. Please retry.'});
    }
});

export default router;
