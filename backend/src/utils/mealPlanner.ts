import { lagosToday } from './deliveryDates';

export interface PlannerProduct {
    id: number; name: string; price: number | string | { toString(): string }; stock: number;
    unit: string; categoryName: string | null; imageUrl?: string | null; availableFrom?: Date | null;
    farmer?: { id: number; name: string };
}
export interface PlannerIngredient { name: string; productKeyword: string; quantity: number; }
export interface PlannerRecipe {
    id: number; title: string; mealType: string; servings: number;
    imageUrl?: string | null; ingredients: PlannerIngredient[];
}
export class PlannerInputError extends Error {}
const mealTypes = ['BREAKFAST', 'LUNCH', 'DINNER'] as const;
const foodCategories = new Set(['vegetables','fruits','grains','tubers','oils','spices','herbs','livestock','eggs & dairy','poultry','fish','meat','protein','pantry','bakery','fresh produce']);
const singular: Record<string,string> = { eggs:'egg',beans:'bean',tomatoes:'tomato',peppers:'pepper',onions:'onion',carrots:'carrot',potatoes:'potato',fruits:'fruit',leaves:'leaf',chickens:'chicken',yams:'yam',tubers:'tuber',nuts:'nut' };
const preparation = new Set(['fresh','organic','chopped','diced','washed','medium','large','small','ripe','mix','bunch','piece','pieces','pack','of','the','a']);
const tokens = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z0-9]+/).filter(Boolean).map(word=>singular[word] || word);

/** Match ingredient identity, not a substring of an unrelated product name. */
export function matchesIngredient(ingredient: PlannerIngredient, product: PlannerProduct) {
    if (!foodCategories.has((product.categoryName || '').toLowerCase().trim())) return false;
    const name = tokens(product.name);
    if (name.some(word=>['feed','fertilizer','fertiliser','pesticide','herbicide','seedling','chick','chicks','live'].includes(word))) return false;
    const requested = [...new Set([...tokens(ingredient.name), ...tokens(ingredient.productKeyword)].filter(word=>!preparation.has(word)))];
    if (!requested.length || !requested.every(word=>name.includes(word))) return false;
    if (requested.includes('egg') && !requested.includes('garden') && name.some(word=>['garden','plant','fish'].includes(word))) return false;
    if (requested.includes('milk') && !requested.some(word=>['coconut','soy','soya','oat','almond'].includes(word)) && name.some(word=>['coconut','soy','soya','oat','almond'].includes(word))) return false;
    if (requested.includes('bean') && !requested.includes('oil') && (product.categoryName || '').toLowerCase()==='oils') return false;
    if (name.some(word=>['seed','seeds'].includes(word)) && !name.some(word=>['egusi','melon','sesame','cumin','mustard'].includes(word))) return false;
    return true;
}

export function plannerInput(body: { budget?: unknown; days?: unknown }) {
    const budget = typeof body.budget === 'number' ? body.budget : typeof body.budget === 'string' && /^\d+(\.\d{1,2})?$/.test(body.budget) ? Number(body.budget) : NaN;
    const days = body.days === undefined ? 7 : typeof body.days === 'number' ? body.days : typeof body.days === 'string' && /^\d+$/.test(body.days) ? Number(body.days) : NaN;
    if (!Number.isFinite(budget) || budget <= 0 || budget > 1000000000 || !Number.isSafeInteger(Math.round(budget*100)) || Math.abs(budget*100-Math.round(budget*100))>0.00001 || !Number.isInteger(days) || days < 1 || days > 28) throw new PlannerInputError('Enter a positive budget with up to two decimal places and a duration between 1 and 28 days.');
    return { budget, days };
}

