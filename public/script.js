/* ─── script.js ───
   The AI assistant: chat, job matching and the live eval score.
   Panels and navigation live in board.js. */

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isNarrow = () => window.matchMedia('(max-width: 720px)').matches;

// Called by source chips and assistant actions: opens the matching panel. On
// phones the chat covers the page, so close it first.
function showOnPage(anchor) {
    if (isNarrow()) closeChat();
    window.board.show(anchor, { highlight: true, focus: isNarrow() });
}

// ═══════════════════════════════════════
// 1. Assistant widget: open / close / tabs
// ═══════════════════════════════════════
const chatToggle = document.getElementById('chat-toggle');
const chatWindow = document.getElementById('chat-window');
const chatClose = document.getElementById('chat-close');
const tabs = document.querySelectorAll('.chat-tab');
const panels = { ask: document.getElementById('panel-ask'), jd: document.getElementById('panel-jd') };
const chatInput = document.getElementById('chat-input');
const jdInput = document.getElementById('jd-input');

let chatOpen = false;

function openChat(tab) {
    chatOpen = true;
    chatToggle.classList.add('open');
    chatToggle.setAttribute('aria-expanded', 'true');
    chatWindow.classList.add('open');
    chatWindow.setAttribute('aria-hidden', 'false');
    document.body.classList.add('chat-open');
    switchTab(tab || currentTab);
}

function closeChat() {
    chatOpen = false;
    chatToggle.classList.remove('open');
    chatToggle.setAttribute('aria-expanded', 'false');
    chatWindow.classList.remove('open');
    chatWindow.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('chat-open');
}

let currentTab = 'ask';
function switchTab(name) {
    currentTab = name;
    tabs.forEach((tab) => {
        const selected = tab.dataset.tab === name;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
    });
    Object.entries(panels).forEach(([key, panel]) => { panel.hidden = key !== name; });
    chatWindow.classList.toggle('wide', name === 'jd');
    setTimeout(() => (name === 'jd' ? jdInput : chatInput).focus({ preventScroll: true }), 50);
}

chatToggle.addEventListener('click', () => (chatOpen ? closeChat() : openChat()));
chatClose.addEventListener('click', closeChat);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && chatOpen) closeChat(); });
tabs.forEach((tab) => tab.addEventListener('click', () => switchTab(tab.dataset.tab)));
document.querySelector('.chat-tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const next = currentTab === 'ask' ? 'jd' : 'ask';
    switchTab(next);
    document.getElementById(`tab-${next}`).focus();
});
document.querySelectorAll('[data-open-chat]').forEach((el) => el.addEventListener('click', () => openChat('ask')));
document.querySelectorAll('[data-open-jd]').forEach((el) => el.addEventListener('click', () => openChat('jd')));

// Small DOM helper: el('p', { class: 'x', text: 'hi' }, [children])
function el(tag, props = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([key, value]) => {
        if (key === 'class') node.className = value;
        else if (key === 'text') node.textContent = value;
        else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
        else node.setAttribute(key, value);
    });
    children.filter(Boolean).forEach((child) => node.append(child));
    return node;
}

function sourceChip(source) {
    return el('button', {
        type: 'button',
        class: 'source-chip',
        text: source.label,
        title: 'Show on page',
        onclick: () => showOnPage(source.anchor),
    });
}

// ═══════════════════════════════════════
// 2. Ask: streamed answers with sources
// ═══════════════════════════════════════
const chatForm = document.getElementById('chat-form');
const chatSend = document.getElementById('chat-send');
const chatMessages = document.getElementById('chat-messages');
const suggestions = document.getElementById('suggestions');

let conversationHistory = [];
let busy = false;

function scrollMessages() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function addMessage(text, type) {
    const textNode = el('p', { class: 'message-text', text });
    const bubble = el('div', { class: `message ${type === 'user' ? 'user-message' : 'bot-message'}` }, [textNode]);
    chatMessages.appendChild(bubble);
    scrollMessages();
    return { bubble, textNode };
}

function setBusy(value) {
    busy = value;
    chatInput.disabled = value;
    chatSend.disabled = value;
}

