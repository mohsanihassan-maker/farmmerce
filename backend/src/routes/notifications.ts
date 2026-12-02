import express from 'express';
import prisma from '../utils/prisma';
import { AuthRequest } from '../middleware/authMiddleware';

const router = express.Router();

// Helper to create a notification (exported for use in other routes)
export async function createNotification(
    userId: number,
    title: string,
    body: string,
    type: string = 'INFO'
) {
    try {
        return await prisma.notification.create({
            data: { userId, title, body, type }
        });
    } catch (err) {
        console.error('Failed to create notification:', err);
    }
}

// GET /api/notifications/:userId - Get all notifications for a user
router.get('/:userId', async (req: AuthRequest, res) => {
    try {
        const { userId } = req.params;
        if (Number(userId) !== req.user?.userId) return void res.status(403).json({ error: 'You can only view your own notifications.' });
        const notifications = await prisma.notification.findMany({
            where: { userId: Number(userId) },
            orderBy: { createdAt: 'desc' },
            take: 50
        });
        res.json(notifications);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch notifications' });
    }
});

// PATCH /api/notifications/:id/read - Mark a notification as read
router.patch('/:id/read', async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const notification = await prisma.notification.updateMany({
            where: { id: Number(id), userId: req.user!.userId },
            data: { read: true }
        });
        res.json(notification);
    } catch (error) {
        res.status(500).json({ error: 'Failed to mark notification as read' });
    }
});

// PATCH /api/notifications/read-all/:userId - Mark all as read
router.patch('/read-all/:userId', async (req: AuthRequest, res) => {
    try {
        const { userId } = req.params;
        if (Number(userId) !== req.user?.userId) return void res.status(403).json({ error: 'You can only update your own notifications.' });
        await prisma.notification.updateMany({
            where: { userId: Number(userId), read: false },
            data: { read: true }
        });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to mark all as read' });
    }
});

export default router;
