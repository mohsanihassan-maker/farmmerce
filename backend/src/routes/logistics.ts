import express from 'express';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middleware/authMiddleware';

const router = express.Router();

// GET /api/logistics/available - Get orders ready for pickup (confirmed but unassigned)
router.get('/available', async (req: AuthRequest, res) => {
    try {
        const availableOrders = await prisma.order.findMany({
            where: {
                status: 'READY_FOR_PICKUP',
                deliveryAgentId: null
            },
            include: {
                items: { include: { product: true } },
                buyer: { select: { name: true, address: true } }
            }
        });
        res.json(availableOrders);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch available tasks' });
    }
});

// POST /api/logistics/assign/:id - Assign order to current delivery agent
router.post('/assign/:id', async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const agentId = req.user?.role === 'ADMIN' && req.body.agentId ? Number(req.body.agentId) : req.user!.userId;

        const updatedOrder = await prisma.order.update({
            where: { id: Number(id) },
            data: {
                deliveryAgentId: agentId,
                status: 'SHIPPED'
            }
        });

        res.json(updatedOrder);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to assign order' });
    }
});

// GET /api/logistics/tasks/:agentId - Get tasks for a specific agent
router.get('/tasks/:agentId', async (req: AuthRequest, res) => {
    try {
        const requestedAgentId = Number(req.params.agentId);
        if (req.user?.role !== 'ADMIN' && requestedAgentId !== req.user?.userId) {
            return res.status(403).json({ error: 'You can only view your own assigned delivery tasks.' });
        }
        const tasks = await prisma.order.findMany({
            where: { deliveryAgentId: requestedAgentId },
            include: {
                items: { include: { product: true } },
                buyer: { select: { name: true, address: true } }
            },
            orderBy: { updatedAt: 'desc' }
        });
        res.json(tasks);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch agent tasks' });
    }
});

// PUT /api/logistics/tasks/:id/status - Update delivery status
router.put('/tasks/:id/status', async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const { status, trackingNote } = req.body;
        const orderId = Number(id);

        const existing = await prisma.order.findUnique({ where: { id: orderId } });
        if (!existing) return res.status(404).json({ error: 'Task not found' });
        if (req.user?.role !== 'ADMIN' && existing.deliveryAgentId !== req.user?.userId) {
            return res.status(403).json({ error: 'You can only update tasks assigned to you.' });
        }
        if (status && !['SHIPPED', 'DELIVERED'].includes(status)) {
            return res.status(400).json({ error: 'Invalid logistics status transition.' });
        }

        const updatedTask = await prisma.order.update({
            where: { id: orderId },
            data: {
                ...(status && { status }),
                ...(trackingNote !== undefined && { trackingNote })
            }
        });

        res.json(updatedTask);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update task status' });
    }
});

export default router;
