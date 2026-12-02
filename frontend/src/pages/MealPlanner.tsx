import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import MealPlannerEmbed from '../components/MealPlannerEmbed';

export default function MealPlanner() {
    return (
        <div className="meal-public-page">
            <Navbar />
            <main className="meal-public-main">
                <MealPlannerEmbed standalone />
            </main>
            <Footer />
        </div>
    );
}
