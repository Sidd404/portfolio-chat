// Unit tests for the deterministic parts of the assistant (no network).
// Run: npm test

const test = require('node:test');
const assert = require('node:assert/strict');

const { createSseParser } = require('../public/sse-parser');
const { chatRequest, matchRequest, LIMITS } = require('../api/_lib/schemas');
const { finalizeReport, scoreRequirements, fitLabel, runTool, chatSystemInstruction } = require('../api/_lib/assistant');
const { backoffDelay, isRetryable, withRetry } = require('../api/_lib/gemini');
const { isOriginAllowed } = require('../api/_lib/http');
const kb = require('../api/_lib/knowledge-base');

// ─── SSE parser ───────────────────────────────────────────────────────
test('SSE parser handles events split across chunks', () => {
    const events = [];
    const feed = createSseParser((name, data) => events.push([name, data]));
    feed('event: token\nda');
    feed('ta: {"text":"Hel');
    feed('lo"}\n\nevent: sources\ndata: [{"id":"about"}]\n\n');
    feed('event: done\ndata: {"model":"m"}\n');
    assert.deepEqual(events, [
        ['token', { text: 'Hello' }],
        ['sources', [{ id: 'about' }]],
    ]);
    feed('\n');
    assert.deepEqual(events.at(-1), ['done', { model: 'm' }]);
});

test('SSE parser accepts CRLF and non-JSON data', () => {
    const events = [];
    const feed = createSseParser((name, data) => events.push([name, data]));
    feed('data: plain text\r\n\r\n');
    assert.deepEqual(events, [['message', 'plain text']]);
});

// ─── Request validation ───────────────────────────────────────────────
test('chat request: valid input passes and defaults history', () => {
    const r = chatRequest.safeParse({ message: '  Hi  ', viewing: 'experience' });
    assert.ok(r.success);
    assert.equal(r.data.message, 'Hi');
    assert.deepEqual(r.data.history, []);
    assert.equal(r.data.viewing, 'experience');
});

test('chat request: rejects empty, oversized and malformed input', () => {
    assert.equal(chatRequest.safeParse({ message: '   ' }).success, false);
    assert.equal(chatRequest.safeParse({ message: 'x'.repeat(LIMITS.messageMax + 1) }).success, false);
    assert.equal(chatRequest.safeParse({}).success, false);
    const tooMany = Array.from({ length: 11 }, () => ({ role: 'user', content: 'hi' }));
    assert.equal(chatRequest.safeParse({ message: 'hi', history: tooMany }).success, false);
    assert.equal(chatRequest.safeParse({ message: 'hi', history: [{ role: 'system', content: 'x' }] }).success, false);
});

test('chat request: unknown viewing value is ignored, not rejected', () => {
    const r = chatRequest.safeParse({ message: 'hi', viewing: '<script>' });
    assert.ok(r.success);
    assert.equal(r.data.viewing, undefined);
});

test('match request enforces JD length bounds', () => {
    assert.equal(matchRequest.safeParse({ jd: 'short' }).success, false);
    assert.equal(matchRequest.safeParse({ jd: 'x'.repeat(LIMITS.jdMax + 1) }).success, false);
    assert.ok(matchRequest.safeParse({ jd: 'x'.repeat(LIMITS.jdMin) }).success);
});

// ─── JD report checks and scoring ─────────────────────────────────────
test('fit score is computed from statuses: match 1, partial 0.5, gap 0', () => {
    const reqs = [{ status: 'match' }, { status: 'partial' }, { status: 'gap' }, { status: 'match' }];
    assert.equal(scoreRequirements(reqs), 63); // 2.5 / 4
    assert.equal(scoreRequirements([]), null);
    assert.equal(fitLabel(75), 'Strong fit');
    assert.equal(fitLabel(74), 'Good fit');
    assert.equal(fitLabel(50), 'Good fit');
    assert.equal(fitLabel(49), 'Partial fit');
    assert.equal(fitLabel(null), 'Not a job description');
});

