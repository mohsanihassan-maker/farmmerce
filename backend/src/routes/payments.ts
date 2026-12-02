import express from 'express';
import prisma from '../utils/prisma';
import crypto from 'crypto';
import axios from 'axios';
import { authenticateTraceToken } from '../middleware/traceAuth';
import { AuthRequest } from '../middleware/authMiddleware';

const router = express.Router();

// Paystack Secret Key
const PAYSTACK_SECRET = process.env.PAYSTACK_SECRET;

// POST /api/payments/initialize
router.post('/initialize', authenticateTraceToken, async (req: AuthRequest, res) => {
    try {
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

        const payerEmail = email || order.buyer?.email;
        const amountInKobo = Math.round(Number(order.totalAmount) * 100);

        if (!payerEmail || amountInKobo <= 0) {
            return res.status(400).json({ error: 'Invalid payment details for order' });
        }

        const response = await axios.post(
            'https://api.paystack.co/transaction/initialize',
            {
                email: payerEmail,
                amount: amountInKobo,
                callback_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/orders`,
                metadata: {
                    orderId: order.id,
                    custom_fields: [
                        {
                            display_name: "Order ID",
                            variable_name: "order_id",
                            value: order.id
                        }
                    ]
                }
            },
            {
                headers: {
                    Authorization: `Bearer ${PAYSTACK_SECRET}`,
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
        const { reference, orderId } = req.body;
        const id = Number(orderId);

        if (!reference || !Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({ error: 'Missing verification details' });
        }

        const order = await prisma.order.findUnique({ where: { id } });
        if (!order || (req.user?.role !== 'ADMIN' && order.buyerId !== req.user?.userId)) {
            return res.status(404).json({ error: 'Order not found' });
        }

        const response = await axios.get(
            `https://api.paystack.co/transaction/verify/${encodeURIComponent(String(reference))}`,
            {
                headers: {
                    Authorization: `Bearer ${PAYSTACK_SECRET}`
                }
            }
        );

        const txData = response.data?.data;
        const expectedAmountKobo = Math.round(Number(order.totalAmount) * 100);
        const metaOrderId = Number(txData?.metadata?.orderId);

        if (
            txData?.status === 'success' &&
            txData?.amount >= expectedAmountKobo &&
            (!Number.isSafeInteger(metaOrderId) || metaOrderId === order.id)
        ) {
            await prisma.order.update({
                where: { id: order.id },
                data: {
                    status: 'CONFIRMED',
                    paymentMethod: 'card'
                }
            });
            res.json({ message: 'Payment verified and order updated' });
        } else {
            res.status(400).json({ error: 'Payment verification failed or amount mismatch', details: txData });
        }
    } catch (error: any) {
        console.error('Payment Verify Error:', error.response?.data || error.message);
        res.status(500).json({ error: 'Failed to verify payment', details: error.response?.data });
    }
});

// Webhook for Paystack - Authenticated via HMAC signature, not user JWT
router.post('/webhook', async (req, res) => {
    try {
        const secret = PAYSTACK_SECRET || '';
        const hash = crypto.createHmac('sha512', secret).update(JSON.stringify(req.body)).digest('hex');
        
        if (secret && hash === req.headers['x-paystack-signature']) {
            const event = req.body;
            console.log(`[PAYSTACK WEBHOOK] Received event: ${event.event}`);

            if (event.event === 'charge.success') {
                const orderId = Number(event.data?.metadata?.orderId);
                const { reference, amount } = event.data || {};

                if (Number.isSafeInteger(orderId) && orderId > 0) {
                    const order = await prisma.order.findUnique({ where: { id: orderId } });
                    const expectedKobo = order ? Math.round(Number(order.totalAmount) * 100) : 0;
                    if (order && amount >= expectedKobo) {
                        await prisma.order.update({
                            where: { id: orderId },
                            data: {
                                status: 'CONFIRMED',
                                paymentMethod: 'card'
                            }
                        });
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
