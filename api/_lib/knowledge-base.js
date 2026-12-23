// Knowledge base for the portfolio assistant.
//
// Every fact here comes from Siddharth's resumes or the portfolio page itself.
// Each section has a stable `id` (what the model cites), a human `label`
// (what the source chip shows) and an `anchor` (the element id on the page
// the chip opens). Add facts here, never in prompts.

const sections = [
    {
        id: 'about',
        label: 'About',
        anchor: 'about',
        summary: 'Who Siddharth is: backend-focused full stack engineer, 5+ years, most recent role, location, focus areas.',
        facts: [
            'Name: Siddharth Aswal. Location: Gurugram, India.',
            'Backend-focused full stack engineer with 5+ years of experience building event-driven, multi-tenant systems for fintech SaaS and insurtech.',
            'Delivers services end to end, from design to production, with a focus on database performance, API security and payment flows.',
            'Most recent role: Backend Engineer at Equabli (remote), April 2026 to December 2026.',
            'Career path: Henceforth Solutions (May 2021 to Feb 2023), EY consulting for Tata AIG (Mar 2023 to Apr 2024), Tata AIG (Apr 2024 to Jan 2026), Mercor contract (Feb to Apr 2026), Equabli (Apr 2026 to Dec 2026).',
        ],
    },
    {
        id: 'skills',
        label: 'Skills',
        anchor: 'skills',
        summary: 'Full skills list: backend, frontend, databases, cloud/DevOps, observability, architecture, testing, security, AI and LLM, process.',
        facts: [
            'Backend: Node.js, NestJS, Express.js, SQL, REST APIs, GraphQL, webhooks, API documentation (Swagger, OpenAPI), WebSockets, Socket.IO, SSE, Zod.',
            'Frontend: TypeScript, JavaScript (ES6+), React.js, Redux, HTML, CSS.',
            'Databases: PostgreSQL (query optimization, EXPLAIN ANALYZE, CTEs, window functions, indexing), MySQL, MongoDB, Redis, DynamoDB, TypeORM.',
            'Cloud and DevOps: AWS (Lambda, API Gateway, SQS, SNS, S3, EC2, ECS, CloudWatch, CodePipeline), Docker, Kubernetes, Kafka, CI/CD, Git, GitHub, Azure.',
            'Observability: Grafana, CloudWatch, logging, monitoring, debugging, production troubleshooting.',
            'Architecture and design: system design (HLD), low level design (OOP, SOLID, design patterns), microservices, distributed systems, event-driven architecture, serverless, message queues, caching, API design, third-party API integrations, data modeling, multi-tenant systems, scalability, fault tolerance, data structures and algorithms.',
            'Testing: test driven development (TDD), Jest, Mocha, Chai, unit, integration and E2E testing, Postman.',
            'Security: JWT, SSO, OWASP Top 10 (IDOR, XSS), object-level authorization, VAPT remediation.',
            'AI and LLM: generative AI, LLMs, RAG, AI agents, agentic workflows, function calling, prompt engineering, structured outputs, LLM evals, MCP, Gemini API, Claude Code, Cursor.',
            'Process: Agile/Scrum, stakeholder communication, cross-functional collaboration, technical documentation.',
            'Kubernetes and Kafka are on his skills list. The profile does not say where he used them, so point visitors to email for details.',
        ],
    },
    {
        id: 'exp-equabli',
        label: 'Equabli · Experience',
        anchor: 'exp-equabli',
        summary: 'Most recent job (Apr 2026-Dec 2026, remote): PostgreSQL API performance, VAPT security work, guarded AI coding agents.',
        facts: [
            'Company: Equabli. Title: Backend Engineer. Dates: April 2026 to December 2026 (this role has ended). Location: remote.',
            'Reduced latency on a debt collection campaign API from over 30s to under 1s for campaigns of up to 100K debts by moving segment matching and A/B splits from Node.js into one PostgreSQL query over tables with millions of rows.',
            'Moved pagination and filtering of the segment and book pages from the browser to the server, which reduced load time from over 14s to 1.5s.',
            'Split the total count into its own API that runs only when a filter changes, and made it up to 2.7x faster by removing duplicate rows from joins.',
            'Resolved 15+ VAPT findings across 5 Node.js microservices of a multi-tenant SaaS platform by closing cross-tenant IDOR gaps, fixing XSS issues and adding JWT and SSO checks to 13 open routes.',
            'Reduced development time from requirements to deployment by 60% by setting up AI coding agents across 7 service repos to automate planning, testing and code review workflows, with 160 permission rules that block git writes and database access.',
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
        summary: 'Software Engineer (Apr 2024-Jan 2026, Gurugram): Lambda/SQS document pipeline, reconciliation, React policy portal, mandate payments.',
        facts: [
            'Company: Tata AIG General Insurance. Title: Software Engineer. Dates: April 2024 to January 2026. Location: Gurugram.',
            'Built an event-driven pipeline where payment webhooks trigger AWS Lambda through SQS to issue 7 document types. It handled 55K+ health policies in its first month, and failed jobs retry with backoff and jitter to avoid overloading downstream services.',
            'Built a reconciliation feature in NestJS that compares policy state across 4 systems, bringing the time to find sync failures down from hours to under 15 minutes.',
            'Added an AWS Lambda aggregation layer that merges responses from all 4 systems into one trimmed payload, reducing response time from 4s to 1s.',
            'Developed the React frontend of a policy tracking portal that shows the full lifecycle of a policy across the approval and core policy systems, where teams inspect request and response payloads and retry failed steps.',
            'Owned the backend of a one-time mandate payment flow with Razorpay and PayU that charges the premium only after approval. Refunds dropped 15%, and idempotency keys prevent double charges.',
        ],
    },
    {
        id: 'exp-ey',
        label: 'EY · Experience',
        anchor: 'exp-ey',
        summary: 'Associate Consultant for client Tata AIG (Mar 2023-Apr 2024): CRM backend rebuild, layered cache, mentoring.',
        facts: [
            'Company: EY, client Tata AIG General Insurance. Title: Associate Consultant. Dates: March 2023 to April 2024. Location: Gurugram.',
            'Rebuilt the motor insurance CRM backend as REST APIs in Node.js, TypeScript and MongoDB, replacing a slow vendor system used by thousands of agents.',
            "Worked directly with the client's product, QA and business teams, and brought the release cycle down from months to a week by moving development in house.",
            "Designed a layered cache, with Redis in front of a 7-day MongoDB store, for the government's unreliable Vaahan vehicle registration and CKYC identity APIs, cutting Vaahan calls by 80% and lookup time from 3s to 500ms.",
            'Mentored 2 junior engineers on the project and was the main reviewer of their code.',
        ],
    },
    {
        id: 'exp-henceforth',
        label: 'Henceforth · Experience',
        anchor: 'exp-henceforth',
        summary: 'Node.js Developer (May 2021-Feb 2023, Mohali): real-time ride-hailing backend, scraper, 5+ products, trained 4 engineers.',
        facts: [
            'Company: Henceforth Solutions Pvt. Ltd. Title: Node.js Developer. Dates: May 2021 to February 2023. Location: Mohali.',
            'Built the real-time backend for a ride-hailing app with 100K monthly active users, using Redis pub/sub fan-out across horizontally scaled Node.js WebSocket servers for live location, ride matching and chat.',
            'Built a multi-site scraper and counterfeit detection backend in Node.js and MySQL, with Puppeteer crawlers for Amazon, Flipkart, eBay and StockX feeding a rule-based engine that checked listings against authentic sneaker APIs.',
            'Shipped backends for 5+ products from scratch to deployment, including NFT marketplaces on MongoDB and Redis, a group chat app in TypeScript and Socket.IO, and a clothing rental store with a PostgreSQL schema designed in TypeORM.',
            'Trained and guided 4 trainee engineers on Node.js, API design and code reviews.',
        ],
    },
    {
        id: 'ai-workflow',
        label: 'AI workflow',
        anchor: 'ai-workflow',
        summary: 'How Siddharth works with AI: guarded coding agents at Equabli, evaluating coding agents at Mercor, evaluating this assistant.',
        facts: [
            'At Equabli he set up a guarded AI coding-agent workflow across 7 service repos with four stages: plan, test, review, simplify. It cut development time from requirements to deployment by 60%.',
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
            'Decision 1, look up first, then write: the server matches each question to the right profile sections in code (keyword scoring), so the model has the facts before its first word and cannot answer from memory. When the match is weak, the model fetches sections itself through function calls. The first version always used function calls, which cost a second model call on every answer. Trade-off: a small keyword index to maintain.',
            'Decision 2, the model classifies and code decides: in the JD match analyzer Gemini labels each requirement as match, partial or gap; the server rejects claims without a real cited section and computes the fit score itself, so it is reproducible and explainable.',
            'Decision 3, retries that never duplicate text: transient failures retry with exponential backoff and jitter, then fall back to a second model, but only before the first token streams; if the main model has said nothing after 3.5s, the second takes over; each request is bounded by a 15s timeout and a 40s overall deadline.',
            'Decision 4, evaluated like a product: an eval suite of 32 cases (facts, made-up-skill traps, prompt injection, page actions, JD analysis) graded by deterministic checks plus a separate judge model. It has caught three real bugs: timeouts that never retried, page navigation that answered without sources, and a skill that is not on his resume, named in a reply that skipped the lookup.',
            'Other production basics: streaming over server-sent events, Zod input validation, an origin allowlist, structured logs that never record message content, and 33 unit tests.',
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
            'His resume can be downloaded from the first tile of this page.',
        ],
    },
    {
        id: 'availability',
        label: 'Availability',
        anchor: 'contact',
        summary: 'Whether he is open to new roles, and which kinds.',
        facts: [
            'Open to new opportunities: backend, full stack and AI infrastructure roles.',
            'Based in Gurugram, India. His most recent role, at Equabli, was remote and ended in December 2026.',
            'For specifics such as notice period, compensation or relocation, email him directly.',
        ],
    },
];

const byId = new Map(sections.map((s) => [s.id, s]));
const SECTION_IDS = sections.map((s) => s.id);

// Page panels (the one that is open is sent as "viewing") and the profile
// sections they contain, so "tell me more about this" resolves.
const PAGE_SECTIONS = {
    about: { label: 'About', covers: ['about', 'education'] },
    skills: { label: 'Skills', covers: ['skills'] },
    experience: { label: 'Experience', covers: ['exp-equabli', 'exp-mercor', 'exp-tata-aig', 'exp-ey', 'exp-henceforth'] },
    'ai-workflow': { label: 'AI Workflow', covers: ['ai-workflow'] },
    projects: { label: 'Projects', covers: ['proj-assistant', 'proj-rate-limiter', 'proj-other'] },
    contact: { label: 'Contact', covers: ['contact', 'availability'] },
};

// Every element id the assistant may open on the page.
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
    'What did he do at Equabli?',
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
