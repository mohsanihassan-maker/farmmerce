import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    escapeHtml,
    getEmailProvider,
    isEmailConfigured,
    sendOrderConfirmationEmail,
    sendOrderStatusEmail
} from '../src/utils/mailer';

test('getEmailProvider and isEmailConfigured detect Resend, real SMTP, and reject placeholders', () => {
    const keys = ['RESEND_API_KEY', 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'] as const;
    const saved = Object.fromEntries(keys.map(k => [k, process.env[k]]));

    try {
        // 1. Unset -> none
        for (const k of keys) delete process.env[k];
        assert.equal(getEmailProvider(), 'none');
        assert.equal(isEmailConfigured(), false);

        // 2. Mailtrap placeholders -> none
        process.env.SMTP_HOST = 'smtp.mailtrap.io';
        process.env.SMTP_USER = 'your_mailtrap_user';
        process.env.SMTP_PASS = 'your_mailtrap_password';
        assert.equal(getEmailProvider(), 'none');
        assert.equal(isEmailConfigured(), false);

        // 3. Real non-placeholder SMTP without RESEND_API_KEY -> smtp
        process.env.SMTP_HOST = 'smtp.sendgrid.net';
        process.env.SMTP_USER = 'apikey';
        process.env.SMTP_PASS = 'sg_live_real_secret';
        assert.equal(getEmailProvider(), 'smtp');
        assert.equal(isEmailConfigured(), true);

        // 4. Placeholder Resend key falls back to configured SMTP
        process.env.RESEND_API_KEY = 're_placeholder';
        assert.equal(getEmailProvider(), 'smtp');

        // 5. Real Resend key takes priority -> resend
        process.env.RESEND_API_KEY = 're_test_123456';
        assert.equal(getEmailProvider(), 'resend');
        assert.equal(isEmailConfigured(), true);
    } finally {
        for (const k of keys) {
            if (saved[k] === undefined) delete process.env[k];
            else process.env[k] = saved[k];
        }
    }
});

test('escapeHtml escapes HTML meta-characters', () => {
    assert.equal(
        escapeHtml(`<script>alert("x" & 'y')</script>`),
        '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;'
    );
});

test('sendOrderConfirmationEmail and sendOrderStatusEmail call Resend cleanly and fail safely on HTTP errors', async () => {
    const prevKey = process.env.RESEND_API_KEY;
    const prevFrom = process.env.EMAIL_FROM;
    const prevFetch = global.fetch;

    const captured: Array<{ url: string; init: RequestInit | undefined }> = [];

    try {
        process.env.RESEND_API_KEY = 're_test_123456';
        process.env.EMAIL_FROM = 'Farmmerce <orders@farmmerce.com>';

        global.fetch = (async (url: any, init?: RequestInit) => {
            captured.push({ url: String(url), init });
            return new Response(JSON.stringify({ id: 'email_123' }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            });
        }) as typeof fetch;

        const confirmRes = await sendOrderConfirmationEmail({
            orderId: 42,
            buyerName: 'Ada <Buyer>',
            buyerEmail: 'ada@example.com',
            totalAmount: 17500,
            deliveryFee: 2500,
            deliveryZoneName: 'Lagos Mainland',
            deliveryDate: '2026-12-20',
            deliveryPreference: 'SPLIT',
            deliveryTrips: 2,
            shippingAddress: '12 Palm Ave, Ikeja',
            paymentMethod: 'card',
            items: [{ name: 'Ofada Rice "5kg"', quantity: 1, price: 15000 }]
        });

        assert.equal(confirmRes.sent, true);
        assert.equal(confirmRes.provider, 'resend');
        assert.equal(captured.length, 1);
        assert.equal(captured[0].url, 'https://api.resend.com/emails');

        const headers = captured[0].init?.headers as Record<string, string>;
        assert.equal(headers.Authorization, 'Bearer re_test_123456');

        const confirmPayload = JSON.parse(String(captured[0].init?.body));
        assert.equal(confirmPayload.from, 'Farmmerce <orders@farmmerce.com>');
        assert.deepEqual(confirmPayload.to, ['ada@example.com']);
        assert.match(confirmPayload.subject, /#ORDER-0042/);
        assert.match(confirmPayload.html, /#e8edde/);
        assert.match(confirmPayload.html, /#173f32/);
        assert.match(confirmPayload.html, /\/logo\.png/);
        assert.match(confirmPayload.html, /\/farmmerce-23\.png/);
        assert.match(confirmPayload.html, /Fulfilled &amp; quality-checked by Farmmerce/);
        assert.match(confirmPayload.html, /Separate deliveries allowed \(2 trips\)/);
        assert.match(confirmPayload.html, /Ada &lt;Buyer&gt;/);
        assert.match(confirmPayload.html, /Ofada Rice &quot;5kg&quot;/);
        assert.match(confirmPayload.html, /17,500/);

        const statusRes = await sendOrderStatusEmail({
            orderId: 42,
            buyerName: 'Ada',
            buyerEmail: 'ada@example.com',
            status: 'SHIPPED',
            trackingNote: 'Driver <Ali> dispatched'
        });

        assert.equal(statusRes.sent, true);
        assert.equal(captured.length, 2);
        const statusPayload = JSON.parse(String(captured[1].init?.body));
        assert.match(statusPayload.subject, /#ORDER-0042/);
        assert.match(statusPayload.html, /Out for Delivery/);
        assert.match(statusPayload.html, /Confirmed/);
        assert.match(statusPayload.html, /Driver &lt;Ali&gt; dispatched/);

        // HTTP 500 from Resend fails non-fatally (sent: false, never throws)
        global.fetch = (async () => new Response('Internal error', { status: 500 })) as typeof fetch;
        const failedRes = await sendOrderStatusEmail({
            orderId: 42,
            buyerName: 'Ada',
            buyerEmail: 'ada@example.com',
            status: 'DELIVERED'
        });
        assert.equal(failedRes.sent, false);
        assert.equal(failedRes.provider, 'resend');

        // Unconfigured provider also fails gracefully without throwing
        delete process.env.RESEND_API_KEY;
        const unconfiguredRes = await sendOrderStatusEmail({
            orderId: 42,
            buyerName: 'Ada',
            buyerEmail: 'ada@example.com',
            status: 'DELIVERED'
        });
        assert.equal(unconfiguredRes.sent, false);
    } finally {
        global.fetch = prevFetch;
        if (prevKey === undefined) delete process.env.RESEND_API_KEY;
        else process.env.RESEND_API_KEY = prevKey;
        if (prevFrom === undefined) delete process.env.EMAIL_FROM;
        else process.env.EMAIL_FROM = prevFrom;
    }
});
