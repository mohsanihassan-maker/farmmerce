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
  const minimum = earliestDay(data, preference);
  const options = [
    { value: 'TOGETHER', title: 'Everything together', text: 'One delivery when all your items are ready.', icon: PackageCheck },
    { value: 'SPLIT', title: 'Separate deliveries are okay', text: 'Receive available items first, with others to follow.', icon: Layers },
  ];

  return (
    <section className="delivery-choice bg-white p-5 sm:p-8 rounded-3xl border border-brand-dark/10 shadow-xs">
      <div className="flex items-center gap-3 mb-5 sm:mb-6 pb-4 border-b border-brand-dark/[0.08]">
        <div className="w-10 h-10 shrink-0 bg-brand-light/50 rounded-xl text-brand-dark flex items-center justify-center border border-brand-dark/10">
          <CalendarDays size={20} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-dark/[0.06] text-brand-dark/70">02</span>
            <h2 className="text-lg sm:text-xl font-extrabold text-brand-dark truncate">Plan your delivery</h2>
          </div>
          <p className="text-xs text-brand-dark/55 mt-0.5">Products may be ready on different days. Choose what suits you.</p>
        </div>
      </div>

      <DataState loading={loading} error={error} retry={retry} />

      {data && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {options.map(({ value, title, text, icon: Icon }) => {
              const isSelected = preference === value;
              return (
                <label
                  key={value}
                  className={`relative flex flex-row items-center gap-3 p-4 pr-12 sm:flex-col sm:items-start sm:gap-0 sm:p-5 rounded-2xl cursor-pointer transition-all border-2 ${
                    isSelected
                      ? 'border-brand-dark bg-brand-light/20'
                      : 'border-brand-dark/10 bg-[#FAF8F5] hover:border-brand-dark/30'
                  }`}
                >
                  <input
                    type="radio"
                    name="deliveryPreference"
                    value={value}
                    checked={isSelected}
                    onChange={() => onPreference(value)}
                    className="absolute top-1/2 -translate-y-1/2 right-4 sm:top-4 sm:translate-y-0 w-4 h-4 accent-brand-dark cursor-pointer"
                  />
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-white border border-brand-dark/10 flex items-center justify-center text-brand-dark sm:mb-3">
                    <Icon size={20} />
                  </div>
                  <div className="min-w-0">
                    <span className="block font-extrabold text-brand-dark text-[15px] sm:text-base">{title}</span>
                    <span className="block text-xs text-brand-dark/60 mt-0.5 font-medium">{text}</span>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="bg-[#FAF8F5] border border-brand-dark/10 rounded-2xl p-4 sm:p-5 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-brand-dark/70">Expected product availability</h3>
            <div className="divide-y divide-brand-dark/[0.06]">
              {data.products.map(product => (
                <div key={product.id} className="flex justify-between items-start gap-4 py-2 text-xs">
                  <span className="font-semibold text-brand-dark/80">{product.name}</span>
                  <strong className="font-extrabold text-brand-dark text-right shrink-0">
                    {product.availableFrom && product.availableFrom.slice(0, 10) > data.today
                      ? deliveryDayLabel(product.availableFrom)
                      : 'Date to be confirmed'}
                  </strong>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-brand-dark/55 pt-1">
              Availability is an estimate. Your confirmed delivery plan will appear in My orders.
            </p>
          </div>

          <div>
            <label
              htmlFor="preferred-delivery-date"
              className="block text-xs font-extrabold text-brand-dark/70 mb-1.5 uppercase tracking-wider"
            >
              {preference === 'SPLIT' ? 'Preferred first delivery day' : 'Preferred delivery day'}
            </label>
            <input
              id="preferred-delivery-date"
              type="date"
              required
              min={minimum}
              value={selected}
              onChange={event => onDate(event.target.value)}
              aria-describedby="delivery-date-help"
              className="w-full sm:max-w-[300px] min-h-[48px] px-4 py-3 bg-[#FAF8F5] border border-brand-dark/15 rounded-xl text-base sm:text-sm font-semibold text-brand-dark focus:bg-white focus:border-brand-green outline-none transition-all"
            />
            <p id="delivery-date-help" className="mt-2 text-xs text-brand-dark/55 leading-relaxed">
              {minimum && `You can request ${deliveryDayLabel(minimum)} or later. `}
              Farmmerce will confirm your delivery date and time window before fulfilment. Separate deliveries are priced per trip.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
