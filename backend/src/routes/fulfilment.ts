import express, { RequestHandler } from 'express';
import { PrismaClient } from '@prisma/client';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middleware/authMiddleware';
import { authenticateTraceToken } from '../middleware/traceAuth';
import { DeliveryError, deliveryDate, dateKey, lagosToday } from '../utils/deliveryDates';
import { parseFreeDeliveryThreshold } from '../utils/deliveryFees';

const includePlan = { items: { include: { product: { select: { id: true, name: true, unit: true, farmerId: true, availableFrom: true } } } }, deliveries: { orderBy: { scheduledDate: 'asc' as const }, include: { items: true } } };
const orderId = (value: string) => { const id = Number(value); if (!Number.isSafeInteger(id) || id <= 0) throw new DeliveryError(400, 'Invalid order.'); return id; };
const optionalText = (value: unknown, max: number) => { if (value == null || value === '') return null; if (typeof value !== 'string' || value.trim().length > max) throw new DeliveryError(400, `Use text of up to ${max} characters.`); return value.trim() || null; };
const fail = (res: express.Response, error: unknown) => res.status(error instanceof DeliveryError ? error.status : 503).json({ error: error instanceof DeliveryError ? error.message : 'Delivery changes could not be completed. Please retry.' });

export function createFulfilmentRouter(db: PrismaClient, authenticate: RequestHandler) {
    const router = express.Router();
    router.get('/availability', async (req, res) => {
        try {
            const raw = String(req.query.productIds || '').split(',');
            if (!raw.length || raw.length > 100 || raw.some(value => !/^\d+$/.test(value) || Number(value) <= 0)) throw new DeliveryError(400, 'Some basket items need availability confirmation before checkout.');
            const ids = [...new Set(raw.map(Number))];
            const products = await db.product.findMany({ where: { id: { in: ids } }, select: { id: true, name: true, stock: true, availableFrom: true } });
            if (products.length !== ids.length) throw new DeliveryError(409, 'A basket item is no longer available. Please review your basket.');
            res.json({ products, today: lagosToday(), timeZone: 'Africa/Lagos' });
        } catch (error) { fail(res, error); }
    });
    router.get('/delivery-zones', async (req, res) => {
        try {
            const [zones, setting] = await Promise.all([
                db.deliveryZone.findMany({
                    where: { active: true },
                    orderBy: [{ state: 'asc' }, { name: 'asc' }],
                    select: { id: true, name: true, state: true, fee: true }
                }),
                db.globalSetting.findUnique({ where: { key: 'free_delivery_threshold' } })
            ]);
            res.json({
                zones: zones.map(z => ({ ...z, fee: Number(z.fee) })),
                freeDeliveryThreshold: parseFreeDeliveryThreshold(setting?.value)
            });
        } catch (error) { fail(res, error); }
    });
    router.use(authenticate);
    router.use(async (req: AuthRequest, res, next) => {
        try {
            const account = await db.user.findUnique({ where: { id: req.user?.userId }, select: { id: true, role: true } });
            if (!account) throw new DeliveryError(401, 'Please sign in again.');
            req.user = { userId: account.id, role: account.role }; next();
        } catch (error) { fail(res, error); }
    });
    router.patch('/products/:id/availability', async (req: AuthRequest, res) => {
        try {
            const id = orderId(req.params.id);
            const product = await db.product.findUnique({ where: { id } });
            if (!product || (req.user!.role !== 'ADMIN' && !(req.user!.role === 'FARMER' && product.farmerId === req.user!.userId))) throw new DeliveryError(404, 'Product not found.');
            const availableFrom = req.body.availableFrom === null ? null : deliveryDate(req.body.availableFrom, true);
            const result = await db.product.update({ where: { id }, data: { availableFrom }, select: { id: true, availableFrom: true } });
            res.json(result);
        } catch (error) { fail(res, error); }
    });
    router.get('/orders/:id', async (req: AuthRequest, res) => {
        try {
            const order = await db.order.findUnique({ where: { id: orderId(req.params.id) }, include: includePlan });
            if (!order) throw new DeliveryError(404, 'Order not found.');
            const supplier = req.user!.role === 'FARMER' && order.items.some(item => item.product.farmerId === req.user!.userId);
            if (req.user!.role !== 'ADMIN' && order.buyerId !== req.user!.userId && !supplier) throw new DeliveryError(404, 'Order not found.');
            const items = supplier && order.buyerId !== req.user!.userId ? order.items.filter(item => item.product.farmerId === req.user!.userId) : order.items;
            const visibleIds = new Set(items.map(item => item.id));
            res.json({ id: order.id, status: order.status, preferredDate: dateKey(order.deliveryDate), deliveryPreference: order.deliveryPreference, today: lagosToday(),
                items: items.map(item => ({ id: item.id, quantity: item.quantity, product: item.product })),
                deliveries: order.deliveries.map(delivery => ({ id: delivery.id, scheduledDate: dateKey(delivery.scheduledDate), timeWindow: delivery.timeWindow, customerNote: delivery.customerNote, status: delivery.status, updatedAt: delivery.updatedAt, items: delivery.items.filter(item => visibleIds.has(item.orderItemId)).map(item => ({ orderItemId: item.orderItemId, quantity: item.quantity })) })).filter(delivery => delivery.items.length)
            });
        } catch (error) { fail(res, error); }
    });
    router.post('/orders/:id/deliveries', async (req: AuthRequest, res) => {
        try {
            if (req.user!.role !== 'ADMIN') throw new DeliveryError(403, 'Only the Farmmerce team can schedule customer deliveries.');
            const id = orderId(req.params.id);
            const scheduledDate = deliveryDate(req.body.scheduledDate);
            const timeWindow = optionalText(req.body.timeWindow, 80);
            const customerNote = optionalText(req.body.customerNote, 500);
            const lines = req.body.items;
            if (!Array.isArray(lines) || !lines.length || lines.length > 100 || lines.some(line => !Number.isSafeInteger(line.orderItemId) || !Number.isSafeInteger(line.quantity) || line.quantity <= 0) || new Set(lines.map(line => line.orderItemId)).size !== lines.length) throw new DeliveryError(400, 'Select items and a positive whole quantity for this delivery.');
            const result = await db.$transaction(async tx => {
                // All allocation/status operations lock the parent order so concurrent
                // requests cannot schedule the same units into separate deliveries.
                await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${id} FOR UPDATE`;
                const order = await tx.order.findUnique({ where: { id }, include: includePlan });
                if (!order) throw new DeliveryError(404, 'Order not found.');
                if (['CANCELLED','DELIVERED'].includes(order.status)) throw new DeliveryError(409, 'This order is closed to new delivery plans.');
                if (order.deliveryDate && dateKey(scheduledDate)! < dateKey(order.deliveryDate)!) throw new DeliveryError(409, 'Choose the customer’s requested day or a later date.');
                const allocated = (itemId: number) => order.deliveries.filter(delivery => delivery.status !== 'CANCELLED').flatMap(delivery => delivery.items).filter(item => item.orderItemId === itemId).reduce((sum, item) => sum + item.quantity, 0);
                for (const line of lines) {
                    const item = order.items.find(item => item.id === line.orderItemId);
                    if (!item) throw new DeliveryError(400, 'A selected item does not belong to this order.');
                    if (line.quantity > item.quantity - allocated(item.id)) throw new DeliveryError(409, 'Some units are already scheduled. Refresh the delivery plan.');
                    if (item.product.availableFrom && dateKey(scheduledDate)! < dateKey(item.product.availableFrom)!) throw new DeliveryError(409, `${item.product.name} is not expected to be available on that date.`);
                }
                if (order.deliveryPreference !== 'SPLIT' && order.items.some(item => (lines.find(line => line.orderItemId === item.id)?.quantity || 0) !== item.quantity - allocated(item.id))) throw new DeliveryError(409, 'This customer requested one delivery. Schedule every remaining item together.');
                const delivery = await tx.orderDelivery.create({ data: { orderId: id, scheduledDate, timeWindow, customerNote, createdBy: req.user!.userId, items: { create: lines.map(line => ({ orderItemId: line.orderItemId, quantity: line.quantity })) } }, include: { items: true } });
                await tx.notification.create({ data: { userId: order.buyerId, title: `Delivery scheduled for order #${id}`, body: `A delivery is scheduled for ${dateKey(scheduledDate)}${timeWindow ? `, ${timeWindow}` : ''}. See your order for the included items.`, type: 'ORDER' } });
                return { id: delivery.id, scheduledDate: dateKey(delivery.scheduledDate), status: delivery.status };
            });
            res.status(201).json(result);
        } catch (error) { fail(res, error); }
    });
    router.patch('/orders/:id/deliveries/:deliveryId/status', async (req: AuthRequest, res) => {
        try {
            if (req.user!.role !== 'ADMIN') throw new DeliveryError(403, 'Only the Farmmerce team can update a delivery.');
            const id = orderId(req.params.id);
            const { status, expectedStatus } = req.body;
            const allowed: Record<string, string[]> = { SCHEDULED: ['DISPATCHED','CANCELLED'], DISPATCHED: ['DELIVERED'], DELIVERED: [], CANCELLED: [] };
            if (typeof expectedStatus !== 'string' || !allowed[expectedStatus]?.includes(status)) throw new DeliveryError(400, 'Choose a valid delivery status change.');
            await db.$transaction(async tx => {
                await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${id} FOR UPDATE`;
                const order = await tx.order.findUnique({ where: { id }, include: includePlan });
                const delivery = order?.deliveries.find(item => item.id === req.params.deliveryId);
                if (!order || !delivery) throw new DeliveryError(404, 'Delivery not found.');
                if (order.status === 'CANCELLED' || delivery.status !== expectedStatus) throw new DeliveryError(409, 'The delivery changed. Refresh before updating it.');
                if (status === 'DISPATCHED' && (dateKey(delivery.scheduledDate)! > lagosToday() || delivery.items.some(line => {const item = order.items.find(item => item.id === line.orderItemId);return item?.product.availableFrom && dateKey(item.product.availableFrom)! > lagosToday();}))) throw new DeliveryError(409, 'This delivery is scheduled or expected to be available on a future date.');
                await tx.orderDelivery.update({ where: { id: delivery.id }, data: { status } });
                if (status === 'DELIVERED') {
                    const delivered = order.deliveries.filter(item => item.id === delivery.id || item.status === 'DELIVERED').flatMap(item => item.items);
                    const complete = order.items.every(item => delivered.filter(line => line.orderItemId === item.id).reduce((sum,line) => sum + line.quantity,0) >= item.quantity);
                    if (complete) await tx.order.update({ where: { id }, data: { status: 'DELIVERED' } });
                }
                await tx.notification.create({ data: { userId: order.buyerId, title: `Delivery ${String(status).toLowerCase()} · Order #${id}`, body: 'Your delivery plan has been updated. See the items and dates in your order.', type: 'ORDER' } });
            });
            res.json({ success: true });
        } catch (error) { fail(res, error); }
    });
    return router;
}
export default createFulfilmentRouter(prisma, authenticateTraceToken);
