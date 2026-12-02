import express from 'express';
import prisma from '../utils/prisma';
import { authenticateTraceToken } from '../middleware/traceAuth';
import { authorizeRoles, AuthRequest } from '../middleware/authMiddleware';

const router = express.Router();

const getFallbackGroupDeals = () => {
    const now = Date.now();
    return [
        {
            id: 301,
            title: '50kg Kebbi Stone-Free Lake Rice (10kg Neighbour Share)',
            description: 'Split a wholesale 50kg sack of parboiled stone-free Argungu rice among 5 households — 10kg bagged share per participant.',
            discountPrice: 14500,
            originalPrice: 18500,
            minParticipants: 5,
            durationHours: 24,
            productId: 202,
            imageUrl: '/harvest_standard_bundle_1775397565651.png',
            active: true,
            product: {
                name: '50kg Kebbi Stone-Free Lake Rice',
                unit: '10kg share',
                farmer: { name: 'Argungu Rice Millers Co-op' }
            },
            groups: [
                {
                    id: 501,
                    dealId: 301,
                    status: 'ACTIVE',
                    expiresAt: new Date(now + 18 * 3600 * 1000).toISOString(),
                    members: [{ id: 1, userId: 101 }, { id: 2, userId: 102 }, { id: 3, userId: 103 }]
                }
            ]
        },
        {
            id: 302,
            title: 'Full Crate Jos Plateau Roma Tomatoes (4-Household Split)',
            description: 'Direct cold-chain crate of firm Jos Roma tomatoes divided evenly into 4 heavy-duty 7kg kitchen baskets.',
            discountPrice: 9200,
            originalPrice: 12500,
            minParticipants: 4,
            durationHours: 36,
            productId: 201,
            imageUrl: '/harvest_lite_bundle_1775397493609.png',
            active: true,
            product: {
                name: 'Jos Plateau Roma Tomatoes Crate',
                unit: '7kg basket',
                farmer: { name: 'Plateau Highland Growers' }
            },
            groups: [
                {
                    id: 502,
                    dealId: 302,
                    status: 'ACTIVE',
                    expiresAt: new Date(now + 29 * 3600 * 1000).toISOString(),
                    members: [{ id: 4, userId: 101 }, { id: 5, userId: 104 }, { id: 6, userId: 105 }]
                }
            ]
        },
        {
            id: 303,
            title: '25L Ondo Red Palm Oil Jerrycan (5-Litre Household Share)',
            description: 'First-press unadulterated Ondo red palm oil decanted into sealed 5-litre food-grade kegs for 5 neighbours.',
            discountPrice: 8500,
            originalPrice: 11000,
            minParticipants: 5,
            durationHours: 48,
            productId: 203,
            imageUrl: '/harvest_pro_bundle_1775397604426.png',
            active: true,
            product: {
                name: 'Ondo Special Grade Palm Oil',
                unit: '5L keg',
                farmer: { name: 'Ondo Oil Palm Estates' }
            },
            groups: [
                {
                    id: 503,
                    dealId: 303,
                    status: 'SUCCESS',
                    expiresAt: new Date(now + 12 * 3600 * 1000).toISOString(),
                    members: [
                        { id: 7, userId: 101 },
                        { id: 8, userId: 102 },
                        { id: 9, userId: 103 },
                        { id: 10, userId: 104 },
                        { id: 11, userId: 105 }
                    ]
                }
            ]
        }
    ];
};

// Get floating panel enabled state
router.get('/panel-enabled', async (req, res) => {
    try {
        const setting = await prisma.globalSetting.findUnique({
            where: { key: 'group_buy_panel_enabled' }
        });
        res.json({ enabled: setting ? setting.value === 'true' : true });
    } catch (error) {
        res.json({ enabled: true });
    }
});

