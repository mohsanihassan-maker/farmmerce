import { dateKey, lagosToday } from './deliveryDates';

export function countDeliveryTrips(
    products: { availableFrom: Date | null }[],
    preference: string,
    today = lagosToday(),
): number {
    if (preference !== 'SPLIT') return 1;
    const dates = products.map(product => {
        const ready = dateKey(product.availableFrom);
        return ready && ready > today ? ready : today;
    });
    return Math.max(1, new Set(dates).size);
}

export function parseFreeDeliveryThreshold(raw: string | null | undefined): number | null {
    if (raw === null || raw === undefined || raw === '') return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function calculateDeliveryFee(input: {
    subtotal: number;
    zoneFee: number;
    trips: number;
    freeThreshold: number | null;
}) {
    const trips = Math.max(1, Math.floor(input.trips));
    const perTripFee = Math.max(0, Number(input.zoneFee));
    const freeDeliveryApplied = input.freeThreshold !== null && input.subtotal >= input.freeThreshold;
    const deliveryFee = freeDeliveryApplied ? 0 : Math.round(perTripFee * trips);
    const amountToFreeDelivery = input.freeThreshold !== null ? Math.max(0, input.freeThreshold - input.subtotal) : null;
    return { deliveryFee, freeDeliveryApplied, trips, perTripFee, amountToFreeDelivery };
}
