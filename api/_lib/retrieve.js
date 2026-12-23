// Fast lookup: picks the profile sections a question is about, in code, so
// most answers need one model call instead of two. It is keyword scoring
// (TF-IDF over a dozen short sections), not embeddings: the profile is tiny
// and the terms are distinctive. When the match is weak it returns nothing
// and the model chooses sections itself through function calling.

const kb = require('./knowledge-base');

// How visitors phrase things that the profile words differently.
const ALIASES = {
    about: 'who background overview introduce yourself years experience total seniority best engineer world',
    skills: 'know knows skill skills stack technology technologies tools language languages framework certification certifications certified proficient',
    'exp-equabli': 'latest recent last current job role company still security secure vulnerability vulnerabilities',
    'exp-mercor': 'contract contractor freelance benchmark',
    'exp-tata-aig': 'payment payments razorpay payu insurance policy refunds sync failures documents',
    'exp-ey': 'cache caching consulting consultant crm vaahan',
    'exp-henceforth': 'first ride hailing uber realtime websocket startup trained trainees',
    'ai-workflow': 'ai agents agent guardrails safe safely customer data automation',
    'proj-assistant': 'assistant chatbot bot built build this trade offs tradeoffs design',
    'proj-rate-limiter': 'rate limiter limiting race conditions throttle',
    'proj-other': 'earlier older side projects nft sneaker chat app',
    education: 'study studied university college degree school phd masters bachelor graduate',
    contact: 'contact reach touch email phone call whatsapp linkedin message',
    availability: 'open available availability looking hiring hire join notice period salary compensation relocate roles opportunities',
};

const STOP = new Set(('a an and any are as at be been but by can could did do does for from had has have he her him his how i if in into is it its '
    + 'just me my of on or our she so tell that the their them there they to us was we were what when where which will with would you your about '
    + 'siddharth aswal please show give work worked working time use used using much many more').split(' '));

function terms(text) {
    return String(text)
        .toLowerCase()
        .replace(/[^a-z0-9.+#]+/g, ' ')
        .split(' ')
        .map((w) => w.replace(/^\.+|\.+$/g, ''))
        .filter((w) => w.length > 1 && !STOP.has(w))
        .map((w) => (w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/(ing|ed|es|s)$/, '') : w));
}

const docs = kb.sections.map((s) => {
    const weights = new Map();
    const add = (text, w) => terms(text).forEach((t) => weights.set(t, Math.max(weights.get(t) || 0, w)));
    add(s.facts.join(' '), 1);
    add(s.summary, 1.5);
    add(`${s.label} ${ALIASES[s.id] || ''}`, 2.5);
    return { id: s.id, weights };
});
const docFrequency = new Map();
docs.forEach((d) => d.weights.forEach((_, t) => docFrequency.set(t, (docFrequency.get(t) || 0) + 1)));
const skillTerms = new Set(terms(kb.getSections(['skills'])[0].facts.join(' ')));
const idf = (t) => Math.log(1 + docs.length / docFrequency.get(t));

const MIN_SCORE = 2.9; // below this the model picks for itself
const KEEP = 0.5; // sections scoring at least half of the best one
const MAX_SECTIONS = 3;
const POINTS_AT_PAGE = /\b(this|that|here|these|those)\b/i;
// Broad questions match no single section well, so they get a fixed set.
const HIGHLIGHTS = /\b(strongest|biggest|proudest|achievements?|accomplish\w*|highlights?|impact|impress\w*|best (work|results?))\b/i;
const TIMELINE = /\b(20[12]\d|career|timeline|employers?|companies|previous(ly)?|before (that|equabli|tata|ey))\b/i;

/** Section ids for a question, best first. Empty means "not confident". */
function retrieve({ message, viewing, history = [] }) {
    // A follow-up ("what else did he do there?") needs the conversation, which
    // the model reads better than a keyword match does.
    if (history.length && terms(message).filter((t) => docFrequency.has(t)).length < 2) return [];

    if (HIGHLIGHTS.test(message)) return ['exp-equabli', 'exp-tata-aig', 'exp-ey'];

    const query = new Set(terms(message));
    const aboutSkills = [...query].some((t) => !docFrequency.has(t) || skillTerms.has(t));
    const scored = docs
        .map((d) => {
            let score = 0;
            query.forEach((t) => { if (d.weights.has(t)) score += idf(t) * d.weights.get(t); });
            return { id: d.id, score };
        })
        .sort((a, b) => b.score - a.score);

    if (viewing && POINTS_AT_PAGE.test(message) && scored[0].score < MIN_SCORE * 2) {
        return kb.PAGE_SECTIONS[viewing] ? kb.PAGE_SECTIONS[viewing].covers.slice(0, MAX_SECTIONS) : [];
    }
    if (scored[0].score < MIN_SCORE) return [];
    const picked = scored.filter((s) => s.score >= scored[0].score * KEEP).slice(0, MAX_SECTIONS).map((s) => s.id);
    // The skills list settles both "AWS?" (it is there) and "Java?" (it is not).
    if (TIMELINE.test(message) && !picked.includes('about')) picked.push('about');
    if (aboutSkills && !picked.includes('skills')) picked.push('skills');
    return picked;
}

// Words any reply might use, so they say nothing about where it came from.
const GENERIC = new Set(terms('skills projects experience profile background details email list role engineer'));

/** Of the sections handed to the model, the ones its answer actually draws on. */
function sectionsUsed(answer, ids) {
    const said = new Set(terms(answer));
    const overlap = (id) => {
        const section = kb.getSections([id])[0];
        const own = new Set(terms(section.facts.join(' ')).filter((t) => docFrequency.get(t) <= 2 && !GENERIC.has(t)));
        // Naming the company or project counts, however common the name is.
        if (/^(exp|proj)-/.test(id)) terms(section.label.split(' · ')[0]).forEach((t) => own.add(t));
        return [...own].filter((t) => said.has(t)).length;
    };
    const best = Math.max(0, ...ids.map(overlap));
    const used = ids.filter((id) => overlap(id) >= Math.max(2, best * 0.4));
    if (used.length) return used;
    // One shared term is enough for the best match; none means the answer
    // drew on nothing (a refusal, or "that's not in his profile").
    return ids.filter((id) => overlap(id) >= 1).slice(0, 1);
}

module.exports = { retrieve, sectionsUsed };
