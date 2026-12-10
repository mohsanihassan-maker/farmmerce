import express from 'express';
import { PrismaClient } from '@prisma/client';
import defaultPrisma from '../utils/prisma';
import { AuthRequest } from '../middleware/authMiddleware';
import { parseFreeDeliveryThreshold } from '../utils/deliveryFees';

export function createAdminRouter(prisma: PrismaClient) {
const router = express.Router();

// GET /api/admin/stats - Platform-wide statistics
router.get('/stats', async (req, res) => {
    try {
        const userCount = await prisma.user.count();
        const farmerCount = await prisma.user.count({ where: { role: 'FARMER' } });
        const productCount = await prisma.product.count();
        const orderCount = await prisma.order.count();

        const orders = await prisma.order.findMany({
            select: { totalAmount: true }
        });
        const totalRevenue = orders.reduce((acc, order) => acc + Number(order.totalAmount), 0);

        const activeDeals = await prisma.groupDeal.count({ where: { active: true } });

        res.json({
            userCount,
            farmerCount,
            productCount,
            orderCount,
            totalRevenue,
            activeDeals,
            totalCo2Saved: orderCount * 0.75 // Aggregated mock
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch admin stats' });
    }
});

// GET /api/admin/users - List all users
router.get('/users', async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                phone: true,
                address: true,
                createdAt: true,
                profile: true
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// PUT /api/admin/users/:id/role - Update user role
router.put('/users/:id/role', async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;
        if (!['BUYER', 'FARMER', 'ADMIN', 'DELIVERY'].includes(role) || !/^\d+$/.test(id)) return void res.status(400).json({ error: 'Choose a valid account role.' });
        if (Number(id) === req.user?.userId) return void res.status(409).json({ error: 'You cannot change your own administrator role here.' });

        const updatedUser = await prisma.user.update({
            where: { id: parseInt(id) },
            data: { role },
            select: { id: true, email: true, role: true }
        });

        res.json(updatedUser);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update user role' });
    }
});

// GET /api/admin/orders - Get all orders across the platform
router.get('/orders', async (req, res) => {
    try {
        const orders = await prisma.order.findMany({
            include: {
                buyer: { select: { name: true, email: true } },
                items: {
                    include: { product: { select: { name: true } } }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(orders);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch platform orders' });
    }
});

// GET /api/admin/settings - Fetch global configurations
router.get('/settings', async (req, res) => {
    try {
        const settings = await prisma.globalSetting.findMany();
        // Convert to a more usable object format
        const settingsMap = settings.reduce((acc, s) => {
            acc[s.key] = s.value;
            return acc;
        }, {} as Record<string, string>);
        res.json(settingsMap);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch settings' });
    }
});

// POST /api/admin/settings - Update or create global configuration
router.post('/settings', async (req, res) => {
    try {
        const { key, value } = req.body;

        const setting = await prisma.globalSetting.upsert({
            where: { key },
            update: { value: String(value) },
            create: { key, value: String(value) }
        });

        res.json(setting);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update setting' });
    }
});

// GET /api/admin/applications - List all pending farmer applications
router.get('/applications', async (req, res) => {
    try {
        const applications = await prisma.user.findMany({
            where: {
                profile: {
                    applicationStatus: 'PENDING_FARMER'
                }
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                profile: true,
                createdAt: true
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(applications);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch applications' });
    }
});

// POST /api/admin/applications/:id/approve - Approve a farmer application
router.post('/applications/:id/approve', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = parseInt(id);

        await prisma.$transaction([
            prisma.user.update({
                where: { id: userId },
                data: { role: 'FARMER' }
            }),
            prisma.profile.update({
                where: { userId: userId },
                data: { applicationStatus: 'APPROVED' }
            }),
            prisma.notification.create({
                data: {
                    userId: userId,
                    title: 'Application Approved! 🚜',
                    body: 'Congratulations! Your farmer application has been approved. You can now start listing your products.',
                    type: 'SUCCESS'
                }
            })
        ]);

        res.json({ message: 'Application approved successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to approve application' });
    }
});

// POST /api/admin/applications/:id/reject - Reject a farmer application
router.post('/applications/:id/reject', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = parseInt(id);

        await prisma.$transaction([
            prisma.profile.update({
                where: { userId: userId },
                data: { applicationStatus: 'REJECTED' }
            }),
            prisma.notification.create({
                data: {
                    userId: userId,
                    title: 'Application Update',
                    body: 'Your farmer application was not approved at this time. Please contact support for more details.',
                    type: 'WARNING'
                }
            })
        ]);

        res.json({ message: 'Application rejected' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to reject application' });
    }
});

function parseZoneText(value: unknown, label: string, min: number, max: number) {
    if (typeof value !== 'string') return { error: `${label} is required.` };
    const trimmed = value.trim();
    if (trimmed.length < min || trimmed.length > max) {
        return { error: `${label} must be ${min}–${max} characters.` };
    }
    return { value: trimmed };
}

function parseZoneFee(value: unknown) {
    const num = Number(value);
    if (value === '' || value === null || value === undefined || !Number.isFinite(num) || num < 0 || num > 1000000) {
        return { error: 'Delivery fee must be between 0 and 1,000,000.' };
    }
    return { value: Math.round(num) };
}

// GET /api/admin/delivery-zones - List all zones & free delivery threshold
router.get('/delivery-zones', async (req, res) => {
    try {
        const [zones, setting] = await Promise.all([
            prisma.deliveryZone.findMany({
                orderBy: [{ active: 'desc' }, { state: 'asc' }, { name: 'asc' }]
            }),
            prisma.globalSetting.findUnique({ where: { key: 'free_delivery_threshold' } })
        ]);
        res.json({
            zones: zones.map(z => ({ ...z, fee: Number(z.fee) })),
            freeDeliveryThreshold: parseFreeDeliveryThreshold(setting?.value)
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch delivery zones' });
    }
});

// POST /api/admin/delivery-zones - Create a delivery zone
router.post('/delivery-zones', async (req, res) => {
    try {
        const nameRes = parseZoneText(req.body?.name, 'Zone name', 2, 80);
        if ('error' in nameRes) return void res.status(400).json({ error: nameRes.error });
        const stateRes = parseZoneText(req.body?.state, 'State', 2, 60);
        if ('error' in stateRes) return void res.status(400).json({ error: stateRes.error });
        const feeRes = parseZoneFee(req.body?.fee);
        if ('error' in feeRes) return void res.status(400).json({ error: feeRes.error });
        const active = req.body?.active === undefined ? true : Boolean(req.body.active);

        const zone = await prisma.deliveryZone.create({
            data: { name: nameRes.value, state: stateRes.value, fee: feeRes.value, active }
        });
        res.status(201).json({ ...zone, fee: Number(zone.fee) });
    } catch (error: any) {
        if (error?.code === 'P2002') {
            return void res.status(409).json({ error: 'A delivery zone with that name already exists.' });
        }
        console.error(error);
        res.status(500).json({ error: 'Failed to create delivery zone' });
    }
});

// PATCH /api/admin/delivery-zones/:id - Update a delivery zone
router.patch('/delivery-zones/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
        return void res.status(400).json({ error: 'Invalid delivery zone ID.' });
    }
    try {
        const data: { name?: string; state?: string; fee?: number; active?: boolean } = {};
        if (req.body?.name !== undefined) {
            const nameRes = parseZoneText(req.body.name, 'Zone name', 2, 80);
            if ('error' in nameRes) return void res.status(400).json({ error: nameRes.error });
            data.name = nameRes.value;
        }
        if (req.body?.state !== undefined) {
            const stateRes = parseZoneText(req.body.state, 'State', 2, 60);
            if ('error' in stateRes) return void res.status(400).json({ error: stateRes.error });
            data.state = stateRes.value;
        }
        if (req.body?.fee !== undefined) {
            const feeRes = parseZoneFee(req.body.fee);
            if ('error' in feeRes) return void res.status(400).json({ error: feeRes.error });
            data.fee = feeRes.value;
        }
        if (req.body?.active !== undefined) {
            if (typeof req.body.active !== 'boolean') {
                return void res.status(400).json({ error: 'Active flag must be a boolean.' });
            }
            data.active = req.body.active;
        }
        const updated = await prisma.deliveryZone.update({ where: { id }, data });
        res.json({ ...updated, fee: Number(updated.fee) });
    } catch (error: any) {
        if (error?.code === 'P2025') return void res.status(404).json({ error: 'Delivery zone not found.' });
        if (error?.code === 'P2002') return void res.status(409).json({ error: 'A delivery zone with that name already exists.' });
        console.error(error);
        res.status(500).json({ error: 'Failed to update delivery zone' });
    }
});

// DELETE /api/admin/delivery-zones/:id - Delete a delivery zone
router.delete('/delivery-zones/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
        return void res.status(400).json({ error: 'Invalid delivery zone ID.' });
    }
    try {
        await prisma.deliveryZone.delete({ where: { id } });
        res.json({ deleted: true });
    } catch (error: any) {
        if (error?.code === 'P2025') return void res.status(404).json({ error: 'Delivery zone not found.' });
        console.error(error);
        res.status(500).json({ error: 'Failed to delete delivery zone' });
    }
});

// PUT /api/admin/delivery-threshold - Update free delivery threshold
router.put('/delivery-threshold', async (req, res) => {
    try {
        const raw = req.body?.threshold;
        let stored = '0';
        if (raw !== null && raw !== undefined && raw !== '' && Number(raw) !== 0) {
            const num = Number(raw);
            if (!Number.isFinite(num) || num < 0 || num > 10000000) {
                return void res.status(400).json({ error: 'Free delivery threshold must be between 0 and 10,000,000.' });
            }
            stored = String(Math.round(num));
        }
        const saved = await prisma.globalSetting.upsert({
            where: { key: 'free_delivery_threshold' },
            update: { value: stored },
            create: { key: 'free_delivery_threshold', value: stored }
        });
        res.json({ freeDeliveryThreshold: parseFreeDeliveryThreshold(saved.value) });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update free delivery threshold' });
    }
});

return router;
}
export default createAdminRouter(defaultPrisma);