test('finalizeReport downgrades uncited or evidence-free matches to gaps', () => {
    const report = finalizeReport({
        isJobDescription: true,
        roleTitle: 'Backend Engineer',
        summary: 'ok',
        requirements: [
            { requirement: 'Node.js', status: 'match', evidence: 'Core stack is Node.js.', sourceId: 'about' },
            { requirement: 'Kafka', status: 'match', evidence: 'Used Kafka.', sourceId: 'made-up-section' },
            { requirement: 'Go', status: 'partial', evidence: '   ', sourceId: 'skills' },
            { requirement: 'Kubernetes', status: 'gap', evidence: 'Not listed.', sourceId: 'none' },
        ],
        strengths: ['a', 'b', 'c', 'd'],
        gaps: [],
    });
    assert.deepEqual(report.requirements.map((r) => r.status), ['match', 'gap', 'gap', 'gap']);
    assert.equal(report.checks.downgraded, 2);
    assert.deepEqual(report.requirements[0].source, { id: 'about', label: 'About', anchor: 'about' });
    assert.equal(report.requirements[1].source, null);
    assert.equal(report.score, 25);
    assert.equal(report.strengths.length, 3);
});

test('finalizeReport handles non-JDs and garbage output', () => {
    const notJd = finalizeReport({ isJobDescription: false, roleTitle: '', summary: 'Not a JD.', requirements: [], strengths: [], gaps: [] });
    assert.equal(notJd.isJobDescription, false);
    assert.equal(notJd.score, null);
    const garbage = finalizeReport('not an object');
    assert.equal(garbage.isJobDescription, false);
    assert.deepEqual(garbage.requirements, []);
});

// ─── Tools ────────────────────────────────────────────────────────────
test('get_profile_sections returns known sections and records sources', () => {
    const fetched = new Set();
    const out = runTool({ name: 'get_profile_sections', args: { ids: ['exp-equabli', 'nope'] } }, { fetched, actions: [], onAction() {} });
    assert.deepEqual(out.sections.map((s) => s.id), ['exp-equabli']);
    assert.deepEqual(out.unknownIds, ['nope']);
    assert.deepEqual([...fetched], ['exp-equabli']);
});

test('navigate_to only accepts real page targets', () => {
    const actions = [];
    const bad = runTool({ name: 'navigate_to', args: { id: 'javascript:alert(1)' } }, { fetched: new Set(), actions, onAction() {} });
    assert.equal(bad.ok, false);
    const good = runTool({ name: 'navigate_to', args: { id: 'projects' } }, { fetched: new Set(), actions, onAction() {} });
    assert.equal(good.ok, true);
    assert.deepEqual(actions, [{ type: 'navigate', id: 'projects' }]);
});

test('knowledge base anchors and nav targets are consistent', () => {
    const ids = new Set(kb.SECTION_IDS);
    assert.equal(ids.size, kb.sections.length, 'section ids are unique');
    Object.values(kb.PAGE_SECTIONS).forEach((p) => p.covers.forEach((id) => assert.ok(ids.has(id), id)));
    kb.sections.forEach((s) => assert.ok(kb.NAV_TARGETS.includes(s.anchor)));
});

test('system instruction includes the index and the viewed section', () => {
    const text = chatSystemInstruction({ viewing: 'ai-workflow' });
    assert.match(text, /- exp-equabli:/);
    assert.match(text, /looking at the AI Workflow section/);
});

// ─── Retry policy ─────────────────────────────────────────────────────
test('backoff uses full jitter capped by the ceiling', () => {
    assert.equal(backoffDelay(0, { random: () => 0 }), 0);
    assert.equal(backoffDelay(0, { random: () => 0.999 }), 399);
    assert.equal(backoffDelay(10, { random: () => 0.999 }), 3996); // capped at 4000
});