// Toggle floating panel (admin only)
router.patch('/panel-enabled', authenticateTraceToken, authorizeRoles('ADMIN'), async (req, res) => {
    const { enabled } = req.body;
    try {
        const setting = await prisma.globalSetting.upsert({
            where: { key: 'group_buy_panel_enabled' },
            update: { value: String(enabled) },
            create: { key: 'group_buy_panel_enabled', value: String(enabled) }
        });
        res.json({ enabled: setting.value === 'true' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update panel state' });
    }
});

// Get all active group deals
router.get('/', async (req, res) => {
    try {
        const deals = await prisma.groupDeal.findMany({
            where: { active: true },
            include: {
                product: {
                    include: {
                        farmer: {
                            select: { name: true }
                        }
                    }
                },
                groups: {
                    where: { status: 'ACTIVE' },
                    include: {
                        members: true
                    }
                }
            }
        });
        if (!deals.length) {
            return res.json(getFallbackGroupDeals());
        }
        res.json(deals);
    } catch (error) {
        console.warn('Database unreachable for GET /api/group-deals; serving seeded group deals.');
        res.json(getFallbackGroupDeals());
    }
});

// Create a new group deal
router.post('/', authenticateTraceToken, authorizeRoles('ADMIN'), async (req, res) => {
    const { title, description, discountPrice, originalPrice, minParticipants, durationHours, productId, imageUrl } = req.body;

    try {
        const deal = await prisma.groupDeal.create({
            data: {
                title,
                description,
                discountPrice: parseFloat(discountPrice),
                originalPrice: parseFloat(originalPrice),
                minParticipants: parseInt(minParticipants),
                durationHours: parseInt(durationHours),
                productId: parseInt(productId),
                imageUrl,
                active: true
            }
        });
        res.status(201).json(deal);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to create deal' });
    }
});

// Start a new group for a deal
router.post('/:dealId/start', authenticateTraceToken, async (req: AuthRequest, res) => {
    const { dealId } = req.params;
    const userId = req.user!.userId;

    try {
        const deal = await prisma.groupDeal.findUnique({
            where: { id: parseInt(dealId) }
        });

        if (!deal || !deal.active) return res.status(404).json({ error: 'Deal not found or inactive' });

        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + deal.durationHours);

        const group = await prisma.dealGroup.create({
            data: {
                dealId: parseInt(dealId),
                creatorId: userId,
                expiresAt,
                members: {
                    create: { userId }
                }
            },
            include: {
                members: true,
                deal: true
            }
        });

        res.json(group);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to start group' });
    }
});

// Join an existing group
router.post('/groups/:groupId/join', authenticateTraceToken, async (req: AuthRequest, res) => {
    const { groupId } = req.params;
    const userId = req.user!.userId;

    try {
        const group = await prisma.dealGroup.findUnique({
            where: { id: parseInt(groupId) },
            include: {
                members: true,
                deal: true
            }
        });

        if (!group) return res.status(404).json({ error: 'Group not found' });
        if (group.status !== 'ACTIVE' || new Date(group.expiresAt) < new Date()) {
            return res.status(400).json({ error: 'Group is no longer active' });
        }

        // Check if user is already a member
        const isMember = group.members.some(m => m.userId === userId);
        if (isMember) return res.status(400).json({ error: 'You are already in this group' });

        const member = await prisma.groupMember.create({
            data: {
                groupId: parseInt(groupId),
                userId
            }
        });

        // Check if group is now full
        const updatedGroup = await prisma.dealGroup.findUnique({
            where: { id: parseInt(groupId) },
            include: { members: { include: { user: { select: { address: true } } } } }
        });

        if (updatedGroup && updatedGroup.members.length >= group.deal.minParticipants) {
            await prisma.$transaction(async (tx) => {
                await tx.dealGroup.update({
                    where: { id: parseInt(groupId) },
                    data: { status: 'SUCCESS' }
                });

                // Decrement stock if available
                await tx.product.updateMany({
                    where: { id: group.deal.productId, stock: { gte: updatedGroup.members.length } },
                    data: { stock: { decrement: updatedGroup.members.length } }
                });

                // Create PENDING orders for all members so delivery address & payment can be confirmed
                for (const m of updatedGroup.members) {
                    await tx.order.create({
                        data: {
                            buyerId: m.userId,
                            totalAmount: group.deal.discountPrice,
                            shippingAddress: m.user?.address || 'Group deal order — confirm delivery address',
                            paymentMethod: 'cod',
                            status: 'PENDING',
                            items: {
                                create: {
                                    productId: group.deal.productId,
                                    quantity: 1,
                                    price: group.deal.discountPrice
                                }
                            }
                        }
                    });
                }
            });
        }

        res.json(member);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to join group' });
    }
});

// Get group stats
router.get('/groups/:groupId', async (req, res) => {
    try {
        const group = await prisma.dealGroup.findUnique({
            where: { id: parseInt(req.params.groupId) },
            include: {
                members: {
                    include: {
                        user: {
                            select: { name: true }
                        }
                    }
                },
                deal: {
                    include: { product: true }
                }
            }
        });
        res.json(group);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch group' });
    }
});

// Deactivate an active group deal
router.patch('/:dealId/deactivate', authenticateTraceToken, authorizeRoles('ADMIN'), async (req, res) => {
    try {
        const deal = await prisma.groupDeal.update({
            where: { id: parseInt(req.params.dealId) },
            data: { active: false }
        });
        res.json(deal);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to deactivate deal' });
    }
});

export default router;