// Any element with data-question (chat suggestions, board chips, role pages)
// opens the chat and asks it.
function askInChat(question) {
    openChat('ask');
    if (busy) chatInput.value = question; // an answer is still streaming; keep it ready
    else sendMessage(question);
}
document.querySelectorAll('[data-question]').forEach((node) => {
    node.addEventListener('click', () => askInChat(node.dataset.question));
});

const askForm = document.getElementById('ask-form');
const askInput = document.getElementById('ask-input');
askForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = askInput.value.trim();
    if (text) askInChat(text);
    else openChat('ask');
    askInput.value = '';
});

chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;
    chatInput.value = '';
    sendMessage(text);
});

async function sendMessage(text) {
    if (busy) return;
    setBusy(true);
    if (suggestions) suggestions.hidden = true;

    addMessage(text, 'user');
    const history = conversationHistory.slice(-10);
    const { bubble, textNode } = addMessage('', 'bot');
    const typing = el('span', { class: 'typing', 'aria-label': 'Thinking' }, [el('span'), el('span'), el('span')]);
    textNode.appendChild(typing);

    let answer = '';
    let sources = [];
    let errorMessage = null;
    let openJd = false;

    try {
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: text, history, viewing: window.board.current || undefined }),
        });
        if (!res.ok || !res.body) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || `Request failed (${res.status}).`);
        }

        const feed = window.createSseParser((event, data) => {
            if (event === 'token') {
                answer += data.text;
                textNode.textContent = answer;
                scrollMessages();
            } else if (event === 'action') {
                if (data.type === 'navigate') showOnPage(data.id);
                if (data.type === 'open_jd') openJd = true;
            } else if (event === 'sources') {
                sources = Array.isArray(data) ? data : [];
            } else if (event === 'error') {
                errorMessage = data.message;
            }
        });

        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            feed(value);
        }
    } catch (err) {
        errorMessage = err.message || 'Network error.';
    }

    if (!answer) {
        textNode.textContent = errorMessage || 'Sorry, no answer came back. Please try again.';
        bubble.classList.add('error');
    } else {
        conversationHistory.push({ role: 'user', content: text }, { role: 'model', content: answer });
        if (sources.length) {
            bubble.appendChild(el('div', { class: 'sources' }, [
                el('span', { class: 'sources-label', text: 'Sources' }),
                ...sources.map(sourceChip),
            ]));
        }
        if (openJd) {
            bubble.appendChild(el('div', { class: 'message-action' }, [
                el('button', { type: 'button', class: 'btn', text: 'Paste a job description →', onclick: () => switchTab('jd') }),
            ]));
        }
        if (errorMessage) bubble.appendChild(el('p', { class: 'jd-error', text: errorMessage }));
    }

    scrollMessages();
    setBusy(false);
    if (openJd) setTimeout(() => switchTab('jd'), 900);
    else chatInput.focus({ preventScroll: true });
}

// ═══════════════════════════════════════
// 3. Match a JD
// ═══════════════════════════════════════
const jdForm = document.getElementById('jd-form');
const jdSubmit = document.getElementById('jd-submit');
const jdCount = document.getElementById('jd-count');
const jdReport = document.getElementById('jd-report');
const JD_MIN = 100;
const JD_MAX = 8000;
const STATUS_TEXT = { match: 'Match', partial: 'Partial', gap: 'Gap' };

jdInput.addEventListener('input', () => {
    jdCount.textContent = `${jdInput.value.length} / ${JD_MAX}`;
});

jdForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const jd = jdInput.value.trim();
    if (jd.length < JD_MIN) {
        jdReport.replaceChildren(el('p', { class: 'jd-error', text: `Paste at least ${JD_MIN} characters of the job description.` }));
        return;
    }

    jdSubmit.disabled = true;
    jdSubmit.textContent = 'Analyzing…';
    jdReport.replaceChildren(el('p', { class: 'jd-status' }, [
        el('span', { class: 'typing' }, [el('span'), el('span'), el('span')]),
        'Comparing each requirement with his experience. This takes a few seconds.',
    ]));

    try {
        const res = await fetch('/api/match', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jd }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Request failed (${res.status}).`);
        renderReport(data);
    } catch (err) {
        jdReport.replaceChildren(el('p', { class: 'jd-error', text: err.message || 'Something went wrong.' }));
    } finally {
        jdSubmit.disabled = false;
        jdSubmit.textContent = 'Analyze fit';
    }
});

function renderReport(r) {
    if (!r.isJobDescription) {
        jdReport.replaceChildren(el('p', { class: 'jd-error', text: r.summary || "That doesn't look like a job description. Paste the full posting and try again." }));
        return;
    }

    const counts = { match: 0, partial: 0, gap: 0 };
    r.requirements.forEach((req) => { counts[req.status]++; });
    const total = r.requirements.length;
    const pct = (n) => `${(100 * n) / total}%`;

    const header = el('div', {}, [
        el('div', { class: 'jd-score' }, [
            el('span', { class: 'jd-pct', text: `${r.score}%` }),
            el('span', { class: 'jd-fit', text: r.label }),
        ]),
        el('p', { class: 'jd-role', text: `for ${r.roleTitle}` }),
        el('div', { class: 'jd-meter', 'aria-hidden': 'true' }, [
            el('span', { class: 'm', style: `width:${pct(counts.match)}` }),
            el('span', { class: 'p', style: `width:${pct(counts.partial)}` }),
        ]),
        el('p', { class: 'jd-counts', text: `${counts.match} match · ${counts.partial} partial · ${counts.gap} gap` }),
        r.summary && el('p', { class: 'jd-summary', text: r.summary }),
    ]);

    const reqs = el('ul', { class: 'jd-reqs' }, r.requirements.map((req) => el('li', { class: 'jd-req' }, [
        el('span', { class: `jd-dot ${req.status}`, 'aria-hidden': 'true' }),
        el('div', {}, [
            el('p', { class: 'jd-req-title' }, [
                req.requirement,
                el('span', { class: `jd-req-status ${req.status}`, text: STATUS_TEXT[req.status] }),
            ]),
            req.evidence && el('p', { class: 'jd-req-evidence', text: req.evidence }),
            req.source && sourceChip(req.source),
        ]),
    ])));

    const list = (title, items) => items.length && el('div', {}, [
        el('h4', { text: title }),
        el('ul', {}, items.map((item) => el('li', { text: item }))),
    ]);
    const lists = (r.strengths.length || r.gaps.length) && el('div', { class: 'jd-lists' }, [
        list('Strengths', r.strengths),
        list('Gaps', r.gaps),
    ]);

    const subject = encodeURIComponent(`About the ${r.roleTitle} role`);
    const actions = el('div', { class: 'jd-actions' }, [
        el('a', { class: 'btn', href: `mailto:aswalsiddharth99@gmail.com?subject=${subject}`, text: 'Email Siddharth about this role' }),
        el('button', {
            type: 'button',
            class: 'btn btn-ghost',
            text: 'Analyze another',
            onclick: () => { jdReport.replaceChildren(); jdInput.value = ''; jdCount.textContent = `0 / ${JD_MAX}`; jdInput.focus(); },
        }),
    ]);

    const method = el('p', {
        class: 'jd-method',
        text: 'Score = matches plus half of partials, out of all requirements. It is computed from the rows above, not chosen by the AI, and every match must cite a section of this page.',
    });

    jdReport.replaceChildren(...[header, reqs, lists, actions, method].filter(Boolean));
    jdReport.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
}

// ═══════════════════════════════════════
// 4. Eval score (written by `npm run eval`)
// ═══════════════════════════════════════
fetch('eval-summary.json', { cache: 'no-cache' })
    .then((res) => (res.ok ? res.json() : null))
    .then((summary) => {
        if (!summary || !summary.total) return;
        const month = new Date(summary.date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        document.querySelectorAll('[data-eval]').forEach((node) => {
            node.textContent = `Latest run: ${summary.passed}/${summary.total} eval cases passed (${month}).`;
            node.hidden = false;
        });
        document.querySelectorAll('[data-eval-passed]').forEach((node) => {
            node.textContent = `${summary.passed}/${summary.total}`;
        });
        if (typeof summary.inventedFacts === 'number') {
            document.querySelectorAll('[data-eval-invented]').forEach((node) => {
                node.textContent = String(summary.inventedFacts);
            });
        }
    })
    .catch(() => {});
