// POST /api/match { jd } → JD-vs-profile report
// { roleTitle, summary, requirements[{ requirement, status, evidence, source }],
//   strengths, gaps, score, label, model }

const { analyzeJd } = require('./_lib/assistant');
const { friendlyError } = require('./_lib/gemini');
const { matchRequest, firstIssue } = require('./_lib/schemas');
const { applyCors, readBody, log } = require('./_lib/http');

module.exports = async (req, res) => {
    if (!applyCors(req, res)) return res.status(403).json({ error: 'Origin not allowed.' });
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

    const parsed = matchRequest.safeParse(readBody(req));
    if (!parsed.success) return res.status(400).json({ error: firstIssue(parsed.error) });

    const started = Date.now();
    try {
        const { report, model, retries } = await analyzeJd(parsed.data.jd);
        const latencyMs = Date.now() - started;
        log({
            route: 'match',
            status: 'ok',
            model,
            retries,
            latencyMs,
            jdLength: parsed.data.jd.length,
            requirements: report.requirements.length,
            score: report.score,
            downgraded: report.checks.downgraded,
        });
        const { checks, ...publicReport } = report;
        return res.status(200).json({ ...publicReport, model, latencyMs });
    } catch (err) {
        const { status, message } = friendlyError(err);
        log({
            route: 'match',
            status: 'error',
            errorStatus: err.status ?? null,
            error: String(err.message).slice(0, 200),
            latencyMs: Date.now() - started,
        });
        return res.status(status).json({ error: message });
    }
};
