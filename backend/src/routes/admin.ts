import express from 'express';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middleware/authMiddleware';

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

export default router;
