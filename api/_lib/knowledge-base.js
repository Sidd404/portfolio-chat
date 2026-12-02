// Knowledge base for the portfolio assistant.
//
// Every fact here comes from Siddharth's resumes or the portfolio page itself.
// Each section has a stable `id` (what the model cites), a human `label`
// (what the source chip shows) and an `anchor` (the element id on the page
// the chip scrolls to). Add facts here, never in prompts.

const sections = [
    {
        id: 'about',
        label: 'About',
        anchor: 'about',
        summary: 'Who Siddharth is: backend engineer, 5+ years, current role, location, focus areas.',
        facts: [
            'Name: Siddharth Aswal. Location: Gurugram, India.',
            'Backend engineer with 5+ years of experience building scalable, production APIs and services.',
            'Core stack: Node.js, TypeScript, NestJS, PostgreSQL and AWS.',
            'Focus: API design and performance optimization, across fintech and insurance.',
            'Current role: Backend Engineer at Equabli (remote), since April 2026.',
            'Career path: Henceforth Solutions (2021-2023), EY consulting for Tata AIG (2023-2024), Tata AIG (2024-2026), Mercor contract (Feb-Apr 2026), Equabli (Apr 2026-present).',
        ],
    },
    {
        id: 'skills',
        label: 'Skills',
        anchor: 'skills',
        summary: 'Full skills list: languages, backend, databases, cloud/DevOps, security, concepts, frontend, tools.',
        facts: [
            'Languages: TypeScript, JavaScript, SQL.',
            'Backend: Node.js, NestJS, Express.js, RESTful APIs, WebSockets, Zod, Jest (unit and integration testing).',
            'Databases: PostgreSQL (query optimization, EXPLAIN, CTEs, LATERAL joins, index design), MongoDB, Redis, DynamoDB.',
            'Cloud / DevOps: AWS (Lambda, SQS, SNS, S3, SES, EC2, CloudFormation, CodeCommit, CodeDeploy, CodePipeline), CloudWatch (monitoring, logs, alerting), Azure, Docker, Git, GitHub, CI/CD.',
            'Security: JWT (RS256), SSO, OWASP issues such as IDOR and XSS, object-level authorization.',
            'Concepts: API design, data modeling, microservices, multi-tenant systems, event-driven architecture, serverless, distributed systems, scalability, caching, system design.',
            'Frontend: React.js, HTML, CSS.',
            'Tools: Claude Code, Cursor, Postman, Autocannon.',
        ],
    },
    {
        id: 'exp-equabli',
        label: 'Equabli · Experience',
        anchor: 'exp-equabli',
        summary: 'Current job (Apr 2026-present, remote): PostgreSQL API performance, event-loop fix, VAPT security work, guarded AI agent workflow.',
        facts: [
            'Company: Equabli. Title: Backend Engineer. Dates: April 2026 to present. Location: remote.',
            'Redesigned a campaign API on million-row PostgreSQL tables: moved segment matching and A/B splits into one CTE query so debt IDs stay in the database, cutting latency from over 30s to under 1s for 100K-debt campaigns.',
            'Cut page clicks from over 14s to 1.5s (nearly 10x) on a 1.1M-debt portfolio by moving totals into a separate count API.',
            'Improved count-query performance up to 2.7x on portfolios of up to 2M debts by removing join fan-out.',
            "Debugged a 19s high-traffic production localization API to an O(n^2) object build that blocked Node's event loop and stalled every other request; rewrote it in linear time, cutting response time to 2.5s.",
            'Owned VAPT remediation across 5 services: closed IDOR on PII and loan balances with object-level authorization, secured 13 open routes with RS256 JWT and SSO checks, and blocked stored XSS with Zod validation.',
            'Built a guarded AI coding-agent workflow across 7 repos for planning, testing, code review and simplification; a pre-execution hook and 160 permission rules block git writes and database access to protect customer data.',
        ],
    },
    {
        id: 'exp-mercor',
        label: 'Mercor · Experience',
        anchor: 'exp-mercor',
        summary: 'Contract (Feb-Apr 2026, remote): agentic coding tasks for SWE-bench and scoring rubrics for judge models.',
        facts: [
            'Company: Mercor. Title: Agentic Code Writer (Independent Contractor). Dates: February 2026 to April 2026. Location: remote.',
            'Defined problem statements, technical requirements and TypeScript interface contracts for agentic coding tasks built from real-world issues in open-source repos such as AWS Lambda, for the SWE-bench benchmark.',
            'Built task-specific scoring rubrics across functional, robustness and code-style dimensions, used by judge models to evaluate AI-generated solutions.',
        ],
    },
    {
        id: 'exp-tata-aig',
        label: 'Tata AIG · Experience',
        anchor: 'exp-tata-aig',
        summary: 'Software Engineer (Apr 2024-Jan 2026, Gurugram): Lambda/SQS document pipeline, reconciliation service, OTM mandate payments.',
        facts: [
            'Company: Tata AIG General Insurance. Title: Software Engineer. Dates: April 2024 to January 2026. Location: Gurugram.',
            'Built a fault-tolerant post-payment document pipeline (AWS Lambda, SQS, webhooks) issuing 7 document types for thousands of policies a day in production, using exponential backoff and jitter to protect downstream services.',
            'Reduced on-call debugging of policy sync-failure incidents from 8 hours to under 15 minutes by designing a reconciliation service that combines over 100K records across 4 internal systems with parallel batched DB queries.',
            "Owned the backend of a new OTM mandate payment method (Razorpay, PayU) that blocks the premium in the customer's bank account and debits it only after policy approval, releasing it on rejection.",
        ],
    },
    {
        id: 'exp-ey',
        label: 'EY · Experience',
        anchor: 'exp-ey',
        summary: 'Associate Consultant for client Tata AIG (Mar 2023-Apr 2024): in-house CRM backend, multi-tier cache, mentoring.',
        facts: [
            'Company: EY, client Tata AIG General Insurance. Title: Associate Consultant. Dates: March 2023 to April 2024. Location: Gurugram.',
            'Replaced a slow vendor CRM with an in-house backend (Node.js, TypeScript, MongoDB) as the sole backend engineer, working with product and QA so features for thousands of agents shipped without vendor delays.',
            'Designed a multi-tier cache (Redis, then MongoDB with a 7-day TTL) in front of the Vaahan and CKYC government APIs, cutting Vaahan calls by 80% and lookup time from 3s to 500ms while keeping policy flows reliable during outages.',
            'Mentored 2 junior engineers and was the primary code reviewer on the Motor LOB team.',
        ],
    },
    {
        id: 'exp-henceforth',
        label: 'Henceforth · Experience',
        anchor: 'exp-henceforth',
        summary: 'Jr. Node.js Engineer, promoted from intern (Mar 2021-Feb 2023, Mohali): 5+ product backends, real-time ride-hailing, scraper.',
        facts: [
            'Company: Henceforth Solutions Pvt. Ltd. Title: Jr. Node.js Engineer (promoted from Intern). Dates: March 2021 to February 2023. Location: Mohali.',
            'Shipped backends for over 5 products end to end.',
            'Built the real-time backend of a ride-hailing app with 1 lakh (100,000) monthly active users, using Redis pub/sub fan-out across horizontally scaled WebSocket servers for live location, ride matching and chat.',
            'As sole engineer, built a multi-site scraper and counterfeit-detection backend (Node.js, Puppeteer) with custom crawlers for Amazon, Flipkart, eBay and StockX feeding a rule-based validation engine.',
        ],
    },
    {
        id: 'ai-workflow',
        label: 'AI workflow',
        anchor: 'ai-workflow',
        summary: 'How Siddharth works with AI: guarded coding agents at Equabli, evaluating coding agents at Mercor, evaluating this assistant.',
        facts: [
            'At Equabli he built a guarded AI coding-agent workflow across 7 repos with four stages: plan, test, review, simplify.',
            'Guardrails: a pre-execution hook and 160 permission rules block git writes and database access, so agents never touch customer data.',
            'Day-to-day AI tools: Claude Code and Cursor.',
            'At Mercor he wrote agentic coding tasks from real open-source issues for SWE-bench and built the scoring rubrics judge models use to grade AI-generated code.',
            'He applies the same idea to this portfolio assistant: it is tested by an automated eval suite of rubric-graded questions, scored by a judge model.',
        ],
    },
    {
        id: 'proj-assistant',
        label: 'AI Portfolio Assistant · Project',
        anchor: 'proj-assistant',
        summary: 'This chatbot: design decisions, trade-offs, JD match analyzer, streaming, guardrails, eval results, latency, next steps.',
        facts: [
            'The assistant on this page, built by Siddharth with Node.js serverless functions on Vercel and Google Gemini. Source code: github.com/Sidd404/portfolio-chat.',
            'Goal: a recruiter-facing assistant whose answers can be verified, because a chatbot that guesses is worse than none.',
            'Decision 1, retrieval through tools instead of prompt stuffing: the model sees only an index of the profile and must fetch sections through function calls; the server derives the sources from what was actually fetched, so it cannot cite something it never read. Trade-off: one extra model round-trip per answer.',
            'Decision 2, the model classifies and code decides: in the JD match analyzer Gemini labels each requirement as match, partial or gap; the server rejects claims without a real cited section and computes the fit score itself, so it is reproducible and explainable.',
            'Decision 3, retries that never duplicate text: transient failures retry with exponential backoff and jitter, then fall back to a second model, but only before the first token streams; each request is bounded by a 15s timeout and a 40s overall deadline.',
            'Decision 4, evaluated like a product: an eval suite of 32 cases (facts, made-up-skill traps, prompt injection, page actions, JD analysis) graded by deterministic checks plus a separate judge model. It caught two real bugs before launch: timeouts that never retried, and page navigation that answered without sources.',
            'Other production basics: streaming over server-sent events, Zod input validation, an origin allowlist, structured logs that never record message content, and 18 unit tests.',
            'Measured on the live site: median time to first token about 1.2 seconds and median full answer about 1.4 seconds.',
            'Planned next: per-visitor rate limiting using his token-bucket rate limiter, and running the eval suite in CI on every push.',
        ],
    },
    {
        id: 'proj-rate-limiter',
        label: 'Rate Limiter · Project',
        anchor: 'proj-rate-limiter',
        summary: 'Distributed token-bucket rate limiter (2023): Node.js, NestJS, Redis, Lua, chaos-tested on Azure.',
        facts: [
            'Distributed Rate Limiter (2023), built with Node.js, NestJS, TypeScript, Redis and Lua.',
            'Token-bucket design where Lua scripts run atomic multi-step operations in a single Redis round-trip, preventing race conditions across horizontally scaled instances.',
            'Validated with load and chaos testing on Azure: Autocannon stress tests across multiple Docker containers, killing replicas mid-test to confirm correctness during partial failures.',
        ],
    },
    {
        id: 'proj-other',
        label: 'Other projects',
        anchor: 'proj-other',
        summary: 'Earlier projects: Resale Force, SharedChat, NFTwist.',
        facts: [
            'Resale Force: sneaker resale platform with web scraping (Puppeteer) and counterfeit detection. Node.js, Express.js, MySQL.',
            'SharedChat: real-time chat app with group chats and direct messages, using Socket.io and Redis pub/sub for message routing. Node.js, MongoDB.',
            'NFTwist: NFT marketplace where users mint, auction and sell NFTs made from social posts, reels and stories. Node.js, Express.js, MongoDB, Web3.',
        ],
    },
    {
        id: 'education',
        label: 'Education',
        anchor: 'about',
        summary: 'MCA and BCA degrees.',
        facts: [
            'Master of Computer Applications (MCA), Graphic Era Hill University, Dehradun, 2019-2021.',
            'Bachelor of Computer Applications (BCA), MJP Rohilkhand University, Bareilly, 2016-2019.',
        ],
    },
    {
        id: 'contact',
        label: 'Contact',
        anchor: 'contact',
        summary: 'Email, phone/WhatsApp, LinkedIn, GitHub, resume download.',
        facts: [
            'Email: aswalsiddharth99@gmail.com (best way to reach him).',
            'Phone and WhatsApp: +91 9997490937.',
            'LinkedIn: linkedin.com/in/siddharth-aswal. GitHub: github.com/Sidd404.',
            'His resume can be downloaded from the sidebar of this page.',
        ],
    },
    {
        id: 'availability',
        label: 'Availability',
        anchor: 'contact',
        summary: 'Whether he is open to new roles, and which kinds.',
        facts: [
            'Open to new opportunities: backend, full stack and AI infrastructure roles.',
            'Based in Gurugram, India; currently working remotely.',
            'For specifics such as notice period, compensation or relocation, email him directly.',
        ],
    },
];

