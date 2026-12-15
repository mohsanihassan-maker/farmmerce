import express from 'express';
import prisma from '../utils/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { supabase } from '../utils/supabase';


const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// Register
router.post('/register', async (req, res) => {
    try {
        const { email, password, name, phone, address } = req.body;
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        let supabaseUser = null;
        if (token) {
            const { data: { user }, error } = await supabase.auth.getUser(token);
            if (user && !error) {
                supabaseUser = user;
            }
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        
        if (existingUser) {
            if (token && supabaseUser) {
                // Update supabaseId if missing
                if (!existingUser.supabaseId) {
                    await prisma.user.update({
                        where: { id: existingUser.id },
                        data: { supabaseId: supabaseUser.id }
                    });
                }
                const { password: _, ...userWithoutPassword } = existingUser;
                return res.status(200).json({
                    message: 'User already exists, linked to registration',
                    user: userWithoutPassword
                });
            }
            return res.status(400).json({ error: 'User already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                name,
                supabaseId: supabaseUser?.id, // Link if available
                role: 'BUYER', // Always default public registration to BUYER to prevent privilege escalation
                phone,
                address
            }
        });

        // Initialize profile
        await prisma.profile.create({
            data: {
                userId: user.id
            }
        });

        const jwtToken = token || jwt.sign(
            { userId: user.id, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        const { password: _, ...userWithoutPassword } = user;

        res.status(201).json({
            message: 'User registered successfully',
            token: jwtToken,
            user: userWithoutPassword
        });

    } catch (error: any) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed', details: error.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === 'string' ? email.trim() : '';
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        // If a token is provided, verify it with Supabase first
        if (token) {
            const { data: { user: sbUser }, error: sbError } = await supabase.auth.getUser(token);
            if (sbUser && !sbError) {
                // Try finding by supabaseId first, then fallback to case-insensitive email
                let user = await prisma.user.findUnique({
                    where: { supabaseId: sbUser.id },
                    include: { profile: true }
                });

                if (!user && sbUser.email) {
                    const cleanSbEmail = sbUser.email.trim();
                    user = await prisma.user.findFirst({
                        where: { email: { equals: cleanSbEmail, mode: 'insensitive' } },
                        include: { profile: true }
                    });

                    // Link supabaseId if found by email but missing Id
                    if (user && !user.supabaseId) {
                        user = await prisma.user.update({
                            where: { id: user.id },
                            data: { supabaseId: sbUser.id },
                            include: { profile: true }
                        });
                    }
                }

                // Auto-provision BUYER account if authenticated via Supabase without a local row
                if (!user && sbUser.email) {
                    const placeholderPassword = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
                    const displayName =
                        (typeof sbUser.user_metadata?.full_name === 'string' && sbUser.user_metadata.full_name.trim()) ||
                        sbUser.email.split('@')[0];
                    user = await prisma.user.create({
                        data: {
                            email: sbUser.email.trim().toLowerCase(),
                            password: placeholderPassword,
                            name: displayName,
                            supabaseId: sbUser.id,
                            role: 'BUYER',
                            profile: { create: {} }
                        },
                        include: { profile: true }
                    });
                }

                if (user) {
                    const { password: _, ...userWithoutPassword } = user;
                    return res.json({ message: 'Login successful via Supabase', token, user: userWithoutPassword });
                }
            }
        }

        // Fallback to traditional login
        if (!normalizedEmail || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }

        const user = await prisma.user.findFirst({
            where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
            include: { profile: true }
        });

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // --- Just-In-Time (JIT) Migration to Supabase ---
        /* 
           If the user logged in successfully but isn't in Supabase, attempt to sign them up.
           Wrap in try/catch so Supabase errors or rate limits never block database-backed login.
        */
        let sbSessionToken: string | undefined;
        try {
            const { data: sbData, error: sbError } = await supabase.auth.signUp({
                email: user.email,
                password,
                options: {
                    data: {
                        full_name: user.name,
                        role: user.role
                    }
                }
            });

            if (sbError) {
                console.warn('JIT Supabase signup skipped:', sbError.message);
            } else {
                const finalSupabaseId = sbData.user?.id;
                if (finalSupabaseId && !user.supabaseId) {
                    await prisma.user.update({
                        where: { id: user.id },
                        data: { supabaseId: finalSupabaseId }
                    });
                }
                sbSessionToken = sbData.session?.access_token;
            }
        } catch (jitErr: any) {
            console.warn('JIT Supabase migration error (falling back to JWT):', jitErr?.message || jitErr);
        }

        const newToken = sbSessionToken || jwt.sign(
            { userId: user.id, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        const { password: _, ...userWithoutPassword } = user;

        res.json({
            message: sbSessionToken ? 'Login successful and migrated' : 'Login successful',
            token: newToken,
            user: userWithoutPassword,
            migrated: !!sbSessionToken
        });
    } catch (error: any) {
        console.error('Login error details:', error);
        res.status(500).json({
            error: 'Login failed',
            details: error.message,
            code: error.code
        });
    }
});

import { isEmailConfigured, sendResetPasswordEmail } from '../utils/mailer';

// Forgot Password
router.post('/forgot-password', async (req, res) => {
    try {
        const normalizedEmail = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
        if (!normalizedEmail) {
            return res.status(400).json({ error: 'Email address is required' });
        }

        if (process.env.NODE_ENV === 'production' && !isEmailConfigured()) {
            return res.status(503).json({ error: 'Transactional email is not configured yet.' });
        }

        const user = await prisma.user.findFirst({
            where: { email: { equals: normalizedEmail, mode: 'insensitive' } }
        });

        if (user) {
            const resetToken = crypto.randomBytes(32).toString('hex');
            const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

            await prisma.user.update({
                where: { id: user.id },
                data: { resetToken, resetTokenExpiry }
            });

            try {
                await sendResetPasswordEmail(user.email, resetToken);
            } catch (emailError) {
                console.error('Email sending failed:', emailError);
                return res.status(500).json({ error: 'Failed to send reset email. Please try again later.' });
            }
        }

        res.json({
            message: 'If an account matches that email, a password reset link has been sent.'
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to process forgot-password' });
    }
});

// Reset Password
router.post('/reset-password/:token', async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        const user = await prisma.user.findFirst({
            where: {
                resetToken: token,
                resetTokenExpiry: { gt: new Date() }
            }
        });

        if (!user) {
            return res.status(400).json({ error: 'Invalid or expired reset token' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await prisma.user.update({
            where: { id: user.id },
            data: {
                password: hashedPassword,
                resetToken: null,
                resetTokenExpiry: null
            }
        });

        res.json({ message: 'Password reset successful' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to reset password' });
    }
});

export default router;


