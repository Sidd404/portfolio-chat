// HTTP helpers: origin allowlist, body parsing, server-sent events, logging.

const DEFAULT_ORIGINS = ['https://portfolio-siddharth-aswal.vercel.app'];
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

function allowedOrigins() {
    const extra = (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    return new Set([...DEFAULT_ORIGINS, ...extra]);
}

function isOriginAllowed(origin, host) {
    if (!origin) return true; // same-origin GETs, curl, server-to-server
    if (allowedOrigins().has(origin) || LOCAL_ORIGIN.test(origin)) return true;
    // Same host as the deployment itself (preview URLs, custom domains).
    try {
        return Boolean(host) && new URL(origin).host === host;
    } catch {
        return false;
    }
}

/** Sets CORS headers. Returns false if the origin is not allowed. */
function applyCors(req, res) {
    const origin = req.headers.origin;
    if (!isOriginAllowed(origin, req.headers.host)) return false;
    if (origin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    return true;
}

function readBody(req) {
    const body = req.body;
    if (body && typeof body === 'object') return body;
    if (typeof body === 'string') {
        try {
            return JSON.parse(body);
        } catch {
            return {};
        }
    }
    return {};
}

function startSse(res) {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    return {
        send(event, data) {
            if (res.writableEnded) return;
            res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        },
        end() {
            if (!res.writableEnded) res.end();
        },
    };
}

// One JSON line per request; never includes message or JD content.
function log(entry) {
    console.log(JSON.stringify({ ts: new Date().toISOString(), ...entry }));
}

module.exports = { isOriginAllowed, applyCors, readBody, startSse, log };
