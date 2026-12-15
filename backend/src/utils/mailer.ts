import nodemailer from 'nodemailer';

export type EmailProvider = 'resend' | 'smtp' | 'none';

export interface OrderEmailItem {
    name: string;
    quantity: number;
    price: number;
}

export interface OrderConfirmationEmailData {
    orderId: number;
    buyerName?: string | null;
    buyerEmail: string;
    totalAmount: number;
    deliveryFee?: number | null;
    deliveryZoneName?: string | null;
    deliveryDate?: Date | string | null;
    deliveryPreference?: string | null;
    deliveryTrips?: number | null;
    shippingAddress: string;
    paymentMethod: string;
    items: OrderEmailItem[];
}

export interface OrderStatusEmailData {
    orderId: number;
    buyerName?: string | null;
    buyerEmail: string;
    status: string;
    trackingNote?: string | null;
}

const getFrontendUrl = () => (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');

const getEmailFrom = () =>
    (process.env.EMAIL_FROM || process.env.SMTP_FROM || 'Farmmerce <onboarding@resend.dev>').trim();

export function getEmailProvider(): EmailProvider {
    const resendKey = (process.env.RESEND_API_KEY || '').trim();
    if (
        resendKey &&
        !resendKey.includes('your_api_key') &&
        !resendKey.includes('placeholder') &&
        /^re_/.test(resendKey)
    ) {
        return 'resend';
    }

    const smtpHost = (process.env.SMTP_HOST || '').trim();
    const smtpUser = (process.env.SMTP_USER || '').trim();
    const smtpPass = (process.env.SMTP_PASS || '').trim();
    const isPlaceholder = (val: string) => val.includes('your_mailtrap') || val.includes('placeholder');

    if (smtpHost && smtpUser && smtpPass && !isPlaceholder(smtpHost) && !isPlaceholder(smtpUser) && !isPlaceholder(smtpPass)) {
        return 'smtp';
    }

    return 'none';
}

export function isEmailConfigured(): boolean {
    return getEmailProvider() !== 'none';
}

export function escapeHtml(value: unknown): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function renderEmailShell(badge: string, heading: string, bodyHtml: string): string {
    const frontendUrl = getFrontendUrl();
    const year = new Date().getFullYear();
    return `
        <div style="background-color:#FAF8F5;padding:32px 16px;font-family:'Plus Jakarta Sans',Outfit,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#013f31;">
            <div style="max-width:600px;margin:0 auto;background-color:#ffffff;border:1px solid rgba(1,63,49,0.12);border-radius:20px;overflow:hidden;">
                <div style="background-color:#013f31;padding:28px;color:#ffffff;">
                    <img src="${escapeHtml(frontendUrl)}/farmmerce-20.png" alt="Farmmerce" height="28" style="display:block;height:28px;width:auto;margin-bottom:16px;color:#d4ffa6;font-weight:800;font-size:18px;" />
                    <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:rgba(255,255,255,0.1);border:1px solid rgba(212,255,166,0.28);color:#d4ffa6;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:10px;">
                        ${escapeHtml(badge)}
                    </div>
                    <h1 style="margin:0;font-family:Outfit,'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:24px;line-height:1.25;font-weight:800;color:#ffffff;">
                        ${escapeHtml(heading)}
                    </h1>
                </div>
                <div style="padding:28px;font-size:14px;line-height:1.65;color:#013f31;">
                    ${bodyHtml}
                </div>
                <div style="padding:18px 28px;background-color:#FAF8F5;border-top:1px solid rgba(1,63,49,0.08);font-size:12px;line-height:1.5;color:rgba(1,63,49,0.68);">
                    Fulfilled &amp; quality-checked by Farmmerce · Hub-verified &amp; QR traceable · &copy; ${year} Farmmerce
                </div>
            </div>
        </div>
    `;
}

export async function sendEmail(options: {
    to: string;
    subject: string;
    html: string;
    text?: string;
    strict?: boolean;
}): Promise<{ sent: boolean; provider: string }> {
    const provider = getEmailProvider();
    const from = getEmailFrom();

    if (provider === 'none') {
        if (options.strict) {
            if (process.env.NODE_ENV === 'production') {
                throw new Error('Transactional email provider is not configured');
            }
            console.log('\n--- DEVELOPMENT EMAIL FALLBACK ---');
            console.log(`To: ${options.to}`);
            console.log(`Subject: ${options.subject}`);
            if (options.text) console.log(options.text);
            console.log('----------------------------------\n');
            return { sent: false, provider: 'console' };
        }
        console.warn(`[EMAIL] Skipped sending "${options.subject}" to ${options.to}: no email provider configured.`);
        return { sent: false, provider: 'none' };
    }

    try {
        if (provider === 'resend') {
            const apiKey = (process.env.RESEND_API_KEY || '').trim();
            const response = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    from,
                    to: [options.to],
                    subject: options.subject,
                    html: options.html,
                    ...(options.text ? { text: options.text } : {})
                }),
                signal: AbortSignal.timeout(4000)
            });

            if (!response.ok) {
                const detail = await response.text().catch(() => '');
                throw new Error(`Resend HTTP ${response.status}: ${detail}`);
            }

            return { sent: true, provider: 'resend' };
        }

        const port = parseInt(process.env.SMTP_PORT || '587', 10);
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port,
            secure: port === 465,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            },
            connectionTimeout: 4000,
            greetingTimeout: 4000,
            socketTimeout: 5000
        });

        await transporter.sendMail({
            from,
            to: options.to,
            subject: options.subject,
            html: options.html,
            ...(options.text ? { text: options.text } : {})
        });

        return { sent: true, provider: 'smtp' };
    } catch (error: any) {
        if (options.strict) {
            throw error instanceof Error ? error : new Error(String(error));
        }
        console.warn(`[EMAIL] Failed sending "${options.subject}" via ${provider}:`, error?.message || error);
        return { sent: false, provider };
    }
}

