/**
 * MealPlannerEmbed — Grounded editorial Meal Planner matching Farmmerce's
 * Traceability, Marketplace, and Workspace design language.
 */
import { useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import {
    ChefHat,
    Calendar,
    Check,
    Loader,
    Sun,
    Sunset,
    Wallet,
    Utensils,
    ArrowRight,
    ArrowLeft,
    AlertCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '../api';
import SeedMark from './SeedMark';
import ProductImage from './ProductImage';
import MealShoppingList, { mealMoney, type MealShoppingItem } from './MealShoppingList';

const MealTypeIcon = ({ type }: { type: string }) => {
    switch (type.toUpperCase()) {
        case 'BREAKFAST':
            return <Sun size={11} />;
        case 'LUNCH':
            return <Sun size={11} />;
        case 'DINNER':
            return <Sunset size={11} />;
        default:
            return <Utensils size={11} />;
    }
};

const BUDGET_PRESETS = [
    { label: '₦15,000', value: '15000' },
    { label: '₦30,000', value: '30000' },
    { label: '₦50,000', value: '50000' },
    { label: '₦100,000', value: '100000' },
];

const DURATION_OPTIONS = [
    { days: 1, label: '1 Day', sub: '3 meals' },
    { days: 3, label: '3 Days', sub: '9 meals' },
    { days: 7, label: '1 Week', sub: '21 meals' },
    { days: 14, label: '2 Weeks', sub: '42 meals' },
    { days: 21, label: '3 Weeks', sub: '63 meals' },
    { days: 28, label: '1 Month', sub: '84 meals' },
];

export default function MealPlannerEmbed({ standalone = false }: { standalone?: boolean }) {
    const Heading = standalone ? 'h1' : 'h2';
    const [searchParams] = useSearchParams();
    const [budgetDigits, setBudgetDigits] = useState(() => {
        const query = Number(searchParams.get('budget'));
        return Number.isSafeInteger(query) && query > 0 && query <= 1000000000 ? String(query) : '30000';
    });
    const budget = Number(budgetDigits || 0);
    const budgetField = useRef<HTMLInputElement>(null);
    const formattedBudget = budgetDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    const changeBudget = (event: React.ChangeEvent<HTMLInputElement>) => {
        const input = event.currentTarget;
        if (/[^\d,\s₦]/.test(input.value)) {
            setError('Enter your budget in whole naira, for example 30,000.');
            return;
        }
        const raw = input.value.replace(/\D/g, '');
        const digits = raw.replace(/^0+(?=\d)/, '');
        if (digits.length > 10 || Number(digits) > 1000000000) {
            setError('Use a budget of up to ₦1,000,000,000.');
            return;
        }
        const before = input.value.slice(0, input.selectionStart ?? input.value.length).replace(/\D/g, '').length;
        const digitPosition = Math.max(0, before - (raw.length - digits.length));
        setBudgetDigits(digits);
        setError('');
        requestAnimationFrame(() => {
            if (document.activeElement !== budgetField.current) return;
            const display = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
            let seen = 0,
                cursor = 0;
            while (cursor < display.length && seen < digitPosition) {
                if (/\d/.test(display[cursor])) seen++;
                cursor++;
            }
            budgetField.current?.setSelectionRange(cursor, cursor);
        });
    };

    const [days, setDays] = useState(7);
    const [plan, setPlan] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const { addItemsToCart, items } = useCart();
    const [added, setAdded] = useState(false);
    const [basketError, setBasketError] = useState('');

    const handleGenerate = async () => {
        setLoading(true);
        setPlan(null);
        setError('');
        setAdded(false);
        setBasketError('');
        try {
            const response = await api.post('/recipes/generate-plan', { budget, days });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'The meal plan could not be generated.');
            if (!Array.isArray(data.days) || !Array.isArray(data.shoppingList))
                throw new Error('The meal planner returned an incomplete response. Please retry.');
            setPlan({ ...data, requestedBudget: budget, requestedDays: days });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'The meal planner is unavailable. Please retry.');
        } finally {
            setLoading(false);
        }
    };

    const addAllToCart = () => {
        if (!plan?.days?.length || added) return;
        const shoppingList = plan.shoppingList as MealShoppingItem[];
        if (
            shoppingList.some(
                (product) =>
                    product.requiredQty + (items.find((item) => item.productId === product.id)?.quantity || 0) >
                    Number(product.stock)
            )
        ) {
            setBasketError(
                'The ingredient quantities exceed recorded stock when combined with your basket. Review your basket or generate a shorter plan.'
            );
            return;
        }
        setBasketError('');
        addItemsToCart(shoppingList.map((product) => ({ product, quantity: product.requiredQty })));
        setAdded(true);
    };

    const totalMealsMatched = plan
        ? plan.days.reduce((total: number, day: any) => total + Object.keys(day.meals).length, 0)
        : 0;

    return (
        <div className={`meal-planner-shell ${standalone ? 'is-standalone' : 'is-embedded'}`}>
            {standalone && (
                <Link to="/market" className="meal-back">
                    <ArrowLeft size={15} />
                    <span>Back to marketplace</span>
                </Link>
            )}

            {/* Editorial Intro Header */}
            <header className="meal-intro">
                <div>
                    <p className="brand-kicker">From harvest to table · Kitchen planning</p>
                    <Heading>
                        Plan your table. <em>Within your budget.</em>
                    </Heading>
                    <p>
                        Match everyday Nigerian recipes against live marketplace listings. Set your household food
                        budget and duration to build a practical meal schedule and an itemized ingredient basket.
                    </p>
                </div>
                <div className="meal-intro-seed" aria-hidden="true">
                    <SeedMark />
                    <span>Season &amp; Measure</span>
                </div>
            </header>

            <div className="meal-layout">
                {/* ── Left Column: Editorial Controls Card ── */}
                <aside className="meal-controls-card" aria-label="Meal plan parameters">
                    <div className="meal-controls-head">
                        <div>
                            <p className="brand-kicker">Your parameters</p>
                            <h3>Household allowance</h3>
                        </div>
                        <ChefHat size={20} strokeWidth={1.6} />
                    </div>

                    <div className="meal-controls-body">
                        {/* Budget Field */}
                        <div className="meal-field">
                            <label htmlFor="meal-budget">Total Budget (Naira)</label>
                            <div className="meal-budget-input">
                                <span aria-hidden="true">₦</span>
                                <input
                                    id="meal-budget"
                                    ref={budgetField}
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="off"
                                    aria-describedby="meal-budget-help"
                                    value={formattedBudget}
                                    onChange={changeBudget}
                                    placeholder="30,000"
                                />
                            </div>
                            <div className="meal-budget-presets" role="group" aria-label="Quick budget presets">
                                {BUDGET_PRESETS.map((preset) => (
                                    <button
                                        key={preset.value}
                                        type="button"
                                        aria-pressed={budgetDigits === preset.value}
                                        onClick={() => {
                                            setBudgetDigits(preset.value);
                                            setError('');
                                        }}
                                    >
                                        {preset.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Duration Selector */}
                        <div className="meal-field">
                            <label id="meal-duration-label">Planning Horizon</label>
                            <div className="meal-duration-grid" role="group" aria-labelledby="meal-duration-label">
                                {DURATION_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.days}
                                        type="button"
                                        aria-pressed={days === opt.days}
                                        onClick={() => setDays(opt.days)}
                                    >
                                        <span>{opt.label}</span>
                                        <small>{opt.sub}</small>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {error && (
                            <p role="alert" className="meal-error">
                                {error}
                            </p>
                        )}

                        <button
                            type="button"
                            onClick={handleGenerate}
                            disabled={loading}
                            className="meal-submit"
                        >
                            {loading ? (
                                <>
                                    <Loader className="animate-spin" size={15} />
                                    <span>Matching listings…</span>
                                </>
                            ) : (
                                <>
                                    <span>Generate Meal Plan</span>
                                    <ArrowRight size={15} />
                                </>
                            )}
                        </button>

                        <p id="meal-budget-help" className="meal-controls-note">
                            Costs use seller pack units rather than loose cooking grams. Each recipe lists its typical
                            serving yield, and stock is verified again at checkout.
                        </p>
                    </div>
                </aside>

                {/* ── Right Column: Results & Schedule ── */}
                <div className="meal-results">
                    <AnimatePresence mode="wait">
                        {loading ? (
                            <motion.div
                                key="loading"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="meal-empty-card"
                                role="status"
                            >
                                <span className="ws-loading-line" style={{ margin: '0 auto 18px' }} />
                                <p className="brand-kicker">Checking catalogue availability</p>
                                <h3>Matching recipes to marketplace stock…</h3>
                            </motion.div>
                        ) : plan ? (
                            <motion.div
                                key="results"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="meal-results"
                            >
                                {/* Metrics Row */}
                                <div className="meal-metrics">
                                    <div className="meal-metric">
                                        <div>
                                            <span>Planned days</span>
                                            <Calendar size={15} />
                                        </div>
                                        <strong>
                                            {plan.days.length} {plan.days.length === 1 ? 'Day' : 'Days'}
                                        </strong>
                                        <p>Of {plan.requestedDays} requested</p>
                                    </div>
                                    <div className="meal-metric">
                                        <div>
                                            <span>Matched meals</span>
                                            <Utensils size={15} />
                                        </div>
                                        <strong>{totalMealsMatched}</strong>
                                        <p>Breakfast, lunch &amp; dinner</p>
                                    </div>
                                    <div className="meal-metric">
                                        <div>
                                            <span>Daily average</span>
                                            <Wallet size={15} />
                                        </div>
                                        <strong>
                                            {mealMoney(
                                                plan.days.length ? Number(plan.totalCost) / plan.days.length : 0
                                            )}
                                        </strong>
                                        <p>Per planned day</p>
                                    </div>
                                    <div className="meal-metric">
                                        <div>
                                            <span>Remaining budget</span>
                                            <Check size={15} />
                                        </div>
                                        <strong>
                                            {mealMoney(Math.max(0, plan.requestedBudget - Number(plan.totalCost)))}
                                        </strong>
                                        <p>From {mealMoney(plan.requestedBudget)} allowance</p>
                                    </div>
                                </div>

                                {/* Partial Plan Notice */}
                                {totalMealsMatched < plan.requestedDays * 3 && (
                                    <div role="status" className="meal-partial-banner">
                                        <AlertCircle size={17} />
                                        <div>
                                            <strong>
                                                Partial schedule: {totalMealsMatched} of {plan.requestedDays * 3}{' '}
                                                requested meals matched.
                                            </strong>{' '}
                                            Whole-pack ingredient costs ({mealMoney(plan.totalCost)}) reached your{' '}
                                            {mealMoney(plan.requestedBudget)} budget after {plan.days.length}{' '}
                                            {plan.days.length === 1 ? 'day' : 'days'}. Increase your budget or choose a
                                            shorter horizon for full coverage.
                                        </div>
                                    </div>
                                )}

                                {/* Shopping List */}
                                <MealShoppingList
                                    items={plan.shoppingList}
                                    total={plan.totalCost}
                                    onAdd={addAllToCart}
                                    added={added}
                                    error={basketError}
                                />

                                {/* Unavailable Recipes Disclosure */}
                                {plan.unavailableRecipes?.length > 0 && (
                                    <details className="meal-unavailable">
                                        <summary>
                                            {plan.unavailableRecipes.length}{' '}
                                            {plan.unavailableRecipes.length === 1 ? 'recipe was' : 'recipes were'}{' '}
                                            excluded due to unstocked ingredients
                                        </summary>
                                        <ul>
                                            {plan.unavailableRecipes.map((recipe: any) => (
                                                <li key={recipe.recipeId}>
                                                    <strong>{recipe.title}</strong>
                                                    {recipe.ingredients.map((ingredient: any, index: number) => (
                                                        <p key={index}>
                                                            {ingredient.name}: {ingredient.reason}
                                                        </p>
                                                    ))}
                                                </li>
                                            ))}
                                        </ul>
                                    </details>
                                )}

                                {/* Day-by-Day Meal Schedule */}
                                <section className="meal-days-section" aria-label="Planned daily meals">
                                    {plan.days.map((day: any) => {
                                        const mealEntries = Object.entries(day.meals) as [string, any][];
                                        const dayTotal = mealEntries.reduce(
                                            (sum, [, item]) => sum + Number(item.cost || 0),
                                            0
                                        );
                                        return (
                                            <article key={day.day} className="meal-day-block">
                                                <header className="meal-day-header">
                                                    <div>
                                                        <span className="meal-day-number">
                                                            0{day.day}
                                                        </span>
                                                        <h4>Day {day.day} Schedule</h4>
                                                    </div>
                                                    <span className="meal-day-cost">
                                                        {mealEntries.length}{' '}
                                                        {mealEntries.length === 1 ? 'meal' : 'meals'} ·{' '}
                                                        {mealMoney(dayTotal)}
                                                    </span>
                                                </header>

                                                <div className="meal-day-cards">
                                                    {mealEntries.map(([mealType, item], mIdx) => (
                                                        <div key={mIdx} className="meal-card">
                                                            <div className="meal-card-photo">
                                                                <ProductImage
                                                                    src={item.recipe.imageUrl}
                                                                    alt={item.recipe.title}
                                                                />
                                                                <span className="meal-type-tag">
                                                                    <MealTypeIcon type={mealType} />
                                                                    <span>{mealType}</span>
                                                                </span>
                                                            </div>
                                                            <div className="meal-card-body">
                                                                <div className="meal-card-top">
                                                                    <h5>
                                                                        {item.recipe.title}
                                                                        <small>
                                                                            Recipe serves {item.recipe.servings || 4}{' '}
                                                                            portions
                                                                        </small>
                                                                    </h5>
                                                                    <span className="meal-card-price">
                                                                        {mealMoney(item.cost)}
                                                                    </span>
                                                                </div>
                                                                <div className="meal-card-ingredients">
                                                                    {item.products.map((prod: any, pIdx: number) => (
                                                                        <span key={pIdx}>{prod.name}</span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </article>
                                        );
                                    })}
                                </section>
                            </motion.div>
                        ) : (
                            <motion.div
                                key="empty"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="meal-empty-card"
                            >
                                <div className="meal-empty-icon">
                                    <ChefHat size={24} strokeWidth={1.5} />
                                </div>
                                <p className="brand-kicker">Ready when you are</p>
                                <h3>
                                    Build a harvest-backed <em>meal schedule.</em>
                                </h3>
                                <p>
                                    Choose your household budget and planning horizon on the left, then select{' '}
                                    <strong>Generate Meal Plan</strong> to match recipes to live marketplace stock.
                                </p>
                                <div className="meal-empty-tags">
                                    <span>
                                        <Sun size={12} /> Breakfast staples
                                    </span>
                                    <span>
                                        <Sun size={12} /> Hearty lunches
                                    </span>
                                    <span>
                                        <Sunset size={12} /> Evening suppers
                                    </span>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}
