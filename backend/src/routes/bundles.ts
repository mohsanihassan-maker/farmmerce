import express from 'express';
import prisma from '../utils/prisma';

const router = express.Router();

const FALLBACK_BUNDLES = [
    {
        id: 1,
        productId: 201,
        name: 'Harvest Lite',
        familySize: '2–3 Persons',
        price: 25000,
        savings: 'Save 15%',
        color: '#2A7A4C',
        badge: 'Essentials',
        imageUrl: '/harvest_lite_bundle_1775397493609.png',
        accentColor: '#EAF0E0',
        featured: false,
        items: [
            '5kg Local Ofada Rice',
            '2kg Sweet Honey Beans',
            '3 Tubers White Yam',
            '2L Red Palm Oil',
            '1 Crate Fresh Farm Eggs',
            '2kg Fresh Tomatoes & Pepper Mix'
        ]
    },
    {
        id: 2,
        productId: 202,
        name: 'Harvest Standard',
        familySize: '4–5 Persons',
        price: 45000,
        savings: 'Save 20%',
        color: '#173F32',
        badge: 'Household Favourite',
        imageUrl: '/harvest_standard_bundle_1775397565651.png',
        accentColor: '#CEEE73',
        featured: true,
        items: [
            '10kg Local Ofada Rice',
            '5kg Sweet Honey Beans',
            '5 Tubers White Yam',
            '3L Red Palm Oil',
            '1 Crate Fresh Farm Eggs',
            '1 Whole Dressed Chicken',
            '3kg Fresh Tomatoes & Pepper Mix',
            '2kg Dry Red Onions'
        ]
    },
    {
        id: 3,
        productId: 203,
        name: 'Harvest Pro',
        familySize: '6–8 Persons',
        price: 75000,
        savings: 'Save 25%',
        color: '#2A7A4C',
        badge: 'Full Pantry',
        imageUrl: '/harvest_pro_bundle_1775397604426.png',
        accentColor: '#EAF0E0',
        featured: false,
        items: [
            '25kg Local Ofada Rice',
            '10kg Sweet Honey Beans',
            '8 Tubers White Yam',
            '5L Red Palm Oil',
            '2 Crates Fresh Farm Eggs',
            '2 Whole Dressed Chickens',
            '5kg Fresh Tomatoes & Pepper Mix',
            '4kg Dry Red Onions',
            '1 Paint Bucket Ijebu Garri'
        ]
    },
    {
        id: 4,
        productId: 204,
        name: 'Harvest Feast',
        familySize: '9+ Persons',
        price: 120000,
        savings: 'Save 30%',
        color: '#173F32',
        badge: 'Extended Household',
        imageUrl: '/harvest_feast_bundle_1775397672304.png',
        accentColor: '#EAF0E0',
        featured: false,
        items: [
            '50kg Local Ofada Rice',
            '20kg Sweet Honey Beans',
            '15 Tubers White Yam',
            '10L Red Palm Oil',
            '3 Crates Fresh Farm Eggs',
            '4 Whole Dressed Chickens',
            '10kg Fresh Tomatoes & Pepper Mix',
            '8kg Dry Red Onions',
            '2 Paint Buckets Ijebu Garri',
            '4 Cups Ground Crayfish & Egusi'
        ]
    }
];

// GET /api/bundles - List all bundles and ensure each bundle has a matching marketplace Product ID for checkout
router.get('/', async (req, res) => {
    try {
        const bundles = await prisma.bundle.findMany({
            orderBy: { price: 'asc' }
        });

        if (!bundles.length) {
            return res.json(FALLBACK_BUNDLES);
        }

        // Resolve or auto-provision a backing Product row for each bundle so bundles can be checked out seamlessly
        const bundleNames = bundles.map(b => `${b.name} Bundle`);
        const existingProducts = bundleNames.length
            ? await prisma.product.findMany({
                where: { name: { in: bundleNames } },
                select: { id: true, name: true, stock: true }
            })
            : [];
        const productByName = new Map(existingProducts.map(p => [p.name, p]));

        const enriched = await Promise.all(bundles.map(async (b) => {
            const pName = `${b.name} Bundle`;
            let prod = productByName.get(pName);
            if (!prod) {
                const defaultSeller = await prisma.user.findFirst({
                    where: { role: { in: ['FARMER', 'ADMIN'] } },
                    select: { id: true }
                });
                if (defaultSeller) {
                    const cat = await prisma.category.upsert({
                        where: { name: 'Bundles' },
                        update: {},
                        create: { name: 'Bundles' }
                    });
                    prod = await prisma.product.create({
                        data: {
                            name: pName,
                            description: `${b.familySize} household bundle: ${(b.items || []).join(', ')}`,
                            price: b.price,
                            unit: 'bundle',
                            stock: 50,
                            imageUrl: b.imageUrl,
                            categoryName: cat.name,
                            farmerId: defaultSeller.id
                        },
                        select: { id: true, name: true, stock: true }
                    });
                }
            }
            return {
                ...b,
                productId: prod?.id ?? null
            };
        }));

        res.json(enriched);
    } catch (error) {
        console.warn('Database unreachable for GET /api/bundles; serving seeded harvest bundles.');
        res.json(FALLBACK_BUNDLES);
    }
});

// POST /api/bundles - Create a new bundle
router.post('/', async (req, res) => {
    try {
        const { name, familySize, price, savings, color, badge, imageUrl, accentColor, featured, items } = req.body;

        if (!name || !familySize || !price || !items || !Array.isArray(items)) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const bundle = await prisma.bundle.create({
            data: {
                name,
                familySize,
                price: parseFloat(price),
                savings,
                color,
                badge,
                imageUrl,
                accentColor,
                featured: Boolean(featured),
                items
            }
        });

        res.json(bundle);
    } catch (error) {
        console.error('Error creating bundle:', error);
        res.status(500).json({ error: 'Failed to create bundle' });
    }
});

// PUT /api/bundles/:id - Update an existing bundle
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, familySize, price, savings, color, badge, imageUrl, accentColor, featured, items } = req.body;

        const bundle = await prisma.bundle.update({
            where: { id: parseInt(id) },
            data: {
                name,
                familySize,
                price: price ? parseFloat(price) : undefined,
                savings,
                color,
                badge,
                imageUrl,
                accentColor,
                featured: featured !== undefined ? Boolean(featured) : undefined,
                items
            }
        });

        res.json(bundle);
    } catch (error) {
        console.error('Error updating bundle:', error);
        res.status(500).json({ error: 'Failed to update bundle' });
    }
});

// DELETE /api/bundles/:id - Delete a bundle
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await prisma.bundle.delete({
            where: { id: parseInt(id) }
        });
        res.json({ message: 'Bundle deleted successfully' });
    } catch (error) {
        console.error('Error deleting bundle:', error);
        res.status(500).json({ error: 'Failed to delete bundle' });
    }
});

export default router;
