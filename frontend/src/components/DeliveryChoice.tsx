import { CalendarDays, Layers, PackageCheck } from 'lucide-react';
import { DataState } from './workspace/Overview';

export interface AvailableProduct { id: number; name: string; availableFrom: string | null; stock: number; }
export interface Availability { products: AvailableProduct[]; today: string; timeZone: string; }
export const deliveryDayLabel = (value: string) => new Date(`${value.slice(0,10)}T12:00:00Z`).toLocaleDateString('en-NG',{timeZone:'Africa/Lagos',weekday:'short',day:'numeric',month:'short',year:'numeric'});
export function earliestDay(data: Availability | undefined, preference: string) {
  if (!data) return '';
  const dates=data.products.map(product=>product.availableFrom?.slice(0,10) && product.availableFrom.slice(0,10)>data.today ? product.availableFrom.slice(0,10):data.today);
  return dates.length ? dates.reduce((chosen,date)=>preference==='SPLIT'?(date<chosen?date:chosen):(date>chosen?date:chosen)):data.today;
}
interface Props { data?: Availability; loading: boolean; error: string; retry: () => void; preference: string; selected: string; onPreference: (value: string) => void; onDate: (value: string) => void; }
export default function DeliveryChoice({ data, loading, error, retry, preference, selected, onPreference, onDate }: Props) {
  const minimum=earliestDay(data,preference);
  return <section className="delivery-choice"><div className="delivery-section-title"><span><CalendarDays size={21}/></span><div><h2>Plan your delivery</h2><p>Products may be ready on different days. Choose what suits you.</p></div></div><DataState loading={loading} error={error} retry={retry}/>{data && <>
    <div className="delivery-preferences">{[{value:'TOGETHER',title:'Everything together',text:'One delivery when all your items are ready.',icon:PackageCheck},{value:'SPLIT',title:'Separate deliveries are okay',text:'Receive available items first, with others to follow.',icon:Layers}].map(({value,title,text,icon:Icon})=><label key={value} className={preference===value?'is-selected':''}><input type="radio" name="deliveryPreference" value={value} checked={preference===value} onChange={()=>onPreference(value)}/><Icon size={22}/><strong>{title}</strong><small>{text}</small></label>)}</div>
    <div className="delivery-availability"><h3>Expected product availability</h3>{data.products.map(product=><div key={product.id}><span>{product.name}</span><strong>{product.availableFrom && product.availableFrom.slice(0,10)>data.today?deliveryDayLabel(product.availableFrom):'Date to be confirmed'}</strong></div>)}<p>Availability is an estimate. Your confirmed delivery plan will appear in My orders.</p></div>
    <label className="delivery-date-field" htmlFor="preferred-delivery-date">{preference==='SPLIT'?'Preferred first delivery day':'Preferred delivery day'}<input id="preferred-delivery-date" type="date" required min={minimum} value={selected} onChange={event=>onDate(event.target.value)} aria-describedby="delivery-date-help"/></label><p id="delivery-date-help" className="delivery-helper">{minimum && `You can request ${deliveryDayLabel(minimum)} or later. `}Farmmerce will confirm the date, address coverage and any delivery charges before fulfilment. Any extra charge for separate deliveries requires your agreement.</p>
  </>}</section>;
}
