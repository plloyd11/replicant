// Snipcart → Telegram order notifications.
//
// Snipcart POSTs every webhook event here; only `order.completed` sends a message.
// Endpoint: https://replicant.band/.netlify/functions/snipcart-telegram
//
// Env vars (Netlify → Site configuration → Environment variables):
//   SNIPCART_SECRET_KEY       Live secret API key (used to verify the request really came from Snipcart)
//   SNIPCART_TEST_SECRET_KEY  Optional: test-mode secret key, so test orders also get through
//   TELEGRAM_BOT_TOKEN        Bot token from @BotFather
//   TELEGRAM_CHAT_ID          Group chat ID (negative number, e.g. -1001234567890)
//   TELEGRAM_THREAD_ID        Optional: forum topic ID (Orders = 20508)

const escapeHtml = (s) =>
    String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

// Total time one webhook may spend on outside calls. It stays under Netlify's function time
// limit, so a failure still comes back to Snipcart as an error you can resend from its dashboard.
const TIME_BUDGET_MS = 9000;
const ATTEMPT_TIMEOUT_MS = 4000;
const RETRY_DELAYS_MS = [300, 1000];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// "fetch failed" hides the real reason (timeout, reset connection, DNS) in err.cause.
const describeError = (err) =>
    [err?.name, err?.message, err?.cause?.code, err?.cause?.message].filter(Boolean).join(' / ');

// Calls from the function to Telegram or Snipcart now and then fail on the network and work
// a moment later, so each call gets a few tries before the webhook is reported as failed.
// Only network errors and 5xx responses are retried; a 4xx is an answer, not a hiccup.
async function fetchWithRetry(label, url, options, deadline) {
    for (let attempt = 0; ; attempt++) {
        const timeout = Math.max(1000, Math.min(ATTEMPT_TIMEOUT_MS, deadline - Date.now()));
        const delay = RETRY_DELAYS_MS[attempt];
        const canRetry = delay !== undefined && deadline - Date.now() > timeout + delay + 1000;
        let problem;
        try {
            const res = await fetch(url, { ...options, signal: AbortSignal.timeout(timeout) });
            if (res.status < 500 || !canRetry) return res;
            problem = `HTTP ${res.status}`;
        } catch (err) {
            if (!canRetry) throw err;
            problem = describeError(err);
        }
        console.warn(`${label} attempt ${attempt + 1} failed (${problem}), retrying in ${delay}ms`);
        await sleep(delay);
    }
}

// Snipcart signs each webhook with a one-time token we confirm against their API.
async function isFromSnipcart(token, deadline) {
    const keys = [process.env.SNIPCART_SECRET_KEY, process.env.SNIPCART_TEST_SECRET_KEY]
        .map((k) => k?.trim())
        .filter(Boolean);
    if (!token || keys.length === 0) {
        console.warn(`Snipcart auth failed: token ${token ? 'present' : 'missing'}, ${keys.length} secret key(s) configured`);
        return false;
    }
    const statuses = [];
    for (const key of keys) {
        const res = await fetchWithRetry('Snipcart token check', `https://app.snipcart.com/api/requestvalidation/${encodeURIComponent(token)}`, {
            headers: {
                Accept: 'application/json',
                Authorization: `Basic ${Buffer.from(`${key}:`).toString('base64')}`,
            },
        }, deadline);
        if (res.ok) return true;
        statuses.push(res.status);
    }
    console.warn(`Snipcart auth failed: Snipcart rejected the token check with ${keys.length} key(s), statuses ${statuses.join(', ')}`);
    return false;
}

function formatOrder(order, mode) {
    const currency = (order.currency || 'usd').toUpperCase();
    const money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(n) || 0);

    const lines = [];
    if (mode && mode.toLowerCase() === 'test') lines.push('🧪 <b>TEST ORDER</b>');
    lines.push(`🤘 <b>New order${order.invoiceNumber ? ` ${escapeHtml(order.invoiceNumber)}` : ''}</b>`, '');

    for (const item of order.items ?? []) {
        const options = (item.customFields ?? [])
            .map((f) => f.value)
            .filter(Boolean)
            .join(', ');
        const total = item.totalPrice ?? item.price * item.quantity;
        lines.push(
            `• ${item.quantity}× ${escapeHtml(item.name)}${options ? ` (${escapeHtml(options)})` : ''} — ${money(total)}`,
        );
    }

    lines.push('');
    const shipping = order.shippingFees ?? order.shippingInformation?.fees;
    if (shipping) lines.push(`Shipping: ${money(shipping)}`);
    if (order.taxesTotal) lines.push(`Tax: ${money(order.taxesTotal)}`);
    lines.push(`<b>Total: ${money(order.finalGrandTotal ?? order.grandTotal)}</b>`);

    const addr = order.shippingAddress ?? {};
    const place = [
        addr.city ?? order.shippingAddressCity,
        addr.province ?? order.shippingAddressProvince,
        addr.country ?? order.shippingAddressCountry,
    ]
        .filter(Boolean)
        .join(', ');
    if (place) lines.push(`📦 Ships to: ${escapeHtml(place)}`);

    if (order.token) {
        lines.push('', `<a href="https://app.snipcart.com/dashboard/orders/${encodeURIComponent(order.token)}">View in Snipcart</a>`);
    }

    return lines.join('\n');
}

async function sendTelegram(text, deadline) {
    return fetchWithRetry('Telegram sendMessage', `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            chat_id: process.env.TELEGRAM_CHAT_ID,
            ...(process.env.TELEGRAM_THREAD_ID && { message_thread_id: Number(process.env.TELEGRAM_THREAD_ID) }),
            text,
            parse_mode: 'HTML',
            link_preview_options: { is_disabled: true },
        }),
    }, deadline);
}

export default async (req) => {
    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const deadline = Date.now() + TIME_BUDGET_MS;

    try {
        if (!(await isFromSnipcart(req.headers.get('x-snipcart-requesttoken'), deadline))) {
            return new Response('Unauthorized', { status: 401 });
        }

        const event = await req.json();
        if (event.eventName !== 'order.completed') return new Response('Ignored', { status: 200 });

        const res = await sendTelegram(formatOrder(event.content ?? {}, event.mode), deadline);
        if (!res.ok) {
            console.error('Telegram sendMessage failed', res.status, await res.text());
            return new Response('Telegram error', { status: 502 });
        }

        return new Response('OK', { status: 200 });
    } catch (err) {
        console.error(`Webhook failed: ${describeError(err)}`);
        return new Response('Webhook error', { status: 502 });
    }
};
