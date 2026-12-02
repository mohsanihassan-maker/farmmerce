export class DeliveryError extends Error {
    constructor(public status: number, message: string) { super(message); }
}
export function lagosToday(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const part = (type: string) => parts.find(item => item.type === type)!.value;
    return `${part('year')}-${part('month')}-${part('day')}`;
}
export function deliveryDate(value: unknown, allowPast = false, now = new Date()) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new DeliveryError(400, 'Choose a valid delivery date.');
    const date = new Date(`${value}T00:00:00.000Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new DeliveryError(400, 'Choose a valid delivery date.');
    if (!allowPast && value < lagosToday(now)) throw new DeliveryError(400, 'Delivery dates cannot be in the past.');
    return date;
}
export function dateKey(value: Date | null | undefined) { return value?.toISOString().slice(0, 10) || null; }
export function earliestDelivery(products: { availableFrom: Date | null }[], preference: string, today = lagosToday()) {
    const dates = products.map(product => {const ready = dateKey(product.availableFrom);return ready && ready > today ? ready : today;});
    return dates.length ? dates.reduce((chosen, value) => preference === 'SPLIT' ? (value < chosen ? value : chosen) : (value > chosen ? value : chosen)) : today;
}