const byId = new Map(sections.map((s) => [s.id, s]));
const SECTION_IDS = sections.map((s) => s.id);

// Top-level page sections (what scroll-spy reports as "viewing") and the
// profile sections they contain, so "tell me more about this" resolves.
const PAGE_SECTIONS = {
    about: { label: 'About', covers: ['about', 'skills', 'education'] },
    experience: { label: 'Experience', covers: ['exp-equabli', 'exp-mercor', 'exp-tata-aig', 'exp-ey', 'exp-henceforth'] },
    'ai-workflow': { label: 'AI Workflow', covers: ['ai-workflow'] },
    projects: { label: 'Projects', covers: ['proj-assistant', 'proj-rate-limiter', 'proj-other'] },
    contact: { label: 'Contact', covers: ['contact', 'availability'] },
};

// Every element id the assistant may scroll the page to.
const NAV_TARGETS = [...new Set([...Object.keys(PAGE_SECTIONS), ...sections.map((s) => s.anchor)])];

function getSections(ids) {
    return [...new Set(ids)].map((id) => byId.get(id)).filter(Boolean);
}

function toSource(section) {
    return { id: section.id, label: section.label, anchor: section.anchor };
}

function buildIndex() {
    return sections.map((s) => `- ${s.id}: ${s.summary}`).join('\n');
}

function buildFullProfile() {
    return sections
        .map((s) => `[${s.id}] ${s.label}\n${s.facts.map((f) => `- ${f}`).join('\n')}`)
        .join('\n\n');
}

const suggestedQuestions = [
    'What does he do at Equabli?',
    'How does he use AI in his work?',
    'Is he a fit for my backend role?',
    'Is he open to new roles?',
];

module.exports = {
    sections,
    SECTION_IDS,
    PAGE_SECTIONS,
    NAV_TARGETS,
    getSections,
    toSource,
    buildIndex,
    buildFullProfile,
    suggestedQuestions,
};
