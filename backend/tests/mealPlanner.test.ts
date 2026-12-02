import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesIngredient, generateMarketplacePlan, plannerInput, PlannerProduct, PlannerRecipe } from '../src/utils/mealPlanner';

const product=(id:number,name:string,price:number,stock=20,categoryName='Livestock',unit='Crate'):PlannerProduct=>({id,name,price,stock,categoryName,unit,farmer:{id:7,name:'Test supplier'}});
const recipe=(id:number,name:string,keyword:string,quantity=1,mealType='BREAKFAST'):PlannerRecipe=>({id,title:`Test recipe ${id}`,mealType,servings:4,ingredients:[{name,productKeyword:keyword,quantity}]});

test('ingredient identities cannot resolve eggs to garden egg or palm oil to coconut oil',()=>{
    const eggs={name:'Eggs',productKeyword:'Egg',quantity:1};
    assert.equal(matchesIngredient(eggs,product(1,'Fresh Eggs (Crate)',4800)),true);
    assert.equal(matchesIngredient(eggs,product(2,'Garden Egg (Green)',100,10,'Vegetables','Bowl')),false);
    assert.equal(matchesIngredient(eggs,product(3,'Egg feed',1)),false);
    assert.equal(matchesIngredient(eggs,product(4,'Egg powder fertilizer',1,10,'Inputs')),false);
    const palm={name:'Palm Oil',productKeyword:'Oil',quantity:1};
    assert.equal(matchesIngredient(palm,product(5,'Red Palm Oil (4L)',12500,20,'Oils','Gallon')),true);
    assert.equal(matchesIngredient(palm,product(6,'Coconut Oil (Virgin)',100,20,'Oils','Bottle')),false);
    assert.equal(matchesIngredient({name:'Ofada Rice',productKeyword:'Rice',quantity:1},product(7,'Abakaliki Rice',100,20,'Grains','Bag')),false);
    assert.equal(matchesIngredient({name:'Ofada Rice',productKeyword:'Rice',quantity:1},product(8,'Local Ofada Rice',8500,20,'Grains','Bag')),true);
    assert.equal(matchesIngredient({name:'Tomatoes',productKeyword:'Tomato',quantity:1},product(9,'Tomato Seeds',100,20,'Agricultural inputs','Pack')),false);
});

test('shopping list is built from marketplace SKUs, quantities, listing prices, units and suppliers',()=>{
    const eggs=product(1,'Fresh Eggs (Crate)',4800,10);
    const plan=generateMarketplacePlan([recipe(1,'Eggs','Egg')],[eggs,product(2,'Garden Egg (Green)',1,100,'Vegetables','Bowl')],30000,3,'2026-10-29');
    assert.equal(plan.mealsPlanned,3);assert.equal(plan.complete,false);assert.equal(plan.shoppingList.length,1);
    const line=plan.shoppingList[0];assert.equal(line.id,1);assert.equal(line.requiredQty,3);assert.equal(line.unit,'Crate');assert.equal(line.price,4800);assert.equal(line.lineTotal,14400);assert.equal(line.farmer.name,'Test supplier');
    assert.equal(plan.totalCost,'14400.00');assert.deepEqual(line.ingredientNames,['Eggs']);assert.equal(eggs.stock,10);
});

test('repeated meals share one stock balance and cannot over-allocate a product',()=>{
    const plan=generateMarketplacePlan([recipe(1,'Eggs','Egg')],[product(1,'Fresh Eggs',100,2)],30000,7,'2026-10-29');
    assert.equal(plan.mealsPlanned,2);assert.equal(plan.shoppingList[0].requiredQty,2);assert.equal(plan.totalCost,'200.00');assert.equal(plan.missingMeals.length,19);
    const repeated:PlannerRecipe={...recipe(2,'Eggs','Egg'),ingredients:[{name:'Eggs',productKeyword:'Egg',quantity:1},{name:'Eggs',productKeyword:'Egg',quantity:1}]};
    assert.equal(generateMarketplacePlan([repeated],[product(1,'Fresh Eggs',100,1)],30000,1,'2026-10-29').mealsPlanned,0);
    const combined=generateMarketplacePlan([repeated],[product(1,'Fresh Eggs',100,2)],30000,1,'2026-10-29');
    assert.equal(combined.shoppingList[0].requiredQty,2);assert.equal(combined.totalCost,'200.00');
});

test('zero quantities, empty recipes, missing ingredients, future stock and nonfood listings never make free meals',()=>{
    const empty={...recipe(2,'Eggs','Egg'),ingredients:[]};
    const future={...product(1,'Fresh Eggs',100),availableFrom:new Date('2026-11-01')};
    const invalid=generateMarketplacePlan([recipe(1,'Eggs','Egg',0),empty],[product(1,'Fresh Eggs',100)],30000,3,'2026-10-29');
    assert.equal(invalid.mealsPlanned,0);assert.deepEqual(invalid.shoppingList,[]);assert.equal(invalid.unavailableRecipes.length,2);
    assert.equal(generateMarketplacePlan([recipe(1,'Eggs','Egg')],[future],30000,3,'2026-10-29').mealsPlanned,0);
    assert.equal(generateMarketplacePlan([recipe(1,'Egusi','Egusi')],[product(2,'Fresh Eggs',1)],30000,1,'2026-10-29').mealsPlanned,0);
});

test('affordable matches are chosen deterministically and shopping totals stay within budget and stock',()=>{
    const recipes=[recipe(1,'Eggs','Egg'),recipe(2,'Yam','Yam')];
    const products=[product(1,'Fresh Eggs',125.55,5),product(2,'White Yam',100,8,'Tubers','Tuber')];
    for(const budget of [50,100,200,301.25,600,1000,30000]){
        const plan=generateMarketplacePlan(recipes,products,budget,7,'2026-10-29');
        assert.ok(Number(plan.totalCost)<=budget);
        assert.equal(Math.round(plan.shoppingList.reduce((sum,item)=>sum+item.lineTotal,0)*100),Math.round(Number(plan.totalCost)*100));
        for(const item of plan.shoppingList)assert.ok(item.requiredQty<=item.stock);
        assert.deepEqual(plan,generateMarketplacePlan(recipes,products,budget,7,'2026-10-29'));
    }
    const affordable=generateMarketplacePlan(recipes,products,100,1,'2026-10-29');assert.equal(affordable.shoppingList[0].id,2);
});

test('planner rejects malformed inputs and accepts the new 30,000 default as a numeric budget',()=>{
    assert.deepEqual(plannerInput({budget:30000,days:3}),{budget:30000,days:3});
    for(const input of [{budget:'30,000',days:3},{budget:'30000oops',days:3},{budget:0,days:7},{budget:30000,days:null},{budget:30000,days:29},{budget:30000,days:1.5},{budget:true,days:3},{budget:1.234,days:3}])assert.throws(()=>plannerInput(input));
});
