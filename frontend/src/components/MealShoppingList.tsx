import { Link } from 'react-router-dom';
import { ShoppingBasket, Check, ArrowUpRight } from 'lucide-react';
import ProductImage from './ProductImage';

export interface MealShoppingItem {
  id:number;name:string;price:number;unit:string;stock:number;requiredQty:number;lineTotal:number;
  imageUrl?:string|null;ingredientNames:string[];usedIn:string[];farmer?:{id:number;name:string};
}
export const mealMoney=(value:number|string)=>`₦${Number(value).toLocaleString('en-NG',{maximumFractionDigits:2})}`;
export default function MealShoppingList({items,total,onAdd,added,error}:{items:MealShoppingItem[];total:number|string;onAdd:()=>void;added:boolean;error?:string}) {
  return <section className="meal-shopping-list" aria-labelledby="meal-shopping-title"><div className="meal-shopping-heading"><div><p className="ws-eyebrow">From the marketplace</p><h3 id="meal-shopping-title">Your ingredient shopping list</h3></div><Link to="/market">Browse market<ArrowUpRight size={14}/></Link></div>
    <p className="meal-shopping-note">These are actual listings for the meals in this plan. Quantities use the seller’s packs or units, rather than grams or individual cooking portions.</p>
    {items.length?<><div className="meal-shopping-rows">{items.map(item=><article className="meal-shopping-row" key={item.id}><ProductImage src={item.imageUrl||undefined} alt={item.name}/><div><h4>{item.name}</h4><p>For: {item.ingredientNames.join(', ')}</p>{item.farmer?<Link to={`/farmer/${item.farmer.id}`}>{item.farmer.name}<ArrowUpRight size={11}/></Link>:<span>Seller details pending</span>}<small>{item.requiredQty.toLocaleString('en-NG')} × {item.unit} at {mealMoney(item.price)} each</small><small>{item.stock.toLocaleString('en-NG')} listing units in stock when generated</small></div><strong>{mealMoney(item.lineTotal)}</strong></article>)}</div><div className="meal-shopping-total"><span>Ingredient basket estimate</span><strong>{mealMoney(total)}</strong></div><p className="meal-shopping-note">Delivery charges are separate. Stock and prices are checked again at checkout.</p>{error&&<p role="alert" className="ws-form-error">{error}</p>}<button type="button" className="ws-primary" disabled={added} onClick={onAdd}>{added?<Check size={18}/>:<ShoppingBasket size={18}/>} {added?'Ingredients added to basket':'Add this shopping list to basket'}</button>{added&&<p role="status" className="meal-basket-added">Your ingredient quantities are in the basket. <Link to="/cart">Review basket<ArrowUpRight size={13}/></Link></p>}</>:<div className="meal-shopping-empty"><ShoppingBasket size={27}/><p>No ingredient list could be matched within this plan. Try a shorter duration, adjust your budget, or browse the marketplace.</p></div>}
  </section>;
}
