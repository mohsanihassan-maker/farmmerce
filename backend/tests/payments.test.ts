import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'crypto';
import { once } from 'node:events';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import prisma from '../src/utils/prisma';
import { isPaystackConfigured, verifyPaystackSignature } from '../src/routes/payments';

test('isPaystackConfigured validates key prefix and rejects placeholders', () => {
    assert.equal(isPaystackConfigured(''), false);
    assert.equal(isPaystackConfigured('sk_test_your_real_secret_key_here'), false);
    assert.equal(isPaystackConfigured('pk_test_123456'), false);
    assert.equal(isPaystackConfigured('sk_test_123456'), true);
    assert.equal(isPaystackConfigured('sk_live_123456'), true);
});

test('verifyPaystackSignature validates raw HMAC-SHA512 signatures safely', () => {
    const secret = 'sk_test_webhook_secret_123';
    const rawPayload = Buffer.from(JSON.stringify({ event: 'charge.success', data: { amount: 500000 } }), 'utf8');
    const validSig = crypto.createHmac('sha512', secret).update(rawPayload).digest('hex');

    assert.equal(verifyPaystackSignature(rawPayload, validSig, secret), true);
    assert.equal(verifyPaystackSignature(Buffer.from('{"tampered":true}', 'utf8'), validSig, secret), false);
    assert.equal(verifyPaystackSignature(rawPayload, validSig, 'sk_test_wrong_secret'), false);
    assert.equal(verifyPaystackSignature(rawPayload, undefined, secret), false);
    assert.equal(verifyPaystackSignature(rawPayload, 'short-sig', secret), false);
});

test('payment routes guard placeholders and webhook confirms pending orders idempotently', { timeout: 60000 }, async () => {
    const prevPaystackSecret = process.env.PAYSTACK_SECRET;
    const prevJwtSecret = process.env.JWT_SECRET;
    const testSecret = 'sk_test_payment_integration_secret';
    const jwtSecret =
        process.env.JWT_SECRET && process.env.JWT_SECRET !== 'fallback_secret'
            ? process.env.JWT_SECRET
            : 'test_payment_jwt_secret';
    process.env.JWT_SECRET = jwtSecret;

    const marker = `payment-test-${Date.now()}`;
    const buyer = await prisma.user.create({
        data: {
            email: `${marker}@example.invalid`,
            password: 'not-a-login-credential',
            name: 'Payment Test Buyer',
            role: 'BUYER'
        }
    });

    const order = await prisma.order.create({
        data: {
            buyerId: buyer.id,
            totalAmount: 5000,
            shippingAddress: '10 Test Farm Way, Lagos',
            paymentMethod: 'card',
            status: 'PENDING'
        }
    });

    const authToken = jwt.sign({ userId: buyer.id, role: buyer.role }, jwtSecret, { expiresIn: '1h' });
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;

    try {
        // 1. Placeholder PAYSTACK_SECRET blocks initialization with HTTP 503
        process.env.PAYSTACK_SECRET = 'sk_test_your_real_secret_key_here';
        const initRes = await fetch(`${base}/api/payments/initialize`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${authToken}`
            },
            body: JSON.stringify({ orderId: order.id, email: buyer.email })
        });
        assert.equal(initRes.status, 503);

        // 2. Webhook with invalid signature returns 200 and leaves order PENDING
        process.env.PAYSTACK_SECRET = testSecret;
        const webhookPayload = JSON.stringify({
            event: 'charge.success',
            data: {
                reference: `ref-${marker}`,
                amount: 500000,
                metadata: { orderId: order.id }
            }
        });

        const badSigRes = await fetch(`${base}/api/payments/webhook`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-paystack-signature': 'invalid-signature'
            },
            body: webhookPayload
        });
        assert.equal(badSigRes.status, 200);
        const afterBadSig = await prisma.order.findUnique({ where: { id: order.id } });
        assert.equal(afterBadSig?.status, 'PENDING');

        // 3. Webhook with valid raw-body HMAC signature confirms PENDING order
        const validSig = crypto.createHmac('sha512', testSecret).update(Buffer.from(webhookPayload, 'utf8')).digest('hex');
        const goodSigRes = await fetch(`${base}/api/payments/webhook`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-paystack-signature': validSig
            },
            body: webhookPayload
        });
        assert.equal(goodSigRes.status, 200);
        const afterGoodSig = await prisma.order.findUnique({ where: { id: order.id } });
        assert.equal(afterGoodSig?.status, 'CONFIRMED');
        assert.equal(afterGoodSig?.paymentMethod, 'card');

        // 4. Replaying charge.success after order reaches SHIPPED never downgrades it back to CONFIRMED
        await prisma.order.update({ where: { id: order.id }, data: { status: 'SHIPPED' } });
        const replayRes = await fetch(`${base}/api/payments/webhook`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-paystack-signature': validSig
            },
            body: webhookPayload
        });
        assert.equal(replayRes.status, 200);
        const afterReplay = await prisma.order.findUnique({ where: { id: order.id } });
        assert.equal(afterReplay?.status, 'SHIPPED');
    } finally {
        await new Promise<void>(resolve => server.close(() => resolve()));
        await prisma.order.deleteMany({ where: { id: order.id } }).catch(() => undefined);
        await prisma.user.deleteMany({ where: { id: buyer.id } }).catch(() => undefined);

        if (prevPaystackSecret === undefined) delete process.env.PAYSTACK_SECRET;
        else process.env.PAYSTACK_SECRET = prevPaystackSecret;

        if (prevJwtSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = prevJwtSecret;

        await prisma.$disconnect();
    }
});
