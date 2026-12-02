export class TraceError extends Error { constructor(public status: number, message: string) { super(message); } }
export const EVENT_STAGES = ['HARVESTED','RECEIVED','QUALITY_CHECKED','PACKED','STORED','DISPATCHED','AVAILABLE','CORRECTION'] as const;
export const textField = (value: unknown, label: string, max = 160, optional = false): string => {
    if (optional && (value === undefined || value === null || value === '')) return '';
    if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new TraceError(400, `${label} is required and must be ${max} characters or fewer.`);
    return value.trim();
};
export function dateField(value: unknown, label: string, optional = false): Date | null {
    if (optional && (value === undefined || value === null || value === '')) return null;
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}.*)?$/.test(value)) throw new TraceError(400, `${label} must be a valid date.`);
    const date = new Date(value);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== value.slice(0,10)) throw new TraceError(400, `${label} must be a valid date.`);
    return date;
}
export function batchInput(body: any) {
    if (!body || typeof body !== 'object' || !['string','number'].includes(typeof body.productId)) throw new TraceError(400, 'Choose a valid product.');
    const productId = Number(body.productId);
    if (!Number.isSafeInteger(productId) || productId < 1) throw new TraceError(400, 'Choose a valid product.');
    const harvestDate = dateField(body.harvestDate, 'Harvest / production date', true);
    const bestBefore = dateField(body.bestBefore, 'Best-before date', true);
    if (harvestDate && harvestDate.getTime() > Date.now()) throw new TraceError(400, 'Harvest / production date cannot be in the future.');
    if (harvestDate && bestBefore && bestBefore < harvestDate) throw new TraceError(400, 'Best-before date must follow the harvest / production date.');
    if (body.quantity !== undefined && body.quantity !== null && !['string','number'].includes(typeof body.quantity)) throw new TraceError(400, 'Quantity must be a number.');
    const quantity = body.quantity === '' || body.quantity === null || body.quantity === undefined ? null : Number(body.quantity);
    if (quantity !== null && (!Number.isFinite(quantity) || quantity <= 0 || quantity > 999999999 || Math.abs(quantity * 1000 - Math.round(quantity * 1000)) > 0.0001)) throw new TraceError(400, 'Quantity must be positive, with up to three decimal places.');
    return { productId, originName: textField(body.originName, 'Farm / source name'), originArea: textField(body.originArea, 'Origin area'), harvestDate, bestBefore, quantity, unit: textField(body.unit, 'Unit', 30) };
}
export function eventInput(body: any) {
    if (!body || typeof body !== 'object') throw new TraceError(400, 'Provide a handling record.');
    if (!EVENT_STAGES.includes(body.stage)) throw new TraceError(400, 'Choose a supported handling stage.');
    const occurredAt = dateField(body.occurredAt, 'Event date and time')!;
    if (occurredAt.getTime() > Date.now() + 60000) throw new TraceError(400, 'Handling events cannot be recorded in the future.');
    const note = textField(body.note, 'Note', 1000, true);
    if (body.stage === 'CORRECTION' && !note) throw new TraceError(400, 'Explain what is being corrected. Earlier records remain visible.');
    return { stage: body.stage, occurredAt, location: textField(body.location, 'Event location'), note: note || null };
}
export function publicBatch(batch: any) {
    return { id: batch.id, code: batch.code, originName: batch.originName, originArea: batch.originArea, harvestDate: batch.harvestDate, bestBefore: batch.bestBefore, quantity: batch.quantity, unit: batch.unit, status: batch.status, publishedAt: batch.publishedAt, createdAt: batch.createdAt,
        events: (batch.events || []).map((event: any) => ({ id: event.id, stage: event.stage, occurredAt: event.occurredAt, recordedAt: event.recordedAt, location: event.location, note: event.note, recordedBy: event.actorRole === 'ADMIN' ? 'Farmmerce team' : 'Supplier' })) };
}
