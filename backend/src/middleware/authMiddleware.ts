import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { supabase } from '../utils/supabase';
import prisma from '../utils/prisma';

export interface AuthRequest extends Request {
    user?: {
        userId: number;
        role: string;
        supabaseId?: string;
    };
}

export const authenticateToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }

    try {
        // 1. First try to verify with Supabase
        const { data: { user }, error } = await supabase.auth.getUser(token);

        if (user && !error) {
            let localUser = await prisma.user.findUnique({
                where: { supabaseId: user.id }
            });

            if (!localUser && user.email) {
                localUser = await prisma.user.findUnique({
                    where: { email: user.email }
                });
                
                if (localUser && !localUser.supabaseId) {
                    await prisma.user.update({
                        where: { id: localUser.id },
                        data: { supabaseId: user.id }
                    });
                }
            }

            if (localUser) {
                req.user = {
                    userId: localUser.id,
                    role: localUser.role,
                    supabaseId: user.id
                };
                return next();
            }
        }

        // 2. Fallback to custom JWT only if JWT_SECRET is explicitly configured
        if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'fallback_secret') {
            return res.status(401).json({ error: 'Invalid or expired token.' });
        }
        const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }) as { userId: number; role: string };
        const account = Number.isSafeInteger(decoded.userId)
            ? await prisma.user.findUnique({ where: { id: decoded.userId }, select: { id: true, role: true } })
            : null;
        if (!account) {
            return res.status(401).json({ error: 'Invalid or expired token.' });
        }
        req.user = { userId: account.id, role: account.role };
        next();
    } catch (error) {
        res.status(403).json({ error: 'Invalid or expired token.' });
    }
};

export const authorizeRoles = (...roles: string[]) => {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Unauthorized access.' });
        }
        next();
    };
};