test('only transient errors are retryable', () => {
    assert.ok(isRetryable({ status: 429 }));
    assert.ok(isRetryable({ status: 503 }));
    assert.ok(isRetryable(new Error('fetch failed')));
    assert.ok(isRetryable(Object.assign(new Error('This operation was aborted'), { name: 'AbortError' })), 'SDK timeout');
    assert.equal(isRetryable(Object.assign(new Error('aborted'), { name: 'AbortError', nonRetryable: true })), false, 'client left');
    assert.equal(isRetryable({ status: 400 }), false);
    assert.equal(isRetryable({ status: 403 }), false);
    assert.equal(isRetryable(Object.assign(new Error('x'), { status: 503, nonRetryable: true })), false);
});

test('withRetry retries, then falls back to the second model', async () => {
    const calls = [];
    const result = await withRetry(async (model) => {
        calls.push(model);
        if (model === 'primary') throw Object.assign(new Error('busy'), { status: 503 });
        return 'ok';
    }, { models: ['primary', 'fallback'], wait: async () => {} });
    assert.deepEqual(calls, ['primary', 'primary', 'fallback']);
    assert.equal(result.value, 'ok');
    assert.equal(result.model, 'fallback');
    assert.equal(result.retries, 2);
});

test('withRetry does not retry client errors', async () => {
    let calls = 0;
    await assert.rejects(
        withRetry(async () => {
            calls++;
            throw Object.assign(new Error('bad'), { status: 400 });
        }, { models: ['a', 'b'], wait: async () => {} }),
        /bad/,
    );
    assert.equal(calls, 1);
});

// ─── Origin allowlist ─────────────────────────────────────────────────
test('origin allowlist', () => {
    assert.ok(isOriginAllowed(undefined, 'x'));
    assert.ok(isOriginAllowed('https://portfolio-siddharth-aswal.vercel.app', 'x'));
    assert.ok(isOriginAllowed('http://localhost:3000', 'x'));
    assert.ok(isOriginAllowed('https://preview-abc.vercel.app', 'preview-abc.vercel.app'));
    assert.equal(isOriginAllowed('https://evil.example', 'portfolio-siddharth-aswal.vercel.app'), false);
    assert.equal(isOriginAllowed('not a url', 'x'), false);
});

// ─── Page routing ─────────────────────────────────────────────────────
const fs = require('node:fs');
const path = require('node:path');
const { PANELS, resolveRoute } = require('../public/routes');
const pageHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
const pageIds = new Set([...pageHtml.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

test('routes resolve panels, items and unknown ids', () => {
    assert.deepEqual(resolveRoute('#exp-ey'), { panel: 'experience', item: 'exp-ey' });
    assert.deepEqual(resolveRoute('experience'), { panel: 'experience', item: 'exp-equabli' });
    assert.deepEqual(resolveRoute('contact'), { panel: 'about', item: 'contact' });
    assert.deepEqual(resolveRoute('skills'), { panel: 'skills', item: null });
    for (const none of ['', '#', undefined, 'nope', 'toString', '<script>']) assert.equal(resolveRoute(none), null);
});

test('everything the assistant can cite or open exists on the page', () => {
    for (const id of kb.NAV_TARGETS) {
        const route = resolveRoute(id);
        assert.ok(route, `${id} has a route`);
        assert.ok(pageIds.has(route.panel), `${route.panel} is on the page`);
        if (route.item) assert.ok(pageIds.has(route.item), `${route.item} is on the page`);
    }
});

test('every in-page link and skill reference opens a real panel', () => {
    const links = [...pageHtml.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    const used = [...pageHtml.matchAll(/data-used="([^"]+)"/g)].flatMap((m) =>
        JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&')).map((u) => u.id),
    );
    assert.ok(links.length > 10 && used.length > 20);
    for (const id of [...links, ...used]) assert.ok(resolveRoute(id), `${id} has a route`);
});

test('the open panel is a value the chat API accepts as "viewing"', () => {
    for (const panel of Object.keys(PANELS)) {
        assert.equal(chatRequest.parse({ message: 'hi', viewing: panel }).viewing, panel);
    }
});
