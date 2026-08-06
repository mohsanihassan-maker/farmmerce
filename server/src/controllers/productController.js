const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const createProduct = async (req, res) => {
    try {
        const { name, description, category, price, unit, stock, isOrganic, images } = req.body;
        const farmerId = req.user.userId; // From JWT

        const product = await prisma.product.create({
            data: {
                farmerId,
                name,
                description,
                category,
                price: parseFloat(price),
                unit,
                stock: parseInt(stock),
                isOrganic: isOrganic || false,
                images: images ? JSON.stringify(images) : "[]", // Store as JSON string
            },
        });

        res.status(201).json(product);
    } catch (error) {
        console.error('Error creating product:', error);
        res.status(500).json({ message: 'Failed to create product' });
    }
};

const getProducts = async (req, res) => {
    try {
        const products = await prisma.product.findMany({
            include: {
                farmer: {
                    select: { name: true, businessName: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(products);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching products' });
    }
};

const getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        const product = await prisma.product.findUnique({
            where: { id: parseInt(id) },
            include: {
                farmer: { select: { name: true, businessName: true } }
            }
        });

        if (!product) return res.status(404).json({ message: 'Product not found' });
        res.json(product);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching product' });
    }
};

const updateProductStock = async (req, res) => {
    try {
        const { id } = req.params;
        const { stock } = req.body;
        // In real app, verify ownership or admin
        const product = await prisma.product.update({
            where: { id: parseInt(id) },
            data: { stock: parseInt(stock) }
        });
        res.json(product);
    } catch (error) {
        res.status(500).json({ message: 'Error updating stock' });
    }
}

module.exports = { createProduct, getProducts, getProductById, updateProductStock };
