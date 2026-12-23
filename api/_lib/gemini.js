// Gemini client with bounded retries (exponential backoff + full jitter)
// and a fallback model. The SDK's own retries are disabled: its defaults
// (5 attempts, up to 60s waits) don't fit a serverless time budget.

const { GoogleGenAI } = require('@google/genai');

const MODELS = {
    // Order chosen by time to first word in side-by-side runs (Dec 2026); both
    // models have slow moments, so re-measure before relying on it.
    primary: process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
    fallback: process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite',
    judge: process.env.GEMINI_JUDGE_MODEL || 'gemini-2.5-flash',
};

const REQUEST_TIMEOUT_MS = 15_000;
// Most answers start in about a second. A model that has said nothing by now
// is probably hanging, so the next model takes over instead.
const FIRST_CHUNK_MS = 3_500;
const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

class ConfigError extends Error {}

let client;
function getClient() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new ConfigError('GEMINI_API_KEY is not set');
    client ??= new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: { timeout: REQUEST_TIMEOUT_MS, retryOptions: { attempts: 1 } },
    });
    return client;
}

// Callers mark errors nonRetryable when the visitor disconnected or text was
// already streamed. Anything else without a status (the SDK's request
// timeout surfaces as an AbortError) is treated as transient.
function isRetryable(err) {
    if (!err || err.nonRetryable) return false;
    if (typeof err.status === 'number') return RETRYABLE_STATUS.has(err.status);
    if (err.name === 'AbortError' || err.name === 'TimeoutError') return true;
    return /abort|timeout|timed out|fetch failed|ECONNRESET|ETIMEDOUT|socket/i.test(String(err.message));
}

// Full jitter: random wait in [0, min(cap, base * 2^attempt)).
function backoffDelay(attempt, { baseMs = 400, capMs = 4000, random = Math.random } = {}) {
    return Math.floor(random() * Math.min(capMs, baseMs * 2 ** attempt));
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs fn(model, { hasNext }) on the primary model, retrying retryable errors,
 * then on the fallback model. An error marked switchModel skips the remaining
 * tries on that model. Stops early if the next wait would overrun the deadline.
 * Returns { value, model, retries }.
 */
async function withRetry(fn, {
    models = [MODELS.primary, MODELS.fallback],
    attemptsPerModel = 2,
    deadlineMs = 40_000,
    wait = sleep,
    onRetry = () => {},
} = {}) {
    const start = Date.now();
    let retries = 0;
    let lastErr;
    const uniqueModels = [...new Set(models.filter(Boolean))];

    for (const [index, model] of uniqueModels.entries()) {
        const hasNext = index < uniqueModels.length - 1;
        for (let attempt = 0; attempt < attemptsPerModel; attempt++) {
            try {
                const value = await fn(model, { hasNext });
                return { value, model, retries };
            } catch (err) {
                lastErr = err;
                if (!isRetryable(err)) throw err;
                const isLastAttempt = err.switchModel || attempt === attemptsPerModel - 1;
                const delay = isLastAttempt ? 0 : backoffDelay(attempt);
                if (Date.now() - start + delay > deadlineMs) throw err;
                retries++;
                onRetry({ model, attempt, status: err.status, delay });
                if (delay) await wait(delay);
                if (err.switchModel) break;
            }
        }
    }
    throw lastErr;
}

/**
 * Opens a stream and waits for its first chunk, for at most `ms` (no limit if
 * unset). start(signal) must return an async iterable. Later chunks are not
 * limited here; the request timeout covers those.
 */
async function openStream(start, { ms, signal } = {}) {
    const controller = new AbortController();
    const stop = () => controller.abort();
    if (signal?.aborted) stop();
    signal?.addEventListener('abort', stop, { once: true });

    let timer;
    const tooLate = new Promise((_, reject) => {
        if (!ms) return;
        timer = setTimeout(() => {
            reject(Object.assign(new Error(`No reply within ${ms}ms`), { name: 'TimeoutError', switchModel: true }));
            stop();
        }, ms);
    });
    const opening = (async () => {
        const iterator = (await start(controller.signal))[Symbol.asyncIterator]();
        return { iterator, result: await iterator.next() };
    })();
    opening.catch(() => {}); // may still fail after losing the race

    let opened;
    try {
        opened = await Promise.race([opening, tooLate]);
    } catch (err) {
        signal?.removeEventListener('abort', stop);
        throw err;
    } finally {
        clearTimeout(timer);
    }
    return (async function* chunks() {
        try {
            for (let { result } = opened; !result.done; result = await opened.iterator.next()) yield result.value;
        } finally {
            signal?.removeEventListener('abort', stop);
        }
    })();
}

// Gemini 3.x uses thinking levels; keep them low for chat latency.
function thinkingConfigFor(model, level = 'LOW') {
    return /^gemini-3/.test(model) ? { thinkingLevel: level } : undefined;
}

function friendlyError(err) {
    if (err instanceof ConfigError) return { status: 500, message: 'The assistant is not configured. Please email Siddharth instead.' };
    if (err?.status === 429) return { status: 429, message: 'The assistant is at its free-tier limit right now. Please try again in a minute.' };
    if (err?.status === 503 || err?.status === 504 || /timeout|abort/i.test(String(err?.message))) {
        return { status: 503, message: 'The AI model is under heavy load. Please try again shortly.' };
    }
    return { status: 500, message: 'Something went wrong. Please try again.' };
}

module.exports = {
    MODELS,
    ConfigError,
    getClient,
    isRetryable,
    backoffDelay,
    withRetry,
    openStream,
    FIRST_CHUNK_MS,
    thinkingConfigFor,
    friendlyError,
    sleep,
};