export function generateMarketplacePlan(recipes: PlannerRecipe[], catalogue: PlannerProduct[], budget: number, days: number, today = lagosToday()) {
    const price = (product: PlannerProduct) => Math.round(Number(product.price.toString())*100);
    const products = catalogue.filter(product=>Number.isSafeInteger(product.stock) && product.stock>0 && Number.isFinite(Number(product.price.toString())) && price(product)>0 && (!product.availableFrom || product.availableFrom.toISOString().slice(0,10)<=today));
    const remaining = new Map(products.map(product=>[product.id,product.stock]));
    const candidates = new Map<string, PlannerProduct[]>();
    const key = (ingredient: PlannerIngredient) => `${ingredient.name}\0${ingredient.productKeyword}`;
    const issues: {recipeId:number;title:string;ingredients:{name:string;reason:string}[]}[] = [];
    const valid: PlannerRecipe[] = [];
    for (const recipe of [...recipes].sort((a,b)=>a.id-b.id)) {
        const problems: {name:string;reason:string}[] = [];
        if (!recipe.ingredients.length) problems.push({name:'Recipe ingredients',reason:'Ingredient quantities need review'});
        if (!Number.isSafeInteger(recipe.servings) || recipe.servings<=0) problems.push({name:'Recipe portions',reason:'Portion count needs review'});
        for (const ingredient of recipe.ingredients) {
            if (!Number.isSafeInteger(ingredient.quantity) || ingredient.quantity<=0) { problems.push({name:ingredient.name,reason:'Ingredient quantity needs review'}); continue; }
            const matches = products.filter(product=>matchesIngredient(ingredient,product)).sort((a,b)=>price(a)-price(b)||a.id-b.id);
            candidates.set(key(ingredient),matches);
            if (!matches.some(product=>product.stock>=ingredient.quantity)) problems.push({name:ingredient.name,reason:'No matching marketplace listing is currently available in the required quantity'});
        }
        if (!mealTypes.includes(recipe.mealType as typeof mealTypes[number])) problems.push({name:'Meal type',reason:'Meal type needs review'});
        if (problems.length) issues.push({recipeId:recipe.id,title:recipe.title,ingredients:problems}); else valid.push(recipe);
    }
    const uses = new Map<number,number>();
    const selectedDays: {day:number;meals:Record<string,any>}[] = [];
    const missingMeals: {day:number;mealType:string;reason:string}[] = [];
    const list = new Map<number,any>();
    let totalCents = 0;
    let mealsPlanned = 0;
    const budgetCents = Math.round(budget*100);
    for (let day=1;day<=days;day++) {
        const meals: Record<string,any> = {};
        for (const type of mealTypes) {
            const options = valid.filter(recipe=>recipe.mealType===type).map(recipe=>{
                const required = new Map<number,any>();
                let costCents=0;
                for (const ingredient of recipe.ingredients) {
                    const product=candidates.get(key(ingredient))?.find(product=>(remaining.get(product.id)||0)-(required.get(product.id)?.requiredQty||0)>=ingredient.quantity);
                    if (!product) return null;
                    const previous=required.get(product.id);
                    if (previous) {previous.requiredQty+=ingredient.quantity;previous.ingredientNames.push(ingredient.name);}
                    else required.set(product.id,{...product,price:Number(product.price.toString()),requiredQty:ingredient.quantity,ingredientNames:[ingredient.name]});
                    costCents+=price(product)*ingredient.quantity;
                }
                return {recipe,costCents,products:[...required.values()]};
            }).filter((option):option is NonNullable<typeof option>=>option!==null).sort((a,b)=>a.costCents-b.costCents||(uses.get(a.recipe.id)||0)-(uses.get(b.recipe.id)||0)||a.recipe.id-b.recipe.id);
            const chosen=options.find(option=>totalCents+option.costCents<=budgetCents);
            if (!chosen) {missingMeals.push({day,mealType:type,reason:options.length?'Budget does not cover another available recipe':'Recipe coverage or marketplace availability is limited'});continue;}
            meals[type]={recipe:chosen.recipe,cost:chosen.costCents/100,products:chosen.products};
            totalCents+=chosen.costCents;mealsPlanned++;uses.set(chosen.recipe.id,(uses.get(chosen.recipe.id)||0)+1);
            for(const product of chosen.products){
                remaining.set(product.id,(remaining.get(product.id)||0)-product.requiredQty);
                const previous=list.get(product.id);
                if(previous){previous.requiredQty+=product.requiredQty;previous.ingredientNames=[...new Set([...previous.ingredientNames,...product.ingredientNames])];previous.usedIn=[...new Set([...previous.usedIn,chosen.recipe.title])];}
                else list.set(product.id,{...product,usedIn:[chosen.recipe.title]});
            }
        }
        if(Object.keys(meals).length)selectedDays.push({day,meals});
    }
    const shoppingList=[...list.values()].map(product=>({...product,lineTotal:(price(product)*product.requiredQty)/100})).sort((a,b)=>a.name.localeCompare(b.name));
    const complete=mealsPlanned===days*3;
    return {daysPlanned:days,requestedDays:days,requestedBudget:budget,days:selectedDays,totalCost:(totalCents/100).toFixed(2),mealsPlanned,complete,shoppingList,missingMeals,unavailableRecipes:issues,
        message:complete?'All requested meal slots have marketplace matches.':`${mealsPlanned} of ${days*3} requested meals could be matched. Review the partial plan and unavailable ingredients.`};
}
