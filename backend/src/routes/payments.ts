import express from 'express';
import prisma from '../utils/prisma';
import crypto from 'crypto';
import axios from 'axios';
import { authenticateTraceToken } from '../middleware/traceAuth';
import { AuthRequest } from '../middleware/authMiddleware';
import { sendOrderConfirmationEmail } from '../utils/mailer';

const router = express.Router();

const getPaystackSecret = () => (process.env.PAYSTACK_SECRET || '').trim();

export function isPaystackConfigured(secret: string): boolean {
    return Boolean(secret) && !secret.includes('your_real_secret_key') && /^sk_(test|live)_/.test(secret);
}

export function verifyPaystackSignature(
    rawPayload: Buffer | string,
    signature: string | undefined,
    secret: string
): boolean {
    if (!secret || !signature) return false;
    const expectedHex = crypto.createHmac('sha512', secret).update(rawPayload).digest('hex');
    const expectedBuf = Buffer.from(expectedHex, 'utf8');
    const actualBuf = Buffer.from(signature.trim(), 'utf8');
    if (expectedBuf.length !== actualBuf.length) return false;
    return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

async function confirmOrderPayment(orderId: number, paidAmountKobo: number) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
        return { ok: false as const, reason: 'not_found' as const };
    }
    const expectedAmountKobo = Math.round(Number(order.totalAmount) * 100);
    if (!Number.isFinite(paidAmountKobo) || paidAmountKobo < expectedAmountKobo) {
        return { ok: false as const, reason: 'amount_mismatch' as const };
    }
    if (order.status === 'PENDING') {
        const updateResult = await prisma.order.updateMany({
            where: { id: orderId, status: 'PENDING' },
            data: {
                status: 'CONFIRMED',
                paymentMethod: 'card'
            }
        });
        if (updateResult.count === 1) {
            try {
                const fullOrder = await prisma.order.findUnique({
                    where: { id: orderId },
                    include: {
                        buyer: { select: { name: true, email: true } },
                        items: { include: { product: { select: { name: true } } } }
                    }
                });
                if (fullOrder?.buyer?.email) {
                    await sendOrderConfirmationEmail({
                        orderId: fullOrder.id,
                        buyerName: fullOrder.buyer.name,
                        buyerEmail: fullOrder.buyer.email,
                        totalAmount: Number(fullOrder.totalAmount),
                        deliveryFee: Number(fullOrder.deliveryFee ?? 0),
                        deliveryZoneName: fullOrder.deliveryZoneName,
                        deliveryDate: fullOrder.deliveryDate,
                        deliveryPreference: fullOrder.deliveryPreference,
                        deliveryTrips: fullOrder.deliveryTrips,
                        shippingAddress: fullOrder.shippingAddress,
                        paymentMethod: 'card',
                        items: fullOrder.items.map(item => ({
                            name: item.product?.name || 'Farmmerce Item',
                            quantity: item.quantity,
                            price: Number(item.price)
                        }))
                    });
                }
            } catch (emailErr: any) {
                console.warn('[EMAIL] Failed sending card receipt:', emailErr?.message || emailErr);
            }
        }
        return { ok: true as const, status: 'CONFIRMED', updated: true };
    }
    return { ok: true as const, status: order.status, updated: false };
}