export const sendResetPasswordEmail = async (email: string, token: string) => {
    const frontendUrl = getFrontendUrl();
    const resetUrl = `${frontendUrl}/reset-password/${encodeURIComponent(token)}`;

    const html = renderEmailShell(
        'Account Recovery',
        'Reset your Farmmerce password',
        `
            <p style="margin:0 0 14px;">Hello,</p>
            <p style="margin:0 0 22px;color:rgba(1,63,49,0.85);">We received a request to reset the password for your Farmmerce account. Use the button below to choose a new password:</p>
            <div style="margin:0 0 24px;">
                <a href="${escapeHtml(resetUrl)}" style="display:inline-block;background-color:#013f31;color:#d4ffa6;padding:14px 24px;text-decoration:none;border-radius:12px;font-weight:800;font-size:13px;letter-spacing:0.04em;text-transform:uppercase;">
                    Reset Password
                </a>
            </div>
            <div style="background-color:#FAF8F5;border:1px solid rgba(1,63,49,0.1);border-radius:14px;padding:14px 16px;margin-bottom:18px;font-size:13px;color:rgba(1,63,49,0.85);">
                <strong>Valid for 1 hour:</strong> If you didn&apos;t request this password reset, you can safely ignore this message — your password stays unchanged.
            </div>
            <p style="margin:0;font-size:12px;color:rgba(1,63,49,0.65);word-break:break-all;">
                Trouble clicking the button? Copy and paste this link into your browser:<br />
                <a href="${escapeHtml(resetUrl)}" style="color:#0f8b4f;text-decoration:underline;">${escapeHtml(resetUrl)}</a>
            </p>
        `
    );

    return sendEmail({
        to: email,
        subject: 'Reset your Farmmerce password',
        html,
        text: `Reset your Farmmerce password using this link (expires in 1 hour): ${resetUrl}`,
        strict: true
    });
};

