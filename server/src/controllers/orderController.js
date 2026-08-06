const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const createOrder = async (req, res) => {
    try {
        const { items, total, shippingAddress, phone } = req.body;
        const retailerId = req.user.userId;

        // Create Order and OrderItems transaction
        const order = await prisma.order.create({
            data: {
                retailerId,
                total: parseFloat(total),
                status: 'PENDING',
                shippingAddress,
                phone,
                items: {
                    create: items.map(item => ({
                        productId: item.productId,
                        quantity: item.quantity,
                        price: parseFloat(item.price)
                    }))
                }
            },
            include: {
                items: true
            }
        });

        // Optional: Update stock (simplified)
        for (const item of items) {
            await prisma.product.update({
                where: { id: item.productId },
                data: { stock: { decrement: item.quantity } }
            });
        }

        res.status(201).json(order);
    } catch (error) {
        console.error('Error create order:', error);
        res.status(500).json({ message: 'Failed to place order' });
    }
};

const getOrders = async (req, res) => {
    try {
        const { role, userId } = req.user;

        let whereClause = {};
        if (role === 'RETAILER') {
            whereClause = { retailerId: userId };
        } else if (role === 'FARMER') {
            // Find orders containing products from this farmer
            // This is complex in Prisma without direct relation, simplifying for MVP:
            // Showing all orders for now or need query change.
            // Better: Orders have farmerId if we group them. 
            // Let's assume for now we list all orders where they participated.
            whereClause = {
                items: {
                    some: {
                        product: {
                            farmerId: userId
                        }
                    }
                }
            };
        }

        const orders = await prisma.order.findMany({
            where: whereClause,
            include: {
                retailer: { select: { name: true, businessName: true } },
                items: {
                    include: {
                        product: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching orders' });
    }
};

module.exports = { createOrder, getOrders };
