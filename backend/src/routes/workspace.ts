import express, { RequestHandler } from 'express';
import { PrismaClient } from '@prisma/client';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middleware/authMiddleware';
import { authenticateTraceToken } from '../middleware/traceAuth';

const OPEN_STATUSES = ['PENDING', 'CONFIRMED', 'READY_FOR_PICKUP', 'SHIPPED'];
const NEXT: Record<string, string[]> = {
    PENDING: ['CONFIRMED', 'CANCELLED'], CONFIRMED: ['READY_FOR_PICKUP', 'CANCELLED'],
    READY_FOR_PICKUP: ['SHIPPED', 'DELIVERED', 'CANCELLED'], SHIPPED: ['DELIVERED'], DELIVERED: [], CANCELLED: []
};
const productFields = { id: true, name: true, farmerId: true, unit: true, imageUrl: true, traceabilityId: true };

export function createWorkspaceRouter(db: PrismaClient, authenticate: RequestHandler) {
    const router = express.Router();
    router.use(authenticate);
    // Reload the account for each request; client role and userId query parameters confer no access.
    router.use(async (req: AuthRequest, res, next) => {
        try {
            const account = await db.user.findUnique({ where: { id: req.user?.userId }, select: { id: true, role: true } });
            if (!account) return void res.status(401).json({ error: 'Please sign in again.' });
            req.user = { userId: account.id, role: account.role }; next();
        } catch { res.status(503).json({ error: 'Workspace unavailable. Please try again.' }); }
    });
    router.get('/summary', async (req: AuthRequest, res) => {
        try {
            const { userId, role } = req.user!;
            const admin = role === 'ADMIN' && req.query.mode === 'admin';
            const supplier = role === 'FARMER' && req.query.mode === 'supplier';
            const productWhere = admin ? {} : { farmerId: userId };
            const orderWhere = admin ? {} : supplier ? { items: { some: { product: { farmerId: userId } } } } : { buyerId: userId };
            const orders = await db.order.findMany({ where: orderWhere, orderBy: { createdAt: 'desc' }, take: 5, include: { buyer: { select: { name: true } }, items: { where: supplier ? { product: { farmerId: userId } } : {}, include: { product: { select: productFields } } } } });
            const [orderCount, openOrders, deliveredOrders] = await Promise.all([
                db.order.count({ where: orderWhere }), db.order.count({ where: { ...orderWhere, status: { in: OPEN_STATUSES } } }),
                db.order.count({ where: { ...orderWhere, status: 'DELIVERED' } })
            ]);
            const recentOrders = supplier ? orders.map(order => ({ ...order, totalAmount: order.items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0), paymentMethod: undefined })) : orders;
            const result: any = { orderCount, openOrders, deliveredOrders, recentOrders, updatedAt: new Date().toISOString() };
            if (admin || supplier) {
                const [productCount, lowStock, missingSource, draftBatches, heldBatches, publishedBatches] = await Promise.all([
                    db.product.count({ where: productWhere }), db.product.count({ where: { ...productWhere, stock: { lte: 5 } } }),
                    db.product.count({ where: { ...productWhere, traceBatches: { none: { publishedAt: { not: null }, status: 'ACTIVE' } } } }),
                    db.traceBatch.count({ where: { product: productWhere, publishedAt: null } }),
                    db.traceBatch.count({ where: { product: productWhere, status: 'ON_HOLD' } }),
                    db.traceBatch.count({ where: { product: productWhere, publishedAt: { not: null } } })
                ]);
                Object.assign(result, { productCount, lowStock, missingSource, draftBatches, heldBatches, publishedBatches });
            }
            if (admin) {
                const [userCount, farmerCount, applications, pendingSettlements, value] = await Promise.all([
                    db.user.count(), db.user.count({ where: { role: 'FARMER' } }), db.profile.count({ where: { applicationStatus: 'PENDING_FARMER' } }),
                    db.settlement.count({ where: { status: 'PENDING' } }), db.order.aggregate({ _sum: { totalAmount: true } })
                ]);
                Object.assign(result, { userCount, farmerCount, applications, pendingSettlements, recordedOrderValue: Number(value._sum.totalAmount || 0) });
            }
            res.json(result);
        } catch (error) { console.error('Workspace summary:', error); res.status(503).json({ error: 'We could not load the overview. Please retry.' }); }
    });
    router.get('/orders', async (req: AuthRequest, res) => {
        try {
            const { userId, role } = req.user!;
            const supplier = role === 'FARMER' && req.query.mode === 'supplier';
            const admin = role === 'ADMIN' && req.query.mode === 'admin';
            const where = admin ? {} : supplier ? { items: { some: { product: { farmerId: userId } } } } : { buyerId: userId };
            const orders = await db.order.findMany({ where, orderBy: { createdAt: 'desc' }, include: {
                _count: {select:{deliveries:{where:{status:{not:'CANCELLED'}}}}}, buyer: { select: { name: true } }, deliveryAgent: { select: { name: true } },
                items: { where: supplier ? { product: { farmerId: userId } } : {}, include: { product: { select: productFields } } }
            } });
            res.json(orders.map(order => supplier ? { ...order, totalAmount: order.items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0), paymentMethod: undefined } : order));
        } catch { res.status(503).json({ error: 'Orders could not be loaded. Please retry.' }); }
    });
    router.patch('/orders/:id', async (req: AuthRequest, res) => {
        if (req.user?.role !== 'ADMIN') return void res.status(403).json({ error: 'Only an administrator can update a whole marketplace order.' });
        const id = Number(req.params.id);
        const { status, trackingNote, expectedStatus, expectedTrackingNote } = req.body;
        if (!Number.isSafeInteger(id) || id <= 0 || typeof status !== 'string' || typeof expectedStatus !== 'string' || typeof expectedTrackingNote !== 'string' || typeof trackingNote !== 'string' || trackingNote.length > 1000) return void res.status(400).json({ error: 'Enter a valid status and a note of up to 1,000 characters.' });
        try {
            const order = await db.order.findUnique({ where: { id } });
            if (!order) return void res.status(404).json({ error: 'Order not found.' });
            if (order.status !== expectedStatus || (order.trackingNote || '') !== expectedTrackingNote) return void res.status(409).json({ error: 'This order changed. Refresh before saving.' });
            if (status !== order.status && status !== 'CONFIRMED' && await db.orderDelivery.count({where:{orderId:id,status:{not:'CANCELLED'}}})) return void res.status(409).json({error:'Use the individual delivery controls for orders with a delivery plan.'});
            if (status !== order.status && !NEXT[order.status]?.includes(status)) return void res.status(409).json({ error: 'That order status change is not available.' });
            await db.$transaction(async tx => {
                await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${id} FOR UPDATE`;
                if (status !== order.status && status !== 'CONFIRMED' && await tx.orderDelivery.count({where:{orderId:id,status:{not:'CANCELLED'}}})) throw new Error('CONFLICT');
                const changed = await tx.order.updateMany({ where: { id, status: expectedStatus, updatedAt: order.updatedAt }, data: { status, trackingNote: trackingNote.trim() } });
                if (changed.count !== 1) throw new Error('CONFLICT');
                if (status === 'CANCELLED' && order.status !== 'CANCELLED') {
                    const orderItems = await tx.orderItem.findMany({ where: { orderId: id } });
                    for (const item of orderItems) {
                        await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
                    }
                }
                if (status !== order.status) await tx.notification.create({ data: { userId: order.buyerId, title: `Order #${id} updated`, body: `Order status: ${status.toLowerCase().replace(/_/g, ' ')}. Check your dashboard for details.`, type: 'ORDER' } });
            });
            res.json({ status, trackingNote: trackingNote.trim() });
        } catch (error) { res.status(error instanceof Error && error.message === 'CONFLICT' ? 409 : 503).json({ error: 'Changes were not saved. Refresh and try again.' }); }
    });
    router.get('/group-purchases', async (req: AuthRequest, res) => {
        try {
            const groups = await db.groupMember.findMany({ where: { userId: req.user!.userId }, orderBy: { joinedAt: 'desc' }, select: {
                joinedAt: true, group: { select: { id: true, status: true, expiresAt: true, _count: { select: { members: true } }, deal: { select: { title: true, minParticipants: true, discountPrice: true, active: true, product: { select: productFields } } } } }
            } });
            res.json(groups);
        } catch { res.status(503).json({ error: 'Your group purchases could not be loaded.' }); }
    });
    return router;
}
export default createWorkspaceRouter(prisma, authenticateTraceToken);