export const sendOrderConfirmationEmail = async (order: OrderConfirmationEmailData) => {
    const frontendUrl = getFrontendUrl();
    const orderCode = `#ORDER-${String(order.orderId).padStart(4, '0')}`;
    const ordersUrl = `${frontendUrl}/orders`;
    const formatNaira = (amount: number) => `₦${Math.round(Number(amount || 0)).toLocaleString('en-NG')}`;
    const fee = Number(order.deliveryFee || 0);
    const deliveryLabel = fee <= 0 ? 'Free delivery unlocked' : formatNaira(fee);
    const trips = Math.max(1, Number(order.deliveryTrips || 1));
    const deliveryPlanLabel =
        order.deliveryPreference === 'SPLIT'
            ? `Separate deliveries allowed (${trips} ${trips === 1 ? 'trip' : 'trips'})`
            : 'Everything together';
    const paymentLabel = order.paymentMethod === 'cod' ? 'Pay on Delivery' : 'Paid via Card / Transfer';
    const formattedDate = order.deliveryDate
        ? new Date(order.deliveryDate).toLocaleDateString('en-NG', {
              weekday: 'short',
              month: 'short',
              day: 'numeric',
              year: 'numeric'
          })
        : 'Scheduled delivery';

    const itemsRows = order.items
        .map(
            item => `
                <tr>
                    <td style="padding:11px 0;border-bottom:1px solid rgba(1,63,49,0.08);font-weight:700;color:#013f31;">
                        ${escapeHtml(item.name)} <span style="color:rgba(1,63,49,0.58);font-weight:500;">× ${item.quantity}</span>
                    </td>
                    <td style="padding:11px 0;border-bottom:1px solid rgba(1,63,49,0.08);text-align:right;font-weight:800;color:#013f31;">
                        ${escapeHtml(formatNaira(item.price * item.quantity))}
                    </td>
                </tr>
            `
        )
        .join('');

    const html = renderEmailShell(
        'Order Confirmation',
        `Thanks for your order, ${order.buyerName || 'Customer'}!`,
        `
            <p style="margin:0 0 18px;color:rgba(1,63,49,0.85);">We&apos;ve received <strong>${escapeHtml(orderCode)}</strong> and our hub team is preparing your order for dispatch.</p>
            <div style="background-color:#FAF8F5;border:1px solid rgba(1,63,49,0.1);border-radius:16px;padding:18px 20px;margin-bottom:20px;">
                <table style="width:100%;border-collapse:collapse;font-size:13px;">
                    ${itemsRows}
                    <tr>
                        <td style="padding:11px 0 4px;color:rgba(1,63,49,0.72);font-weight:600;">Delivery (${escapeHtml(order.deliveryZoneName || 'Standard zone')})</td>
                        <td style="padding:11px 0 4px;text-align:right;font-weight:700;color:${fee <= 0 ? '#0f8b4f' : '#013f31'};">${escapeHtml(deliveryLabel)}</td>
                    </tr>
                    <tr>
                        <td style="padding:10px 0 0;border-top:1px solid rgba(1,63,49,0.12);font-size:15px;font-weight:800;color:#013f31;">Grand Total</td>
                        <td style="padding:10px 0 0;border-top:1px solid rgba(1,63,49,0.12);text-align:right;font-size:16px;font-weight:800;color:#013f31;">${escapeHtml(formatNaira(order.totalAmount))}</td>
                    </tr>
                </table>
            </div>
            <div style="background-color:#ffffff;border:1px solid rgba(1,63,49,0.1);border-radius:14px;padding:16px 18px;margin-bottom:18px;font-size:13px;line-height:1.65;">
                <p style="margin:0 0 6px;"><strong>Payment:</strong> ${escapeHtml(paymentLabel)}</p>
                <p style="margin:0 0 6px;"><strong>Delivery Plan:</strong> ${escapeHtml(deliveryPlanLabel)}</p>
                <p style="margin:0 0 6px;"><strong>Preferred Delivery Day:</strong> ${escapeHtml(formattedDate)} <span style="color:rgba(1,63,49,0.65);">(Your preferred day is a request — Farmmerce will confirm your delivery window before dispatch.)</span></p>
                <p style="margin:0;"><strong>Delivery Address:</strong> ${escapeHtml(order.shippingAddress)}</p>
            </div>
            <div style="margin:0 0 20px;">
                <a href="${escapeHtml(ordersUrl)}" style="display:inline-block;background-color:#013f31;color:#d4ffa6;padding:13px 24px;text-decoration:none;border-radius:12px;font-weight:800;font-size:13px;letter-spacing:0.04em;text-transform:uppercase;">
                    View Your Order
                </a>
            </div>
            <div style="background-color:#FAF8F5;border-left:4px solid #0f8b4f;border-radius:10px;padding:12px 14px;font-size:12px;color:rgba(1,63,49,0.82);">
                <strong>QR Traceability:</strong> Scan the QR label on your pack upon arrival to view harvest batch traceability.
            </div>
        `
    );

    return sendEmail({
        to: order.buyerEmail,
        subject: `Farmmerce Order Confirmed (${orderCode})`,
        html,
        text: `Your Farmmerce order ${orderCode} (${formatNaira(order.totalAmount)}) is confirmed. View it at ${ordersUrl}`,
        strict: false
    });
};

