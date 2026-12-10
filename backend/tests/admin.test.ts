import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import { PrismaClient } from '@prisma/client';
import { createOrderRouter } from '../src/routes/orders';
import { createFulfilmentRouter } from '../src/routes/fulfilment';
import { createAdminRouter } from '../src/routes/admin';
import { AuthRequest, authorizeRoles } from '../src/middleware/authMiddleware';
import { lagosToday } from '../src/utils/deliveryDates';

test('user-to-admin flow enforces roles, manages delivery zones & thresholds, and preserves order records (rolled back)', { timeout: 120000 }, async () => {
    const prisma = new PrismaClient();
    const marker = `admin-test-${Date.now()}`;
    const today = lagosToday();

    try {
        await assert.rejects(
            prisma.$transaction(async tx => {
                const createUser = (name: string, role: string) =>
                    tx.user.create({
                        data: { name, email: `${marker}-${name}@example.invalid`, password: 'not-a-login-credential', role }
                    });

                const buyer = await createUser('buyer', 'BUYER');
                const supplier = await createUser('supplier', 'FARMER');
                const admin = await createUser('admin', 'ADMIN');
                const product = await tx.product.create({
                    data: { name: `${marker} tomatoes`, price: 1000, stock: 50, unit: 'kg', farmerId: supplier.id }
                });

                const identities: Record<string, { id: number; role: string }> = { buyer, supplier, admin };
                const auth: express.RequestHandler = (req: AuthRequest, res, next) => {
                    const account = identities[req.headers.authorization?.replace('Bearer ', '') || ''];
                    if (!account) return void res.status(401).json({ error: 'Sign in required' });
                    req.user = { userId: account.id, role: account.role };
                    next();
                };

                const db = new Proxy(tx, {
                    get(target, key) {
                        if (key === '$transaction') return async (callback: any) => callback(tx);
                        return Reflect.get(target, key);
                    }
                }) as unknown as PrismaClient;

                const app = express();
                app.use(express.json());
                app.use('/orders', auth, createOrderRouter(db));
                app.use('/fulfilment', createFulfilmentRouter(db, auth));
                app.use('/admin', auth, authorizeRoles('ADMIN'), createAdminRouter(db));

                const server = app.listen(0, '127.0.0.1');
                await once(server, 'listening');
                const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
                const call = async (path: string, who?: string, method = 'GET', body?: any) => {
                    const response = await fetch(base + path, {
                        method,
                        headers: {
                            'Content-Type': 'application/json',
                            ...(who ? { Authorization: `Bearer ${who}` } : {})
                        },
                        ...(body !== undefined ? { body: JSON.stringify(body) } : {})
                    });
                    return { status: response.status, body: await response.json() };
                };

                try {
                    // 1. Role & auth checks
                    assert.equal((await call('/admin/delivery-zones')).status, 401);
                    for (const role of ['buyer', 'supplier']) {
                        assert.equal((await call('/admin/delivery-zones', role)).status, 403);
                        assert.equal((await call('/admin/delivery-zones', role, 'POST', { name: `${marker}-nope`, state: 'Lagos', fee: 1000 })).status, 403);
                        assert.equal((await call('/admin/delivery-threshold', role, 'PUT', { threshold: 10000 })).status, 403);
                        assert.equal((await call('/admin/users', role)).status, 403);
                        assert.equal((await call('/admin/stats', role)).status, 403);
                    }

                    // 2. Admin delivery zone CRUD & free-delivery threshold
                    assert.equal((await call('/admin/delivery-zones', 'admin', 'POST', { name: 'x', state: 'Lagos', fee: 1000 })).status, 400);
                    assert.equal((await call('/admin/delivery-zones', 'admin', 'POST', { name: `${marker}-bad`, state: 'Lagos', fee: -10 })).status, 400);

                    const zoneName = `${marker}-lekki`;
                    const createdZone = await call('/admin/delivery-zones', 'admin', 'POST', { name: zoneName, state: 'Lagos', fee: 2500 });
                    assert.equal(createdZone.status, 201);
                    assert.equal(createdZone.body.name, zoneName);
                    assert.equal(createdZone.body.fee, 2500);
                    assert.equal(createdZone.body.active, true);
                    const zoneId = createdZone.body.id;

                    // Public endpoint sees the newly added active zone
                    const publicZones1 = await call('/fulfilment/delivery-zones');
                    assert.equal(publicZones1.status, 200);
                    assert.equal(publicZones1.body.zones.find((z: any) => z.id === zoneId)?.fee, 2500);

                    // Admin updates zone fee to 3200
                    const patchedZone = await call(`/admin/delivery-zones/${zoneId}`, 'admin', 'PATCH', { fee: 3200 });
                    assert.equal(patchedZone.status, 200);
                    assert.equal(patchedZone.body.fee, 3200);

                    const publicZones2 = await call('/fulfilment/delivery-zones');
                    assert.equal(publicZones2.body.zones.find((z: any) => z.id === zoneId)?.fee, 3200);

                    // Admin sets free delivery threshold to 10,000
                    const thresholdRes = await call('/admin/delivery-threshold', 'admin', 'PUT', { threshold: 10000 });
                    assert.equal(thresholdRes.status, 200);
                    assert.equal(thresholdRes.body.freeDeliveryThreshold, 10000);

                    // 3. User -> Admin order & user management flow
                    const smallOrder = await call('/orders', 'buyer', 'POST', {
                        items: [{ productId: product.id, quantity: 5 }],
                        shippingAddress: '14 Admiralty Way, Lekki',
                        paymentMethod: 'cod',
                        deliveryDate: today,
                        deliveryPreference: 'TOGETHER',
                        deliveryZoneId: zoneId
                    });
                    assert.equal(smallOrder.status, 201);
                    assert.equal(Number(smallOrder.body.deliveryFee), 3200);
                    assert.equal(Number(smallOrder.body.totalAmount), 8200);
                    assert.equal(smallOrder.body.deliveryZoneName, zoneName);

                    const freeOrder = await call('/orders', 'buyer', 'POST', {
                        items: [{ productId: product.id, quantity: 12 }],
                        shippingAddress: '14 Admiralty Way, Lekki',
                        paymentMethod: 'card',
                        deliveryDate: today,
                        deliveryPreference: 'TOGETHER',
                        deliveryZoneId: zoneId
                    });
                    assert.equal(freeOrder.status, 201);
                    assert.equal(Number(freeOrder.body.deliveryFee), 0);
                    assert.equal(Number(freeOrder.body.totalAmount), 12000);

                    // Admin reads orders and stats
                    const adminOrders = await call('/admin/orders', 'admin');
                    assert.equal(adminOrders.status, 200);
                    assert.ok(adminOrders.body.some((o: any) => o.id === smallOrder.body.id));
                    assert.ok(adminOrders.body.some((o: any) => o.id === freeOrder.body.id));

                    const stats = await call('/admin/stats', 'admin');
                    assert.equal(stats.status, 200);
                    assert.ok(stats.body.orderCount >= 2);
                    assert.ok(stats.body.userCount >= 3);

                    // Admin confirms the first order
                    const confirmed = await call(`/orders/${smallOrder.body.id}/status`, 'admin', 'PUT', { status: 'CONFIRMED' });
                    assert.equal(confirmed.status, 200);
                    assert.equal(confirmed.body.status, 'CONFIRMED');

                    // Admin reads users, updates buyer role, and cannot change own role
                    const usersRes = await call('/admin/users', 'admin');
                    assert.equal(usersRes.status, 200);
                    assert.ok(usersRes.body.some((u: any) => u.id === buyer.id));

                    const roleUpdate = await call(`/admin/users/${buyer.id}/role`, 'admin', 'PUT', { role: 'DELIVERY' });
                    assert.equal(roleUpdate.status, 200);
                    assert.equal(roleUpdate.body.role, 'DELIVERY');

                    const selfRoleUpdate = await call(`/admin/users/${admin.id}/role`, 'admin', 'PUT', { role: 'BUYER' });
                    assert.equal(selfRoleUpdate.status, 409);

                    // Admin pauses zone -> excluded from public zones and blocked at checkout
                    const paused = await call(`/admin/delivery-zones/${zoneId}`, 'admin', 'PATCH', { active: false });
                    assert.equal(paused.status, 200);
                    assert.equal(paused.body.active, false);

                    const publicAfterPause = await call('/fulfilment/delivery-zones');
                    assert.equal(publicAfterPause.body.zones.some((z: any) => z.id === zoneId), false);

                    const blockedOrder = await call('/orders', 'buyer', 'POST', {
                        items: [{ productId: product.id, quantity: 1 }],
                        shippingAddress: '14 Admiralty Way, Lekki',
                        paymentMethod: 'cod',
                        deliveryDate: today,
                        deliveryPreference: 'TOGETHER',
                        deliveryZoneId: zoneId
                    });
                    assert.equal(blockedOrder.status, 400);

                    // Admin deletes zone -> historical order preserves zone name and deliveryFee
                    const deleted = await call(`/admin/delivery-zones/${zoneId}`, 'admin', 'DELETE');
                    assert.equal(deleted.status, 200);
                    assert.equal(deleted.body.deleted, true);

                    const preservedOrder = await tx.order.findUniqueOrThrow({ where: { id: smallOrder.body.id } });
                    assert.equal(preservedOrder.deliveryZoneId, null);
                    assert.equal(preservedOrder.deliveryZoneName, zoneName);
                    assert.equal(Number(preservedOrder.deliveryFee), 3200);

                    // Admin disables free delivery threshold
                    const disabledThreshold = await call('/admin/delivery-threshold', 'admin', 'PUT', { threshold: 0 });
                    assert.equal(disabledThreshold.status, 200);
                    assert.equal(disabledThreshold.body.freeDeliveryThreshold, null);

                    // Duplicate zone name returns 409 (checked last because a SQL unique-constraint error aborts the test transaction)
                    const dupBase = await call('/admin/delivery-zones', 'admin', 'POST', { name: `${marker}-dup`, state: 'Lagos', fee: 2000 });
                    assert.equal(dupBase.status, 201);
                    assert.equal((await call('/admin/delivery-zones', 'admin', 'POST', { name: `${marker}-dup`, state: 'Lagos', fee: 2000 })).status, 409);
                } finally {
                    await new Promise<void>((resolve, reject) => server.close(error => (error ? reject(error) : resolve())));
                }

                throw new Error('ADMIN_TEST_ROLLBACK');
            }, { timeout: 90000, maxWait: 10000 }),
            /ADMIN_TEST_ROLLBACK/
        );

        assert.equal(await prisma.user.count({ where: { email: { startsWith: marker } } }), 0);
        assert.equal(await prisma.product.count({ where: { name: { startsWith: marker } } }), 0);
        assert.equal(await prisma.deliveryZone.count({ where: { name: { startsWith: marker } } }), 0);
    } finally {
        await prisma.$disconnect();
    }
});