// POST /api/payments/initialize
router.post('/initialize', authenticateTraceToken, async (req: AuthRequest, res) => {
    try {
        const secret = getPaystackSecret();
        if (!isPaystackConfigured(secret)) {
            return res.status(503).json({
                error: 'Online card payment is not configured yet. Please choose Pay on Delivery or try again later.'
            });
        }

        const { orderId, email } = req.body;
        const id = Number(orderId);
        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'Valid orderId is required' });
        }

        const order = await prisma.order.findUnique({
            where: { id },
            include: { buyer: { select: { email: true } } }
        });

        if (!order || (req.user?.role !== 'ADMIN' && order.buyerId !== req.user?.userId)) {
            return res.status(404).json({ error: 'Order not found' });
        }

        if (order.status !== 'PENDING') {
            return res.status(409).json({ error: 'This order has already been paid or processed.' });
        }

        const payerEmail = email || order.buyer?.email;
        const amountInKobo = Math.round(Number(order.totalAmount) * 100);

        if (!payerEmail || amountInKobo <= 0) {
            return res.status(400).json({ error: 'Invalid payment details for order' });
        }

        const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
        const response = await axios.post(
            'https://api.paystack.co/transaction/initialize',
            {
                email: payerEmail,
                amount: amountInKobo,
                callback_url: `${frontendUrl}/orders?orderId=${order.id}`,
                metadata: {
                    orderId: order.id,
                    custom_fields: [
                        {
                            display_name: 'Order ID',
                            variable_name: 'order_id',
                            value: order.id
                        }
                    ]
                }
            },
            {
                headers: {
                    Authorization: `Bearer ${secret}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        res.json(response.data.data);
    } catch (error: any) {
        console.error('Payment Init Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to initialize payment', details: error.response?.data });
    }
});

// POST /api/payments/verify
router.post('/verify', authenticateTraceToken, async (req: AuthRequest, res) => {
    try {
        const secret = getPaystackSecret();
        if (!isPaystackConfigured(secret)) {
            return res.status(503).json({
                error: 'Online card payment is not configured yet. Please choose Pay on Delivery or try again later.'
            });
        }

        const { reference, orderId } = req.body;
        if (typeof reference !== 'string' || !reference.trim()) {
            return res.status(400).json({ error: 'Missing verification details' });
        }

        let explicitOrderId: number | null = null;
        if (orderId !== undefined && orderId !== null && orderId !== '') {
            explicitOrderId = Number(orderId);
            if (!Number.isSafeInteger(explicitOrderId) || explicitOrderId <= 0) {
                return res.status(400).json({ error: 'Invalid orderId' });
            }
        }

        const response = await axios.get(
            `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference.trim())}`,
            {
                headers: {
                    Authorization: `Bearer ${secret}`
                }
            }
        );

        const txData = response.data?.data;
        const metaOrderId = Number(txData?.metadata?.orderId);
        const resolvedOrderId = explicitOrderId ?? (Number.isSafeInteger(metaOrderId) && metaOrderId > 0 ? metaOrderId : null);

        if (!resolvedOrderId) {
            return res.status(400).json({ error: 'Order reference missing from payment transaction' });
        }

        const order = await prisma.order.findUnique({ where: { id: resolvedOrderId } });
        if (!order || (req.user?.role !== 'ADMIN' && order.buyerId !== req.user?.userId)) {
            return res.status(404).json({ error: 'Order not found' });
        }

        if (
            txData?.status !== 'success' ||
            (Number.isSafeInteger(metaOrderId) && metaOrderId !== order.id)
        ) {
            return res.status(400).json({ error: 'Payment verification failed or order mismatch', details: txData });
        }

        const confirmation = await confirmOrderPayment(order.id, Number(txData?.amount || 0));
        if (!confirmation.ok) {
            return res.status(400).json({ error: 'Payment verification failed or amount mismatch', details: txData });
        }

        res.json({
            message: 'Payment verified and order updated',
            orderId: order.id,
            status: confirmation.status
        });
    } catch (error: any) {
        console.error('Payment Verify Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to verify payment', details: error.response?.data });
    }
});

// Webhook for Paystack - Authenticated via HMAC signature, not user JWT
router.post('/webhook', async (req, res) => {
    try {
        const secret = getPaystackSecret();
        const rawPayload: Buffer | string = (req as any).rawBody || JSON.stringify(req.body);
        const signature = req.headers['x-paystack-signature'] as string | undefined;

        if (verifyPaystackSignature(rawPayload, signature, secret)) {
            const event = req.body;
            console.log(`[PAYSTACK WEBHOOK] Received event: ${event.event}`);

            if (event.event === 'charge.success') {
                const orderId = Number(event.data?.metadata?.orderId);
                const reference = event.data?.reference;
                const amount = Number(event.data?.amount || 0);

                if (Number.isSafeInteger(orderId) && orderId > 0) {
                    const result = await confirmOrderPayment(orderId, amount);
                    if (result.ok && result.updated) {
                        console.log(`[PAYSTACK WEBHOOK] Order #${orderId} marked as CONFIRMED (Ref: ${reference})`);
                    }
                }
            }
        } else {
            console.warn('[PAYSTACK WEBHOOK] Invalid signature detected');
        }
    } catch (error: any) {
        console.error('[PAYSTACK WEBHOOK] Error processing webhook:', error.message);
    }

    // Always return 200 to Paystack
    res.sendStatus(200);
});

export default router;
