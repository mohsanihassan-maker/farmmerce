import React, { useState } from 'react';
import { Search, ShoppingBag, Truck, Leaf, ChevronRight, Star, Heart, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const Home = () => {
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState('');
    const [mealCategory, setMealCategory] = useState("All");

    const categories = [
        { name: 'Vegetables', icon: '🥬', color: 'bg-accent', textColor: 'text-primary' },
        { name: 'Fruits', icon: '🍎', color: 'bg-brand-pink', textColor: 'text-brand-maroon' },
        { name: 'Tubers', icon: '🥔', color: 'bg-secondary', textColor: 'text-primary' },
        { name: 'Oils & Spices', icon: '🌶️', color: 'bg-earthy-peach', textColor: 'text-earthy-russet' },
        { name: 'Meat & Poultry', icon: '🍗', color: 'bg-brand-coral', textColor: 'text-white' },
        { name: 'Dairy & Eggs', icon: '🥚', color: 'bg-brand-maroon/10', textColor: 'text-brand-maroon' },
    ];

    const featuredProducts = [
        { id: 1, name: 'Fresh Tomatoes', price: '₦12,500', unit: 'Basket (40kg)', image: '🍅', discount: '15% OFF', cardBg: 'bg-brand-red/5', btnColor: 'text-brand-red bg-brand-red/10 hover:bg-brand-red hover:text-white' },
        { id: 2, name: 'Irish Potatoes', price: '₦8,000', unit: 'Bag (25kg)', image: '🥔', discount: '10% OFF', cardBg: 'bg-secondary/10', btnColor: 'text-neutral-800 bg-secondary/20 hover:bg-secondary hover:text-neutral-900' },
        { id: 3, name: 'Palm Oil', price: '₦22,000', unit: '25L Keg', image: '🛢️', discount: null, cardBg: 'bg-earthy-russet/5', btnColor: 'text-earthy-russet bg-earthy-russet/10 hover:bg-earthy-russet hover:text-white' },
        { id: 4, name: 'Sweet Yams', price: '₦4,500', unit: '5 Tubers', image: '🍠', discount: '5% OFF', cardBg: 'bg-accent/10', btnColor: 'text-primary bg-accent/20 hover:bg-primary hover:text-white' },
    ];

    const handleSearch = (e) => {
        e.preventDefault();
        if (searchTerm.trim()) {
            navigate(`/marketplace?search=${encodeURIComponent(searchTerm)}`);
        }
    };

    return (
        <div className="min-h-screen bg-[#FDFDFD] font-sans text-neutral-900 pb-20 selection:bg-brand-pink selection:text-brand-maroon">
            {/* Header / Navbar */}
            <header className="sticky top-0 bg-white/90 backdrop-blur-md z-50 border-b border-neutral-100">
                <div className="container mx-auto px-4 md:px-6 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-2 cursor-pointer group" onClick={() => navigate('/')}>
                        <div className="w-10 h-10 bg-primary rounded-xl rotate-3 group-hover:rotate-0 transition-transform duration-300 flex items-center justify-center text-accent font-black text-xl shadow-lg shadow-primary/20 border-2 border-primary">
                            F
                        </div>
                        <span className="text-2xl font-black text-primary tracking-tight hidden sm:block group-hover:tracking-normal transition-all">Fammerce</span>
                    </div>

                    <nav className="flex items-center gap-3 md:gap-6">
                        <button className="hidden md:flex items-center gap-2 text-primary font-bold hover:bg-accent/20 px-4 py-2 rounded-full transition-all">
                            <ShoppingBag size={20} className="stroke-[2.5px]" />
                            <span>Cart</span>
                        </button>
                        <div className="flex items-center gap-3">
                            <button onClick={() => navigate('/login')} className="px-5 py-2.5 text-primary font-bold hover:bg-neutral-100 rounded-full transition-colors">
                                Log In
                            </button>
                            <button onClick={() => navigate('/register')} className="px-6 py-2.5 bg-primary text-white rounded-full font-bold hover:bg-primary-light transition-all shadow-[0_4px_0_0_#014f3d] hover:shadow-[0_2px_0_0_#014f3d] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px]">
                                Get Started
                            </button>
                        </div>
                    </nav>
                </div>
            </header>

            {/* Hero Section */}
            <section className="relative overflow-hidden pt-12 pb-24 md:pt-28 md:pb-36 px-4">
                {/* Vibrant Background Blobs */}
                <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] bg-brand-pink/30 rounded-full blur-[100px] z-0 mix-blend-multiply"></div>
                <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-secondary/30 rounded-full blur-[80px] z-0 mix-blend-multiply"></div>
                <div className="absolute top-[20%] left-[10%] w-[300px] h-[300px] bg-accent/30 rounded-full blur-[60px] z-0 mix-blend-multiply hidden md:block"></div>

                <div className="container mx-auto max-w-5xl relative z-10 flex flex-col items-center text-center">
                    <span className="inline-block px-4 py-1.5 rounded-full bg-brand-coral/10 text-brand-coral font-black text-sm mb-6 border-2 border-brand-coral/20 rotate-[-2deg] shadow-sm">
                        🚀 Direct from Farm to Retail
                    </span>

                    <h1 className="text-5xl md:text-7xl font-black text-primary mb-6 leading-[1.1] tracking-tight">
                        Fresh Food. <br />
                        <span className="relative inline-block text-secondary drop-shadow-sm">
                            Wholesale Prices.
                            {/* Sketchy underline */}
                            <svg className="absolute w-[110%] -bottom-3 -left-2 text-brand-pink -z-10" viewBox="0 0 300 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M3 12C50 -1 250 -1 297 12" stroke="currentColor" strokeWidth="12" strokeLinecap="round" />
                            </svg>
                        </span>
                    </h1>

                    <p className="text-xl md:text-2xl text-neutral-600 max-w-2xl mx-auto mb-10 font-medium leading-relaxed">
                        Traceable, fresh, and affordable produce delivered to your doorstep.
                    </p>

                    {/* Search Component */}
                    <form onSubmit={handleSearch} className="w-full max-w-2xl relative group transform hover:-translate-y-1 transition-transform duration-300 z-20">
                        <div className="relative flex items-center bg-white p-2 rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.08)] border-2 border-neutral-100 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 transition-all">
                            <Search className="ml-4 text-neutral-400 group-focus-within:text-primary" size={24} />
                            <input
                                type="text"
                                className="flex-1 w-full bg-transparent px-4 py-3 text-lg font-bold placeholder:text-neutral-400 focus:outline-none"
                                placeholder="Search for yams, tomatoes, chicken..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            <button
                                type="submit"
                                className="bg-primary hover:bg-primary-light text-white px-8 py-3 rounded-full font-bold transition-all shadow-md"
                            >
                                Search
                            </button>
                        </div>
                    </form>

                    {/* Trending Pills with Colors */}
                    <div className="mt-10 flex flex-wrap justify-center gap-3">
                        <span className="text-sm font-bold text-neutral-400 uppercase tracking-wider py-2">Trending:</span>
                        {[
                            { text: "🍅 Tomatoes", bg: "bg-brand-red/10", border: "border-brand-red/20", color: "text-brand-red" },
                            { text: "🥔 Yams", bg: "bg-secondary/10", border: "border-secondary/20", color: "text-earthy-russet" },
                            { text: "🌽 Maize", bg: "bg-secondary/20", border: "border-secondary/30", color: "text-neutral-700" },
                            { text: "🥬 Kale", bg: "bg-accent/20", border: "border-accent/40", color: "text-primary" }
                        ].map((item, i) => (
                            <button key={i} className={`px-5 py-2 ${item.bg} ${item.color} rounded-full border ${item.border} shadow-sm font-bold hover:scale-105 transition-all`}>
                                {item.text}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            {/* Categories - Colorful Cards */}
            <section className="container mx-auto px-4 md:px-6 py-10 relative z-20">
                <div className="flex items-center justify-between mb-8 px-2">
                    <h2 className="text-2xl md:text-3xl font-black text-primary">Shop by Category</h2>
                    <a href="/marketplace" className="text-neutral-500 font-bold hover:text-primary flex items-center gap-1 transition-colors">
                        View All <ArrowRight size={20} />
                    </a>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {categories.map((cat, idx) => (
                        <div key={idx} className={`${cat.color} rounded-[2rem] p-6 border-2 border-transparent flex flex-col items-center gap-4 text-center shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all duration-300 cursor-pointer group`}>
                            <div className="w-20 h-20 rounded-full bg-white/40 flex items-center justify-center text-4xl group-hover:scale-110 transition-transform shadow-inner">
                                {cat.icon}
                            </div>
                            <span className={`font-black text-lg ${cat.textColor}`}>{cat.name}</span>
                        </div>
                    ))}
                </div>
            </section>

            {/* Featured - Cards with Backgrounds */}
            <section className="bg-white py-16 md:py-24 border-t border-neutral-100">
                <div className="container mx-auto px-4 md:px-6">
                    <div className="flex flex-col md:flex-row items-end justify-between mb-10 gap-4">
                        <div>
                            <span className="text-brand-coral font-black tracking-wider uppercase text-sm">Don't Miss Out</span>
                            <h2 className="text-3xl md:text-4xl font-black text-primary mt-1">Weekly Deals 🏷️</h2>
                        </div>
                        <button className="px-6 py-2.5 border-2 border-primary/10 rounded-full font-bold text-primary hover:bg-primary/5 transition-all">
                            View All Deals
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                        {featuredProducts.map((product) => (
                            <div key={product.id} className="bg-white rounded-[2.5rem] p-3 border-2 border-neutral-50 hover:border-neutral-100 shadow-sm hover:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.1)] transition-all duration-300 group">
                                <div className={`h-56 rounded-[2rem] ${product.cardBg} relative flex items-center justify-center mb-4 overflow-hidden`}>
                                    <span className="text-9xl transform group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500 drop-shadow-md">
                                        {product.image}
                                    </span>

                                    <button className="absolute top-4 right-4 w-10 h-10 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center text-neutral-400 hover:text-brand-red hover:bg-brand-red/10 transition-all shadow-sm">
                                        <Heart size={20} className="fill-current opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </button>

                                    {product.discount && (
                                        <div className="absolute top-4 left-4 bg-brand-red text-white px-3 py-1.5 rounded-xl text-xs font-black shadow-lg shadow-brand-red/20 rotate-[-2deg]">
                                            {product.discount}
                                        </div>
                                    )}
                                </div>

                                <div className="px-3 pb-3">
                                    <h3 className="font-bold text-xl text-neutral-800 mb-1 leading-tight">{product.name}</h3>
                                    <p className="text-neutral-500 text-sm font-medium mb-4">{product.unit}</p>

                                    <div className="flex items-center justify-between">
                                        <span className="font-black text-2xl text-primary">{product.price}</span>
                                        <button className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${product.btnColor}`}>
                                            <ShoppingBag size={20} strokeWidth={3} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Features / Value Props */}
            <section className="py-20 container mx-auto px-4 md:px-6">
                <div className="grid md:grid-cols-3 gap-6">
                    <div className="bg-secondary/10 p-8 rounded-[2.5rem] hover:bg-secondary/20 transition-colors">
                        <div className="w-16 h-16 bg-secondary text-primary rounded-2xl flex items-center justify-center text-3xl mb-6 shadow-sm rotate-3">
                            <Truck size={32} />
                        </div>
                        <h3 className="text-2xl font-black text-primary mb-3">Fast Delivery</h3>
                        <p className="font-medium text-primary/80 leading-relaxed">We deliver directly to your doorstep or retail store within 24 hours of harvest.</p>
                    </div>

                    <div className="bg-brand-pink/20 p-8 rounded-[2.5rem] hover:bg-brand-pink/30 transition-colors">
                        <div className="w-16 h-16 bg-brand-pink text-brand-maroon rounded-2xl flex items-center justify-center text-3xl mb-6 shadow-sm -rotate-2">
                            <Leaf size={32} />
                        </div>
                        <h3 className="text-2xl font-black text-brand-maroon mb-3">100% Organic</h3>
                        <p className="font-medium text-brand-maroon/80 leading-relaxed">All our produce is sourced from verified sustainable local farms.</p>
                    </div>

                    <div className="bg-accent/20 p-8 rounded-[2.5rem] hover:bg-accent/30 transition-colors">
                        <div className="w-16 h-16 bg-accent text-primary rounded-2xl flex items-center justify-center text-3xl mb-6 shadow-sm rotate-1">
                            <Star size={32} />
                        </div>
                        <h3 className="text-2xl font-black text-primary mb-3">Best Prices</h3>
                        <p className="font-medium text-primary/80 leading-relaxed">Wholesale prices for everyone. Save up to 30% compared to local markets.</p>
                    </div>
                </div>
            </section>



            {/* Meal Planner Widget */}
            <section className="py-16 container mx-auto px-4 md:px-6 relative z-20">
                <div className="bg-brand-maroon/5 rounded-[3rem] p-8 md:p-12 border-2 border-brand-maroon/10">
                    <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-6">
                        <div className="max-w-xl">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="bg-brand-corral/20 text-brand-coral p-2 rounded-lg">👨‍🍳</span>
                                <span className="text-brand-coral font-black tracking-wider uppercase text-sm">Chef's Corner</span>
                            </div>
                            <h2 className="text-3xl md:text-5xl font-black text-brand-maroon mb-4">What's cooking today?</h2>
                            <p className="text-neutral-600 font-medium text-lg">Set your budget and we'll show you what you can cook for your family.</p>
                        </div>

                        <div className="bg-white p-6 rounded-[2rem] shadow-lg border-2 border-brand-maroon/10 w-full md:w-auto min-w-[300px]">
                            <label className="flex items-center justify-between font-bold text-brand-maroon mb-4">
                                <span>My Budget:</span>
                                <span className="text-2xl">₦{5000}</span>
                            </label>
                            <input
                                type="range"
                                min="5000"
                                max="200000"
                                step="1000"
                                defaultValue="20000"
                                className="w-full h-4 bg-neutral-200 rounded-full appearance-none cursor-pointer accent-brand-coral"
                            />
                        </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                        {[
                            { name: "Jollof Rice & Chicken", price: "₦4,500", time: "45 mins", img: "🍛", color: "bg-brand-coral", category: "Rice" },
                            { name: "Vegetable Soup (Efo)", price: "₦3,200", time: "30 mins", img: "🥬", color: "bg-accent", category: "Soup" },
                            { name: "Pounded Yam & Egusi", price: "₦5,500", time: "50 mins", img: "🥣", color: "bg-secondary", category: "Swallow" },
                            { name: "Yam Porridge", price: "₦2,800", time: "25 mins", img: "🍠", color: "bg-earthy-peach", category: "Breakfast" },
                            { name: "Puff Puff & Drink", price: "₦1,500", time: "15 mins", img: "🍩", color: "bg-brand-pink", category: "Snack" },
                            { name: "Fried Rice & Turkey", price: "₦6,000", time: "55 mins", img: "🍗", color: "bg-brand-red", category: "Rice" },
                            { name: "Pepper Soup", price: "₦3,500", time: "40 mins", img: "🍲", color: "bg-brand-maroon/10", category: "Soup" },
                            { name: "Fruit Salad", price: "₦2,000", time: "10 mins", img: "🥗", color: "bg-accent/20", category: "Desert" }
                        ]
                            .filter(r => mealCategory === "All" || r.category === mealCategory)
                            .slice(0, 3) // Show top 3 results
                            .map((recipe, i) => (
                                <div key={i} className="bg-white rounded-[2.5rem] p-4 border-2 border-transparent hover:border-brand-maroon/10 hover:shadow-xl transition-all group cursor-pointer">
                                    <div className={`${recipe.color} h-48 rounded-[2rem] flex items-center justify-center text-8xl mb-4 group-hover:scale-[1.02] transition-transform relative overflow-hidden`}>
                                        <span className="drop-shadow-md">{recipe.img}</span>
                                        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-black text-neutral-800 shadow-sm flex items-center gap-1">
                                            ⏱️ {recipe.time}
                                        </div>
                                    </div>
                                    <div className="px-2 pb-2">
                                        <h3 className="text-xl font-black text-neutral-800 mb-1">{recipe.name}</h3>
                                        <div className="flex items-center justify-between mt-3">
                                            <span className="text-brand-coral font-black text-xl">{recipe.price}</span>
                                            <button className="flex items-center gap-2 text-sm font-bold text-neutral-400 group-hover:text-brand-maroon transition-colors">
                                                View Recipe <ChevronRight size={16} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                    </div>

                    <div className="mt-12 text-center">
                        <button onClick={() => navigate('/meal-planner')} className="inline-flex items-center gap-2 font-black text-brand-maroon hover:text-brand-coral transition-colors text-lg border-b-2 border-brand-maroon/20 hover:border-brand-coral pb-1">
                            Use Advanced Meal Planner <ArrowRight size={20} />
                        </button>
                    </div>
                </div>
            </section >

            {/* Big CTA */}
            < section className="container mx-auto px-4 pb-20" >
                <div className="bg-primary rounded-[3rem] p-10 md:p-20 text-center relative overflow-hidden group">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary-light via-primary to-primary opacity-50"></div>

                    {/* Floating Shapes */}
                    <div className="absolute top-10 left-10 w-24 h-24 bg-brand-pink/20 rounded-full blur-xl group-hover:scale-150 transition-transform duration-1000"></div>
                    <div className="absolute bottom-10 right-10 w-40 h-40 bg-secondary/10 rounded-full blur-2xl group-hover:scale-125 transition-transform duration-1000"></div>
                    <div className="absolute top-1/2 right-10 w-16 h-16 border-4 border-accent/20 rounded-full animate-spin"></div>

                    <div className="relative z-10 max-w-2xl mx-auto">
                        <h2 className="text-4xl md:text-5xl font-black text-white mb-6">Ready to fill your store?</h2>
                        <p className="text-primary-light text-xl mb-10 font-medium">Join 5,000+ retailers and families saving money today.</p>
                        <button onClick={() => navigate('/register')} className="px-12 py-5 bg-secondary text-primary font-black text-xl rounded-full hover:scale-105 active:scale-95 transition-all shadow-xl shadow-secondary/20 border-4 border-primary/20">
                            Create Free Account
                        </button>
                    </div>
                </div>
            </section >
        </div >
    );
};

export default Home;
