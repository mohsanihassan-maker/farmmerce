import express from 'express';
import { PrismaClient } from '@prisma/client';
import defaultPrisma from '../utils/prisma';
import { AuthRequest } from '../middleware/authMiddleware';
import { DeliveryError, deliveryDate, earliestDelivery } from '../utils/deliveryDates';
import { calculateDeliveryFee, countDeliveryTrips, parseFreeDeliveryThreshold } from '../utils/deliveryFees';
import { sendOrderConfirmationEmail, sendOrderStatusEmail } from '../utils/mailer';

export function createOrderRouter(prisma: PrismaClient) {
const router = express.Router();

// POST /api/orders - Create a new order
router.post('/', async (req: AuthRequest, res) => {
    try {
        const account = req.user && await prisma.user.findUnique({where:{id:req.user.userId},select:{id:true,name:true,email:true}});
        if (!account) throw new DeliveryError(401, 'Please sign in to place your order.');
        const { items, shippingAddress, paymentMethod, deliveryPreference, deliveryZoneId } = req.body;
        if (req.body.buyerId !== undefined && Number(req.body.buyerId) !== account.id) throw new DeliveryError(403, 'You can only place an order for your own account.');
        if (!Array.isArray(items) || !items.length || items.length > 100 || items.some(item => !Number.isSafeInteger(item.productId) || item.productId <= 0 || !Number.isSafeInteger(item.quantity) || item.quantity <= 0) || new Set(items.map(item=>item.productId)).size !== items.length) throw new DeliveryError(400, 'Review your basket items and quantities before checking out.');
        if (typeof shippingAddress !== 'string' || !shippingAddress.trim() || shippingAddress.length > 1000) throw new DeliveryError(400, 'Enter a delivery address.');
        if (!['card','cod'].includes(paymentMethod)) throw new DeliveryError(400, 'Choose a payment method.');
        if (!['TOGETHER','SPLIT'].includes(deliveryPreference)) throw new DeliveryError(400, 'Choose one delivery or allow separate deliveries.');
        const zoneId = Number(deliveryZoneId);
        if (!Number.isSafeInteger(zoneId) || zoneId <= 0) throw new DeliveryError(400, 'Choose a delivery zone.');
        const preferred = deliveryDate(req.body.deliveryDate);
        const order = await prisma.$transaction(async tx => {
            const zone = await tx.deliveryZone.findUnique({ where: { id: zoneId } });
            if (!zone || !zone.active) throw new DeliveryError(400, 'We do not deliver to that area right now. Choose an available delivery zone.');
            const thresholdRow = await tx.globalSetting.findUnique({ where: { key: 'free_delivery_threshold' } });
            const products = await tx.product.findMany({where:{id:{in:items.map(item=>item.productId)}}});
            if (products.length !== items.length) throw new DeliveryError(409, 'A basket item is no longer available. Please review your basket.');
            const earliest = earliestDelivery(products,deliveryPreference);
            if (preferred.toISOString().slice(0,10) < earliest) throw new DeliveryError(409, `Based on current product availability, choose ${earliest} or a later date.`);
            let itemsSubtotal = 0;
            const lines = [];
            for (const item of [...items].sort((a,b)=>a.productId-b.productId)) {
                const product = products.find(product=>product.id===item.productId)!;
                const reserved = await tx.product.updateMany({where:{id:product.id,stock:{gte:item.quantity}},data:{stock:{decrement:item.quantity}}});
                if (reserved.count !== 1) throw new DeliveryError(409, `${product.name} does not have enough stock. Please review your basket.`);
                itemsSubtotal += Number(product.price) * item.quantity;
                lines.push({productId:product.id,quantity:item.quantity,price:product.price});
            }
            const trips = countDeliveryTrips(products, deliveryPreference);
            const feeCalc = calculateDeliveryFee({
                subtotal: itemsSubtotal,
                zoneFee: Number(zone.fee),
                trips,
                freeThreshold: parseFreeDeliveryThreshold(thresholdRow?.value)
            });
            const totalAmount = itemsSubtotal + feeCalc.deliveryFee;
            const created = await tx.order.create({
                data:{
                    buyerId:account.id,
                    totalAmount,
                    deliveryFee:feeCalc.deliveryFee,
                    deliveryTrips:trips,
                    deliveryZoneId:zone.id,
                    deliveryZoneName:zone.name,
                    shippingAddress:shippingAddress.trim(),
                    paymentMethod,
                    deliveryDate:preferred,
                    deliveryPreference,
                    status:'PENDING',
                    items:{create:lines}
                },
                include:{items:{include:{product:true}}}
            });
            for (const farmerId of new Set(products.map(product=>product.farmerId))) await tx.notification.create({data:{userId:farmerId,title:'New order received',body:`Order #${created.id} includes your products. Review its requested day and availability before fulfilment.`,type:'ORDER'}});
            return created;
        });
        if (paymentMethod === 'cod' && account.email) {
            await sendOrderConfirmationEmail({
                orderId: order.id,
                buyerName: account.name,
                buyerEmail: account.email,
                totalAmount: Number(order.totalAmount),
                deliveryFee: Number(order.deliveryFee ?? 0),
                deliveryZoneName: order.deliveryZoneName,
                deliveryDate: order.deliveryDate,
                deliveryPreference: order.deliveryPreference,
                deliveryTrips: order.deliveryTrips,
                shippingAddress: order.shippingAddress,
                paymentMethod: order.paymentMethod,
                items: order.items.map(item => ({
                    name: item.product?.name || 'Farmmerce Item',
                    quantity: item.quantity,
                    price: Number(item.price)
                }))
            });
        }
        res.status(201).json(order);
    } catch (error) {
        res.status(error instanceof DeliveryError ? error.status : 503).json({error:error instanceof DeliveryError?error.message:'Your order was not created. Please try again.'});
    }
});

// GET /api/orders - Get orders with optional filtering
router.get('/', async (req: AuthRequest, res) => {
    try {
        const { buyerId, farmerId } = req.query;
        let where: any = {};
        if (req.user?.role !== 'ADMIN') {
            if (buyerId && Number(buyerId) !== req.user?.userId) return void res.status(403).json({error:'You can only view your own purchases.'});
            if (farmerId && (req.user?.role !== 'FARMER' || Number(farmerId) !== req.user.userId)) return void res.status(403).json({error:'You can only view your own incoming items.'});
            if (!buyerId && !farmerId) where.buyerId = req.user?.userId;
        }

        if (buyerId) {
            where.buyerId = Number(buyerId);
        }

        if (farmerId) {
            // Filter orders that contain products from this farmer
            where.items = {
                some: {
                    product: {
                        farmerId: Number(farmerId)
                    }
                }
            };
        }

        const orders = await prisma.order.findMany({
            where,
            include: {
                items: {
                    include: { product: true }
                },
                buyer: {
                    select: { name: true, email: true }
                },
                deliveryAgent: {
                    select: { name: true, phone: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        // If filtering by farmer, we might want to filter the items shown to only those belong to the farmer
        // but for now, showing the whole order is okay for simple logic, or we can filter in JS.
        let result = orders;
        if (farmerId) {
            result = orders.map(order => ({
                ...order,
                // Optional: Filter items to only show those belonging to this farmer
                items: order.items.filter(item => item.product.farmerId === Number(farmerId)),
                totalAmount: order.items.filter(item => item.product.farmerId === Number(farmerId)).reduce((sum,item)=>sum+Number(item.price)*item.quantity,0) as any
            }));
        }

        res.json(result);
    } catch (error) {
        console.error('Fetch Orders Error:', error);
        res.status(500).json({ error: 'Failed to fetch orders' });
    }
});

// GET /api/orders/user/:userId - Get orders for a user (Legacy/Helper)
router.get('/user/:userId', async (req: AuthRequest, res) => {
    try {
        const { userId } = req.params;
        if (req.user?.role !== 'ADMIN' && Number(userId) !== req.user?.userId) return void res.status(403).json({error:'You can only view your own purchases.'});
        const orders = await prisma.order.findMany({
            where: { buyerId: Number(userId) },
            include: {
                items: {
                    include: { product: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(orders);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch user orders' });
    }
});

// GET /api/orders/:id - Get specific order details
router.get('/:id', async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const order = await prisma.order.findUnique({
            where: { id: Number(id) },
            include: {
                items: {
                    include: { product: true }
                },
                buyer: {
                    select: { name: true, email: true }
                },
                deliveryAgent: {
                    select: { name: true, phone: true }
                }
            }
        });
        if (!order) return res.status(404).json({ error: 'Order not found' });
        if (req.user?.role !== 'ADMIN' && order.buyerId !== req.user?.userId) return void res.status(404).json({error:'Order not found'});
        res.json(order);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch order' });
    }
});

// PUT /api/orders/:id/status - Update order status or tracking note
router.put('/:id/status', async (req: AuthRequest, res) => {
    if (req.user?.role !== 'ADMIN') return void res.status(403).json({error:'Only the Farmmerce team can update a marketplace order.'});
    try {
        const { id } = req.params;
        const { status, trackingNote } = req.body;
        if (trackingNote !== undefined && (typeof trackingNote !== 'string' || trackingNote.length > 1000)) return void res.status(400).json({error:'Use a note of up to 1,000 characters.'});
        const result = await prisma.$transaction(async tx => {
            await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${Number(id)} FOR UPDATE`;
            const current = await tx.order.findUnique({where:{id:Number(id)}});
            if(!current)throw new DeliveryError(404,'Order not found.');
            const statusChanged = Boolean(status && status!==current.status);
            if(statusChanged){
                const next:Record<string,string[]>={PENDING:['CONFIRMED','CANCELLED'],CONFIRMED:['READY_FOR_PICKUP','CANCELLED'],READY_FOR_PICKUP:['SHIPPED','DELIVERED','CANCELLED'],SHIPPED:['DELIVERED'],DELIVERED:[],CANCELLED:[]};
                if(!next[current.status]?.includes(status))throw new DeliveryError(409,'That order status change is not available.');
                if(status!=='CONFIRMED' && await tx.orderDelivery.count({where:{orderId:Number(id),status:{not:'CANCELLED'}}}))throw new DeliveryError(409,'Use the individual delivery controls for this order.');
            }
            const updated=await tx.order.update({where:{id:Number(id)},data:{...(status&&{status}),...(trackingNote!==undefined&&{trackingNote})}});
            if(status==='CANCELLED' && current.status!=='CANCELLED'){
                const orderItems = await tx.orderItem.findMany({where:{orderId:Number(id)}});
                for(const item of orderItems){
                    await tx.product.update({where:{id:item.productId},data:{stock:{increment:item.quantity}}});
                }
            }
            if(statusChanged)await tx.notification.create({data:{userId:current.buyerId,title:`Order #${id} updated`,body:`Order status: ${String(status).toLowerCase().replace(/_/g,' ')}. Review the delivery plan in My orders.`,type:'ORDER'}});
            const buyer = statusChanged ? await tx.user.findUnique({where:{id:current.buyerId},select:{name:true,email:true}}) : null;
            return { updated, statusChanged, buyer };
        });

        if (result.statusChanged && result.buyer?.email) {
            await sendOrderStatusEmail({
                orderId: result.updated.id,
                buyerName: result.buyer.name,
                buyerEmail: result.buyer.email,
                status: result.updated.status,
                trackingNote: result.updated.trackingNote
            });
        }

        res.json(result.updated);
    } catch (error) {
        res.status(error instanceof DeliveryError?error.status:503).json({ error:error instanceof DeliveryError?error.message:'Failed to update order status' });
    }
});

return router;
}
export default createOrderRouter(defaultPrisma);
