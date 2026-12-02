import express from 'express';
import prisma from '../utils/prisma';
import { createNotification } from './notifications';
import { AuthRequest } from '../middleware/authMiddleware';

const router = express.Router();

const COMMISSION_RATE = 0.10; // 10% commission
router.use((req: AuthRequest, res, next) => {
    if (req.user?.role !== 'ADMIN' && (req.user?.role !== 'FARMER' || req.method !== 'GET')) return void res.status(403).json({ error: 'You cannot access this settlement operation.' });
    next();
});

// GET /api/settlements - List all settlements
router.get('/', async (req: AuthRequest, res) => {
    try {
        const settlements = await prisma.settlement.findMany({
            where: req.user?.role === 'ADMIN' ? {} : { farmerId: req.user!.userId },
            include: {
                farmer: {
                    select: {
                        name: true,
                        email: true,
                        profile: true
                    }
                },
                items: {
                    include: {
                        product: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(settlements);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch settlements' });
    }
});

// GET /api/settlements/pending - Get pending quantities for all farmers
router.get('/pending', async (req: AuthRequest, res) => {
    try {
        // Find OrderItems that have:
        // 1. Order status is DELIVERED
        // 2. settlementId is NULL (not yet settled)
        const pendingItems = await prisma.orderItem.findMany({
            where: {
                order: {
                    status: 'DELIVERED'
                },
                settlementId: null
                , ...(req.user?.role === 'ADMIN' ? {} : { product: { farmerId: req.user!.userId } })
            },
            include: {
                product: {
                    include: {
                        farmer: { select: { id: true, name: true, profile: true } }
                    }
                }
            }
        });

        // Group by Farmer
        const groupedByFarmer: any = {};

        pendingItems.forEach(item => {
            const farmer = item.product.farmer;
            if (!groupedByFarmer[farmer.id]) {
                groupedByFarmer[farmer.id] = {
                    farmerId: farmer.id,
                    farmerName: farmer.name,
                    bankDetails: farmer.profile ? {
                        bankName: farmer.profile.bankName,
                        accountNumber: farmer.profile.accountNumber,
                        accountName: farmer.profile.accountName
                    } : null,
                    items: [],
                    totalAmount: 0
                };
            }
            groupedByFarmer[farmer.id].items.push(item);
            groupedByFarmer[farmer.id].totalAmount += Number(item.price) * item.quantity;
        });

        const result = Object.values(groupedByFarmer).map((f: any) => ({
            ...f,
            commission: f.totalAmount * COMMISSION_RATE,
            netAmount: f.totalAmount * (1 - COMMISSION_RATE)
        }));

        res.json(result);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch pending earnings' });
    }
});

// POST /api/settlements - Create a settlement for a farmer (computed & verified server-side)
router.post('/', async (req, res) => {
    const { farmerId, itemIds, reference } = req.body;
    const fId = Number(farmerId);
    if (!Number.isSafeInteger(fId) || fId <= 0 || !Array.isArray(itemIds) || !itemIds.length || !reference) {
        return res.status(400).json({ error: 'Valid farmerId, itemIds, and payout reference are required' });
    }

    try {
        const result = await prisma.$transaction(async (tx) => {
            const items = await tx.orderItem.findMany({
                where: {
                    id: { in: itemIds.map(Number) },
                    settlementId: null,
                    order: { status: 'DELIVERED' },
                    product: { farmerId: fId }
                }
            });

            if (items.length !== itemIds.length) {
                throw new Error('INVALID_SETTLEMENT_ITEMS');
            }

            const computedAmount = items.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0);
            const computedCommission = computedAmount * COMMISSION_RATE;
            const computedNet = computedAmount - computedCommission;

            // 1. Create the Settlement record
            const settlement = await tx.settlement.create({
                data: {
                    farmerId: fId,
                    amount: computedAmount,
                    commission: computedCommission,
                    netAmount: computedNet,
                    reference: String(reference).trim(),
                    status: 'PROCESSING'
                }
            });

            // 2. Update OrderItems to link to this settlement
            await tx.orderItem.updateMany({
                where: {
                    id: { in: items.map(i => i.id) }
                },
                data: {
                    settlementId: settlement.id
                }
            });

            return settlement;
        });

        // Notify farmer about the new settlement
        await createNotification(
            fId,
            '💸 Settlement Initiated',
            `A payout of ₦${Number(result.netAmount).toLocaleString()} is being processed for your recent sales. Ref: ${result.reference}`,
            'SUCCESS'
        );

        res.json(result);
    } catch (error: any) {
        console.error(error);
        if (error?.message === 'INVALID_SETTLEMENT_ITEMS') {
            return res.status(400).json({ error: 'One or more order items are not eligible for settlement.' });
        }
        res.status(500).json({ error: 'Failed to create settlement' });
    }
});

// PATCH /api/settlements/:id/status - Update settlement status
router.patch('/:id/status', async (req, res) => {
    const { id } = req.params;
    const { status, reference, settlementDate } = req.body;

    try {
        const updated = await prisma.settlement.update({
            where: { id: parseInt(id) },
            data: {
                status,
                reference: reference || undefined,
                settlementDate: settlementDate ? new Date(settlementDate) : undefined
            }
        });

        if (status === 'COMPLETED') {
            await createNotification(
                updated.farmerId,
                '✅ Payout Successful',
                `Your settlement of ₦${Number(updated.netAmount).toLocaleString()} has been marked as completed. Ref: ${updated.reference}`,
                'SUCCESS'
            );
        }

        res.json(updated);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update settlement status' });
    }
});

export default router;
