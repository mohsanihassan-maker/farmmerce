import React, { useState, useEffect } from 'react';
import { ChefHat, Clock, DollarSign, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';

const RecipeCard = ({ recipe }) => {
    const { addToCart } = useCart();

    const handleAddIngredients = () => {
        // Find products matching ingredients (Simplified logic)
        // For visual feedback only right now
        alert(`Added ingredients for ${recipe.name} to list!`);
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-neutral-100 overflow-hidden hover:shadow-md transition-shadow group">
            <div className="h-48 relative overflow-hidden">
                <img src={recipe.image} alt={recipe.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute top-3 right-3 bg-white/90 backdrop-blur px-2 py-1 rounded-lg text-xs font-bold shadow-sm">
                    {recipe.difficulty}
                </div>
            </div>
            <div className="p-6">
                <h3 className="text-xl font-bold text-neutral-800 mb-2">{recipe.name}</h3>
                <p className="text-neutral-500 text-sm mb-4 line-clamp-2">{recipe.description}</p>

                <div className="flex items-center gap-4 text-sm text-neutral-600 mb-6">
                    <div className="flex items-center gap-1">
                        <Clock size={16} className="text-primary" />
                        <span>{recipe.prepTime} min</span>
                    </div>
                    <div className="flex items-center gap-1">
                        <DollarSign size={16} className="text-secondary" />
                        <span>Est. ${recipe.estimatedCost?.toFixed(2)}</span>
                    </div>
                </div>

                <div className="space-y-2 mb-6">
                    <p className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Ingredients</p>
                    <ul className="text-sm text-neutral-600 space-y-1">
                        {recipe.ingredients.map((ing, i) => (
                            <li key={i} className="flex justify-between">
                                <span>{ing.name}</span>
                                <span className="text-neutral-400">{ing.quantity}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <button
                    onClick={handleAddIngredients}
                    className="w-full py-3 border border-primary text-primary hover:bg-primary hover:text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
                >
                    <Plus size={18} />
                    Add Meal to Plan
                </button>
            </div>
        </div>
    )
}

const MealPlanner = () => {
    const [recipes, setRecipes] = useState([]);
    const [budget, setBudget] = useState(50);

    useEffect(() => {
        const fetchRecipes = async () => {
            try {
                const res = await fetch('http://localhost:5000/api/recipes');
                if (res.ok) setRecipes(await res.json());
            } catch (e) {
                console.error(e);
            }
        };
        fetchRecipes();
    }, []);

    return (
        <div className="min-h-screen bg-neutral-50 px-6 py-12">
            <div className="container mx-auto">
                <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
                    <div>
                        <h1 className="text-3xl font-bold text-primary">Meal Planner</h1>
                        <p className="text-neutral-500">Plan your week with budget-friendly fresh recipes.</p>
                    </div>

                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-neutral-100 flex items-center gap-4">
                        <div className="w-12 h-12 bg-secondary/20 rounded-xl flex items-center justify-center text-secondary">
                            <DollarSign size={24} />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-neutral-400 uppercase">Weekly Budget</label>
                            <div className="flex items-center gap-2">
                                <input
                                    type="range"
                                    min="20"
                                    max="200"
                                    value={budget}
                                    onChange={(e) => setBudget(e.target.value)}
                                    className="w-32 accent-primary"
                                />
                                <span className="font-bold text-lg text-neutral-800">${budget}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {recipes.map(recipe => (
                        <RecipeCard key={recipe.id} recipe={recipe} />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default MealPlanner;
