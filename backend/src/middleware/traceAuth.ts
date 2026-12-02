import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthRequest } from './authMiddleware';
import { supabase } from '../utils/supabase';
import prisma from '../utils/prisma';

// Trace records must never accept the legacy fallback_secret authentication path.
export async function authenticateTraceToken(req: AuthRequest, res: Response, next: NextFunction) {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return res.status(401).json({ error: 'Sign in to continue.' });
    let account: { id: number; role: string } | null = null;
    try {
        const { data, error } = await supabase.auth.getUser(token);
        if (!error && data.user) {
            account = await prisma.user.findFirst({ where: { OR: [{ supabaseId: data.user.id }, ...(data.user.email ? [{ email: data.user.email }] : [])] }, select: { id: true, role: true } });
        }
    } catch { /* A configured legacy token may still be valid. */ }
    if (!account && process.env.JWT_SECRET && process.env.JWT_SECRET !== 'fallback_secret') {
        try {
            const claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }) as { userId?: number };
            if (Number.isSafeInteger(claims.userId)) account = await prisma.user.findUnique({ where: { id: claims.userId }, select: { id: true, role: true } });
        } catch { /* Invalid credentials fail closed. */ }
    }
    if (!account) return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
    req.user = { userId: account.id, role: account.role };
    next();
}
