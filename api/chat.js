// POST /api/chat → server-sent events
//   token   { text }                 streamed answer text
//   action  { type, id? }            page action (navigate | open_jd)
//   sources [{ id, label, anchor }]  profile sections the answer used
//   done    { model, latencyMs }
//   error   { message }
// GET /api/chat → { status, suggestedQuestions }

const { answerQuestion } = require('./_lib/assistant');
const { friendlyError, getClient } = require('./_lib/gemini');
const { chatRequest, firstIssue } = require('./_lib/schemas');
const { applyCors, readBody, startSse, log } = require('./_lib/http');
const { suggestedQuestions } = require('./_lib/knowledge-base');

module.exports = async (req, res) => {
    if (!applyCors(req, res)) return res.status(403).json({ error: 'Origin not allowed.' });
    if (req.method === 'OPTIONS') return res.status(204).end();
    if (req.method === 'GET') return res.status(200).json({ status: 'online', suggestedQuestions });
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });

    const parsed = chatRequest.safeParse(readBody(req));
    if (!parsed.success) return res.status(400).json({ error: firstIssue(parsed.error) });

    try {
        getClient();
    } catch (err) {
        const { status, message } = friendlyError(err);
        log({ route: 'chat', status: 'config_error' });
        return res.status(status).json({ error: message });
    }

    const started = Date.now();
    let ttftMs = null;
    const controller = new AbortController();
    res.on('close', () => {
        if (!res.writableEnded) controller.abort();
    });

    const sse = startSse(res);
    try {
        const result = await answerQuestion(parsed.data, {
            signal: controller.signal,
            onToken: (text) => {
                ttftMs ??= Date.now() - started;
                sse.send('token', { text });
            },
            onAction: (action) => sse.send('action', action),
        });
        const latencyMs = Date.now() - started;
        sse.send('sources', result.sources);
        sse.send('done', { model: result.model, latencyMs });
        log({
            route: 'chat',
            status: 'ok',
            model: result.model,
            retries: result.retries,
            latencyMs,
            ttftMs,
            toolCalls: result.toolCalls,
            lookedUp: result.lookedUp,
            sourceIds: result.sources.map((s) => s.id),
            actions: result.actions.map((a) => a.type),
            messageLength: parsed.data.message.length,
            viewing: parsed.data.viewing ?? null,
        });
    } catch (err) {
        const aborted = controller.signal.aborted;
        if (!aborted) sse.send('error', { message: friendlyError(err).message });
        log({
            route: 'chat',
            status: aborted ? 'client_closed' : 'error',
            errorStatus: err.status ?? null,
            error: String(err.message).slice(0, 200),
            latencyMs: Date.now() - started,
        });
    } finally {
        sse.end();
    }
};
