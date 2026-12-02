// Request validation (Zod) and the JD-report contract shared by the
// model's structured output, the server-side checks and the evals.

const { z } = require('zod');
const { SECTION_IDS, PAGE_SECTIONS } = require('./knowledge-base');

const LIMITS = {
    messageMax: 1000,
    historyItems: 10,
    historyItemMax: 2000,
    jdMin: 100,
    jdMax: 8000,
    maxRequirements: 12,
};

const chatRequest = z.object({
    message: z
        .string({ error: 'Message is required.' })
        .trim()
        .min(1, 'Message is required.')
        .max(LIMITS.messageMax, `Message is too long (max ${LIMITS.messageMax} characters).`),
    history: z
        .array(
            z.object({
                role: z.enum(['user', 'model']),
                content: z.string().max(LIMITS.historyItemMax),
            }),
        )
        .max(LIMITS.historyItems)
        .default([]),
    // Page section in view. Unknown values are ignored rather than rejected.
    viewing: z.enum(Object.keys(PAGE_SECTIONS)).optional().catch(undefined),
});

const matchRequest = z.object({
    jd: z
        .string({ error: 'Job description is required.' })
        .trim()
        .min(LIMITS.jdMin, `Paste at least ${LIMITS.jdMin} characters of the job description.`)
        .max(LIMITS.jdMax, `Job description is too long (max ${LIMITS.jdMax} characters).`),
});

const STATUSES = ['match', 'partial', 'gap'];

// JSON Schema handed to Gemini as `responseJsonSchema`.
const jdReportJsonSchema = {
    type: 'object',
    properties: {
        isJobDescription: {
            type: 'boolean',
            description: 'False if the text is not a job description.',
        },
        roleTitle: { type: 'string', description: 'Job title from the posting, or "this role" if none is given.' },
        summary: { type: 'string', description: 'Two neutral sentences on overall fit.' },
        requirements: {
            type: 'array',
            description: '5 to 10 key requirements from the posting, must-haves first.',
            items: {
                type: 'object',
                properties: {
                    requirement: { type: 'string', description: 'The requirement, in a few words.' },
                    status: { type: 'string', enum: STATUSES },
                    evidence: {
                        type: 'string',
                        description: 'One short sentence with the concrete fact from the profile, or what is missing for a gap.',
                    },
                    sourceId: { type: 'string', enum: [...SECTION_IDS, 'none'] },
                },
                required: ['requirement', 'status', 'evidence', 'sourceId'],
            },
        },
        strengths: { type: 'array', items: { type: 'string' }, description: 'Up to 3.' },
        gaps: { type: 'array', items: { type: 'string' }, description: 'Up to 3, honest.' },
    },
    required: ['isJobDescription', 'roleTitle', 'summary', 'requirements', 'strengths', 'gaps'],
};

// Lenient parse of the model's output: shape errors become empty values
// instead of a failed request.
const rawJdReport = z.object({
    isJobDescription: z.boolean().catch(true),
    roleTitle: z.string().catch('this role'),
    summary: z.string().catch(''),
    requirements: z
        .array(
            z.object({
                requirement: z.string(),
                status: z.enum(STATUSES).catch('gap'),
                evidence: z.string().catch(''),
                sourceId: z.string().catch('none'),
            }),
        )
        .catch([]),
    strengths: z.array(z.string()).catch([]),
    gaps: z.array(z.string()).catch([]),
});

function firstIssue(error) {
    const issue = error.issues[0];
    return issue ? issue.message : 'Invalid request.';
}

module.exports = {
    LIMITS,
    STATUSES,
    chatRequest,
    matchRequest,
    jdReportJsonSchema,
    rawJdReport,
    firstIssue,
};
