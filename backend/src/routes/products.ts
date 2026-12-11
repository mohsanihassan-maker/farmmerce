import express from 'express';
import prisma from '../utils/prisma';
import { authenticateTraceToken } from '../middleware/traceAuth';
import { deliveryDate } from '../utils/deliveryDates';
import { AuthRequest } from '../middleware/authMiddleware';

const router = express.Router();

// GET /api/products - List products with optional search/filter/sort/limit
router.get('/', async (req, res) => {
    try {
        const { search, category, minPrice, maxPrice, sort, limit } = req.query as Record<string, string>;

        const where: any = {};
        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } }
            ];
        }
        if (category) where.categoryName = category;
        if (minPrice) where.price = { ...where.price, gte: parseFloat(minPrice) };
        if (maxPrice) where.price = { ...where.price, lte: parseFloat(maxPrice) };

        let orderBy: any = { createdAt: 'desc' };
        if (sort === 'price_asc') orderBy = { price: 'asc' };
        else if (sort === 'price_desc') orderBy = { price: 'desc' };

        const parsedLimit = limit ? parseInt(limit, 10) : undefined;
        const take = parsedLimit && parsedLimit > 0 && parsedLimit <= 200 ? parsedLimit : undefined;

        const products = await prisma.product.findMany({
            where,
            orderBy,
            ...(take ? { take } : {}),
            include: {
                reviews: { select: { rating: true } }
            }
        });

        // Attach avgRating to each product without exposing seller identities
        const result = products.map((p: any) => {
            const avg = p.reviews.length > 0
                ? p.reviews.reduce((s: number, r: any) => s + r.rating, 0) / p.reviews.length
                : 0;
            return {
                ...p,
                farmer: { name: 'Farmmerce Direct' },
                avgRating: parseFloat(avg.toFixed(1)),
                reviewCount: p.reviews.length
            };
        });

        res.json(result);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch products' });
    }
});

// POST /api/products - Create a new product (Authenticated FARMER or ADMIN)
router.post('/', authenticateTraceToken, async (req: AuthRequest, res) => {
    try {
        if (!req.user || !['FARMER', 'ADMIN'].includes(req.user.role)) {
            return res.status(403).json({ error: 'Only verified farmers or administrators can create product listings.' });
        }

        const { name, description, price, unit, stock, category, imageUrl, farmerId, harvestDate, availableFrom } = req.body;
        const ownerId = req.user.role === 'ADMIN' && farmerId ? parseInt(farmerId, 10) : req.user.userId;

        if (!name || price === undefined || price === null || !ownerId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const product = await prisma.product.create({
            data: {
                name: String(name).trim(),
                description: description ? String(description).trim() : null,
                price: parseFloat(price),
                unit: unit || 'kg',
                stock: parseInt(stock, 10) || 0,
                categoryName: category,
                imageUrl,
                farmerId: ownerId,
                availableFrom: availableFrom ? deliveryDate(availableFrom, true) : null,
                harvestDate: harvestDate ? new Date(harvestDate) : undefined,
                journey: {
                    create: [
                        {
                            stage: 'Product Listed',
                            location: 'Farmmerce marketplace',
                            date: new Date(),
                            description: 'Product listing created on Farmmerce; source not independently verified'
                        }
                    ]
                }
            }
        });

        res.json(product);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to create product' });
    }
});

// PATCH /api/products/:id - Edit a product listing (Owning FARMER or ADMIN)
router.patch('/:id', authenticateTraceToken, async (req: AuthRequest, res) => {
    try {
        const productId = Number(req.params.id);
        if (!Number.isSafeInteger(productId) || productId <= 0) {
            return res.status(400).json({ error: 'Invalid product ID.' });
        }

        const existing = await prisma.product.findUnique({ where: { id: productId } });
        if (!existing || !req.user || (!['ADMIN', 'FARMER'].includes(req.user.role)) || (req.user.role !== 'ADMIN' && existing.farmerId !== req.user.userId)) {
            return res.status(404).json({ error: 'Product not found or unauthorized.' });
        }

        const { name, description, price, unit, stock, category, imageUrl, availableFrom } = req.body;
        const updated = await prisma.product.update({
            where: { id: productId },
            data: {
                ...(name !== undefined && { name: String(name).trim() }),
                ...(description !== undefined && { description: description ? String(description).trim() : null }),
                ...(price !== undefined && { price: parseFloat(price) }),
                ...(unit !== undefined && { unit: String(unit).trim() }),
                ...(stock !== undefined && { stock: Math.max(0, parseInt(stock, 10) || 0) }),
                ...(category !== undefined && { categoryName: category }),
                ...(imageUrl !== undefined && { imageUrl }),
                ...(availableFrom !== undefined && { availableFrom: availableFrom ? deliveryDate(availableFrom, true) : null })
            }
        });

        res.json(updated);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to update product' });
    }
});

// DELETE /api/products/:id - Delete or archive a product listing (Owning FARMER or ADMIN)
router.delete('/:id', authenticateTraceToken, async (req: AuthRequest, res) => {
    try {
        const productId = Number(req.params.id);
        if (!Number.isSafeInteger(productId) || productId <= 0) {
            return res.status(400).json({ error: 'Invalid product ID.' });
        }

        const existing = await prisma.product.findUnique({
            where: { id: productId },
            include: { _count: { select: { orderItems: true } } }
        });

        if (!existing || !req.user || (!['ADMIN', 'FARMER'].includes(req.user.role)) || (req.user.role !== 'ADMIN' && existing.farmerId !== req.user.userId)) {
            return res.status(404).json({ error: 'Product not found or unauthorized.' });
        }

        if (existing._count.orderItems > 0) {
            // Preserve order history integrity by zeroing stock instead of hard-deleting referenced product
            const archived = await prisma.product.update({
                where: { id: productId },
                data: { stock: 0 }
            });
            return res.json({ message: 'Product has past orders; stock set to 0 (archived).', archived: true, product: archived });
        }

        await prisma.$transaction([
            prisma.journeyStep.deleteMany({ where: { productId } }),
            prisma.review.deleteMany({ where: { productId } }),
            prisma.product.delete({ where: { id: productId } })
        ]);

        res.json({ message: 'Product deleted', deleted: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to delete product' });
    }
});

// POST /api/products/:id/journey - Add a journey step
router.post('/:id/journey', authenticateTraceToken, async (req: AuthRequest, res) => {
    try {
        const { id } = req.params;
        const { stage, location, description } = req.body;
        const productId = Number(id);
        if (!Number.isSafeInteger(productId) || productId < 1) return res.status(400).json({ error: 'Invalid product.' });
        const product = await prisma.product.findUnique({ where: { id: productId }, select: { farmerId: true } });
        if (!product || !req.user || !['ADMIN','FARMER'].includes(req.user.role) || (req.user.role !== 'ADMIN' && product.farmerId !== req.user.userId)) return res.status(404).json({ error: 'Product not found.' });
        if (typeof stage !== 'string' || !stage.trim() || stage.length > 100 || typeof location !== 'string' || !location.trim() || location.length > 160 || (description && (typeof description !== 'string' || description.length > 1000))) return res.status(400).json({ error: 'Provide a stage and public location, with an optional short note.' });

        const step = await prisma.journeyStep.create({
            data: {
                stage,
                location,
                description,
                productId: parseInt(id)
            }
        });

        res.json(step);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to add journey step' });
    }
});

export default router;
