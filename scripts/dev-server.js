// Local dev server: serves public/ and runs api/*.js handlers with the same
// helpers Vercel's Node runtime adds (req.body, res.status, res.json).
// Usage: npm run dev   (reads GEMINI_API_KEY from .env)

require('dotenv').config({ quiet: true });
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
const PORT = Number(process.env.PORT) || 3000;
const TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.pdf': 'application/pdf',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
};
const { redirects = [] } = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));

function withHelpers(res) {
    res.status = (code) => {
        res.statusCode = code;
        return res;
    };
    res.json = (body) => {
        if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(body));
        return res;
    };
    return res;
}

async function readBody(req) {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString('utf8');
    if (!raw) return undefined;
    if ((req.headers['content-type'] || '').includes('application/json')) {
        try {
            return JSON.parse(raw);
        } catch {
            return raw;
        }
    }
    return raw;
}

async function handleApi(req, res, name) {
    const file = path.join(ROOT, 'api', `${name}.js`);
    if (!/^[a-z0-9-]+$/.test(name) || !fs.existsSync(file)) return withHelpers(res).status(404).json({ error: 'Not found' });
    req.body = await readBody(req);
    await require(file)(req, withHelpers(res));
}

function serveStatic(res, pathname) {
    const relative = decodeURIComponent(pathname.endsWith('/') ? `${pathname}index.html` : pathname);
    const file = path.normalize(path.join(PUBLIC, relative));
    if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.statusCode = 404;
        return res.end('Not found');
    }
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
}

http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    try {
        const redirect = redirects.find((r) => r.source === pathname);
        if (redirect) {
            res.writeHead(redirect.permanent ? 308 : 307, { Location: redirect.destination });
            return res.end();
        }
        if (pathname.startsWith('/api/')) return await handleApi(req, res, pathname.slice(5).replace(/\/$/, ''));
        return serveStatic(res, pathname);
    } catch (err) {
        console.error(err);
        if (!res.headersSent) withHelpers(res).status(500).json({ error: 'Dev server error' });
        else res.end();
    }
}).listen(PORT, () => console.log(`Portfolio dev server on http://localhost:${PORT}`));