export const sendOrderStatusEmail = async (order: OrderStatusEmailData) => {
    const frontendUrl = getFrontendUrl();
    const orderCode = `#ORDER-${String(order.orderId).padStart(4, '0')}`;
    const ordersUrl = `${frontendUrl}/orders`;
    const statusLabels: Record<string, string> = {
        CONFIRMED: 'Confirmed',
        READY_FOR_PICKUP: 'Ready',
        SHIPPED: 'Out for Delivery',
        DELIVERED: 'Delivered',
        CANCELLED: 'Cancelled'
    };
    const readableStatus = statusLabels[order.status] || order.status.replace(/_/g, ' ');
    const steps = [
        { key: 'CONFIRMED', label: 'Confirmed' },
        { key: 'READY_FOR_PICKUP', label: 'Ready' },
        { key: 'SHIPPED', label: 'Out for Delivery' },
        { key: 'DELIVERED', label: 'Delivered' }
    ];
    const activeIndex = steps.findIndex(step => step.key === order.status);

    const statusBlock =
        order.status === 'CANCELLED'
            ? `
                <div style="background-color:#fff5f5;border:1px solid #fecaca;border-radius:14px;padding:14px 16px;margin-bottom:20px;font-size:13px;color:#b51b0b;font-weight:700;">
                    Order Cancelled — Please check My Orders or contact support if you need help re-ordering.
                </div>
            `
            : `
                <table style="width:100%;border-collapse:separate;border-spacing:6px 0;margin:0 0 20px;">
                    <tr>
                        ${steps
                            .map((step, idx) => {
                                const isCurrent = idx === activeIndex;
                                const isDone = activeIndex >= 0 && idx < activeIndex;
                                const bg = isCurrent ? '#013f31' : isDone ? '#d4ffa6' : '#FAF8F5';
                                const text = isCurrent ? '#d4ffa6' : isDone ? '#013f31' : 'rgba(1,63,49,0.5)';
                                const border = isCurrent ? '#013f31' : isDone ? '#0f8b4f' : 'rgba(1,63,49,0.12)';
                                return `
                                    <td style="width:25%;background-color:${bg};border:1px solid ${border};border-radius:10px;padding:10px 6px;text-align:center;font-size:11px;font-weight:800;color:${text};">
                                        ${escapeHtml(step.label)}
                                    </td>
                                `;
                            })
                            .join('')}
                    </tr>
                </table>
            `;

    const html = renderEmailShell(
        'Order Status Update',
        `${orderCode} is now ${readableStatus}`,
        `
            <p style="margin:0 0 14px;">Hi ${escapeHtml(order.buyerName || 'Customer')},</p>
            <p style="margin:0 0 18px;color:rgba(1,63,49,0.85);">Here is the latest progress on your Farmmerce order <strong>${escapeHtml(orderCode)}</strong>:</p>
            ${statusBlock}
            ${
                order.trackingNote
                    ? `<div style="background-color:#FAF8F5;border:1px solid rgba(1,63,49,0.12);border-radius:14px;padding:14px 16px;margin-bottom:20px;font-size:13px;color:#013f31;"><strong>Latest note:</strong> ${escapeHtml(order.trackingNote)}</div>`
                    : ''
            }
            <div>
                <a href="${escapeHtml(ordersUrl)}" style="display:inline-block;background-color:#013f31;color:#d4ffa6;padding:13px 24px;text-decoration:none;border-radius:12px;font-weight:800;font-size:13px;letter-spacing:0.04em;text-transform:uppercase;">
                    Track Order
                </a>
            </div>
        `
    );

    return sendEmail({
        to: order.buyerEmail,
        subject: `Farmmerce Update: ${orderCode} — ${readableStatus}`,
        html,
        text: `Your Farmmerce order ${orderCode} status changed to ${readableStatus}. Track your order at ${ordersUrl}`,
        strict: false
    });
};
