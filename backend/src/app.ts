import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import prisma from './utils/prisma';
import authRoutes from './routes/auth';
import productRoutes from './routes/products';
import orderRoutes from './routes/orders';
import traceRoutes from './routes/trace';
import recipeRoutes from './routes/recipes';
import userRoutes from './routes/users';
import logisticsRoutes from './routes/logistics';
import groupDealsRoutes from './routes/groupDeals';
import adminRoutes from './routes/admin';
import categoryRoutes from './routes/categories';
import settlementRoutes from './routes/settlements';
import notificationRoutes from './routes/notifications';
import reviewRoutes from './routes/reviews';
import paymentsRoutes from './routes/payments';
import bundlesRoutes from './routes/bundles';
import workspaceRoutes from './routes/workspace';
import fulfilmentRoutes from './routes/fulfilment';
import { authorizeRoles } from './middleware/authMiddleware';
import { authenticateTraceToken } from './middleware/traceAuth';

dotenv.config();

export const app = express();

const allowedOrigins = new Set(
    [
        ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
        ...(process.env.CORS_ORIGINS ? process.env.CORS_ORIGINS.split(',') : []),
        ...(process.env.NODE_ENV !== 'production' ? ['http://localhost:5173', 'http://localhost:5174'] : [])
    ]
        .map(origin => origin.trim().replace(/\/+$/, ''))
        .filter(Boolean)
);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.size === 0 || allowedOrigins.has(origin.replace(/\/+$/, ''))) {
                return callback(null, true);
            }
            return callback(new Error('Origin not allowed by CORS'));
        }
    })
);
app.use(
    express.json({
        verify: (req: any, _res, buf) => {
            req.rawBody = buf;
        }
    })
);

const catalogueAccess: express.RequestHandler = (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD') return next();
    // This POST only reads public recipes/products and returns a calculation.
    // Creating recipes, seeding, editing and deleting remain admin-only.
    if (req.baseUrl === '/api/recipes' && req.path === '/generate-plan' && req.method === 'POST') return next();
    authenticateTraceToken(req, res, () => authorizeRoles('ADMIN')(req, res, next));
};

app.get('/', (_req, res) => {
    res.json({ message: 'Welcome to Farmmerce API', status: 'Running' });
});

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'farmmerce-api' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', authenticateTraceToken, orderRoutes);
app.use('/api/trace', traceRoutes);
app.use('/api/workspace', workspaceRoutes);
app.use('/api/fulfilment', fulfilmentRoutes);
app.use('/api/recipes', catalogueAccess, recipeRoutes);
app.use('/api/users', userRoutes);
app.use('/api/logistics', authenticateTraceToken, authorizeRoles('DELIVERY', 'ADMIN'), logisticsRoutes);
app.use('/api/group-deals', groupDealsRoutes);
app.use('/api/admin', authenticateTraceToken, authorizeRoles('ADMIN'), adminRoutes);
app.use('/api/categories', catalogueAccess, categoryRoutes);
app.use('/api/settlements', authenticateTraceToken, settlementRoutes);
app.use('/api/notifications', authenticateTraceToken, notificationRoutes);
app.use('/api/products', reviewRoutes); // nested: /api/products/:id/reviews
app.use('/api/payments', paymentsRoutes);
app.use('/api/bundles', catalogueAccess, bundlesRoutes);

let initPromise: Promise<void> | null = null;

export function ensureDefaultsInitialized(): Promise<void> {
    if (!initPromise) {
        initPromise = (async () => {
            await prisma.globalSetting.upsert({
                where: { key: 'group_buy_panel_enabled' },
                update: {},
                create: { key: 'group_buy_panel_enabled', value: 'true' }
            });
            await prisma.globalSetting.upsert({
                where: { key: 'free_delivery_threshold' },
                update: {},
                create: { key: 'free_delivery_threshold', value: '50000' }
            });
            if ((await prisma.deliveryZone.count()) === 0) {
                await prisma.deliveryZone.createMany({
                    data: [
                        { name: 'Lagos Mainland', state: 'Lagos', fee: 2000 },
                        { name: 'Lagos Island', state: 'Lagos', fee: 3000 },
                        { name: 'Ogun (Mowe / Ibafo / Abeokuta)', state: 'Ogun', fee: 3500 },
                        { name: 'Ibadan', state: 'Oyo', fee: 4000 },
                        { name: 'Abuja (FCT)', state: 'FCT', fee: 4500 }
                    ]
                });
            }
            console.log('Global settings initialized');
        })().catch(error => {
            initPromise = null;
            console.error('Failed to init settings:', error);
        });
    }
    return initPromise;
}

export default app;
