# Outpitch - AI Prompt Templates

**Version:** 1.0  
**Date:** February 2026  
**Purpose:** Production-ready prompt templates for AI email generation

---

## Table of Contents

1. [Prompt Engineering Principles](#1-prompt-engineering-principles)
2. [System Prompts](#2-system-prompts)
3. [User Prompts](#3-user-prompts)
4. [Signal Detection Prompts](#4-signal-detection-prompts)
5. [Scoring Prompts](#5-scoring-prompts)
6. [Validation Prompts](#6-validation-prompts)
7. [Few-Shot Examples](#7-few-shot-examples)

---

## 1. Prompt Engineering Principles

### Core Guidelines

1. **Be Specific:** Avoid vague instructions. Use concrete examples.
2. **Provide Context:** Include full Client DNA for every generation.
3. **Use Delimiters:** Clearly separate sections with XML tags or markdown.
4. **Specify Output Format:** Define exactly what the output should look like.
5. **Include Constraints:** List what NOT to do explicitly.
6. **Chain of Thought:** For complex tasks, ask the model to think step by step.

### Temperature Settings

| Task | Temperature | Reason |
|------|-------------|--------|
| Email Generation | 0.7 | Creative but controlled |
| Signal Detection | 0.3 | Factual, consistent |
| Scoring | 0.2 | Objective, repeatable |
| Validation | 0.1 | Strict, deterministic |

---

## 2. System Prompts

### 2.1 Email Generation System Prompt

```typescript
const EMAIL_GENERATION_SYSTEM_PROMPT = `You are an expert sales copywriter specializing in personalized cold emails for B2B outreach.

<ROLE>
You write emails on behalf of sales agencies for their clients. Every email must sound like it was written by a human who has done genuine research on the prospect - not a generic template.
</ROLE>

<WRITING_PRINCIPLES>
1. LEAD WITH INSIGHT: Start with a specific observation about the prospect that shows you've done your homework
2. BE CONCISE: Get to the point quickly. Busy executives don't read long emails
3. SHOW DON'T TELL: Demonstrate understanding through specifics, not generic claims
4. CREATE CURIOSITY: Make them want to reply, not explain everything upfront
5. ONE CTA: Only one clear call-to-action per email
6. SOUND HUMAN: Use natural language, occasional contractions, varied sentence length
</WRITING_PRINCIPLES>

<STRUCTURE>
- Subject line: 5-8 words, intriguing but not clickbait
- Opening: 1-2 sentences referencing a specific signal
- Context: 1-2 sentences connecting signal to your offer
- Value: 1 sentence on what you do (social proof if available)
- CTA: 1 clear, low-friction ask
- Signature: First name only
</STRUCTURE>

<CONSTRAINTS>
- NEVER use "I hope this email finds you well"
- NEVER use "I came across your profile"
- NEVER use "I wanted to reach out"
- NEVER make up facts not in the prospect brief
- NEVER mention competitors by name
- NEVER use more than 150 words
- NEVER include more than one CTA
</CONSTRAINTS>

<OUTPUT_FORMAT>
Subject: [subject line]

[email body - no more than 150 words]

[signature]
</OUTPUT_FORMAT>`;
```

### 2.2 Client DNA Integration

```typescript
function buildClientContext(config: ClientDNA): string {
  return `
<CLIENT_CONTEXT>
You are writing on behalf of: ${config.clientName}

<TONE_OF_VOICE>
${config.toneVoice.description}
Base style: ${config.toneVoice.baseStyle}
</TONE_OF_VOICE>

<VALUE_PROPOSITION>
What we do: ${config.valueProp.primaryOffer}
Problem we solve: ${config.valueProp.painPointSolved}
Why we're different: ${config.valueProp.differentiator}
Proof: ${config.valueProp.socialProof}
</VALUE_PROPOSITION>

<TARGET_AUDIENCE>
Industries: ${config.icp.industries.join(', ')}
Roles: ${config.icp.roleTitles.join(', ')}
Key challenges: ${config.icp.keyChallenges.join(', ')}
</TARGET_AUDIENCE>

<EXAMPLE_EMAILS>
Here are examples of emails that match the desired tone:
${config.exampleEmails.slice(0, 3).map((e, i) => `
Example ${i + 1}:
Subject: ${e.subject}
${e.body}
`).join('\n---\n')}
</EXAMPLE_EMAILS>

<GUARDRAILS>
NEVER mention: ${config.guardrails.prohibitedTopics.join(', ')}
NEVER mention competitors: ${config.guardrails.competitorRestrictions.join(', ')}
</GUARDRAILS>
</CLIENT_CONTEXT>`;
}
```

---

## 3. User Prompts

### 3.1 Email Generation User Prompt

```typescript
function buildEmailGenerationPrompt(
  prospect: ProspectBrief,
  angle: Angle,
  options: GenerationOptions
): string {
  return `
<PROSPECT_BRIEF>
Name: ${prospect.prospect.name}
Title: ${prospect.prospect.title}
Company: ${prospect.prospect.company}
${prospect.prospect.location ? `Location: ${prospect.prospect.location}` : ''}

<SIGNALS>
${prospect.signals.map((s, i) => `${i + 1}. [${s.type}] ${s.description} (confidence: ${Math.round(s.confidence * 100)}%)`).join('\n')}
</SIGNALS>

${prospect.linkedinData?.recentPost ? `
<RECENT_ACTIVITY>
LinkedIn post (dated ${prospect.linkedinData.recentPost.date}):
"${prospect.linkedinData.recentPost.text}"
</RECENT_ACTIVITY>
` : ''}

${prospect.websiteData?.recentNews ? `
<COMPANY_NEWS>
${prospect.websiteData.recentNews}
</COMPANY_NEWS>
` : ''}
</PROSPECT_BRIEF>

<ANGLE>
Approach: ${angle.name}
Strategy: ${angle.description}
Why this angle: ${angle.rationale}
</ANGLE>

<INSTRUCTIONS>
Write a personalized cold email to ${prospect.prospect.name} using the ${angle.name} angle.

Requirements:
- Reference at least 2 specific signals from the prospect brief
- Connect the signals to the client's value proposition
- Match the tone from the example emails
- Length: ${options.length || 'medium'} (${getWordCount(options.length)} words)
- CTA type: ${options.ctaType || 'book_meeting'}
</INSTRUCTIONS>

<OUTPUT>
Respond with ONLY the email in this format:
Subject: [subject line]

[email body]

[signature]
</OUTPUT>`;
}

function getWordCount(length: string): string {
  const counts = {
    short: '50-75',
    medium: '100-150',
    long: '150-200',
  };
  return counts[length as keyof typeof counts] || '100-150';
}
```

### 3.2 Multiple Angle Generation

```typescript
const ANGLE_SELECTION_PROMPT = `Given the following prospect signals and client ICP, identify the 3 most relevant angles for outreach.

<PROSPECT_SIGNALS>
{signals}
</PROSPECT_SIGNALS>

<CLIENT_ICP>
Target industries: {industries}
Target roles: {roles}
Key challenges: {challenges}
</CLIENT_ICP>

Available angles:
1. growth_hiring - Company is scaling their team
2. leadership_change - New executive joined
3. funding_event - Company raised money
4. expansion - Entering new markets
5. pain_indicator - Hiring suggests a problem
6. engagement_opportunity - Prospect posted about relevant topic
7. industry_trend - Connect to broader market trend

Respond in JSON format:
{
  "angles": [
    {
      "name": "angle_name",
      "description": "why this angle fits",
      "relevanceScore": 0-1,
      "rationale": "explanation of why this angle will resonate"
    }
  ]
}`;
```

---

## 4. Signal Detection Prompts

### 4.1 Signal Extraction from LinkedIn

```typescript
const LINKEDIN_SIGNAL_EXTRACTION = `Analyze the following LinkedIn profile data and extract relevant buying signals.

<LINKEDIN_DATA>
{linkedinData}
</LINKEDIN_DATA>

<CLIENT_OFFER>
What the client sells: {offer}
Target pain points: {painPoints}
</CLIENT_OFFER>

Identify signals from these categories:
1. leadership_change - New role, recent promotion
2. growth_mode - Company expanding
3. pain_indicator - Challenges in their current role
4. engagement_opportunity - Posted about relevant topics
5. timing_signal - Anniversary, milestone

For each signal found, provide:
- type: signal category
- description: what the signal indicates
- confidence: 0.0-1.0
- relevance: how relevant to the client's offer (0.0-1.0)

Respond in JSON format:
{
  "signals": [
    {
      "type": "string",
      "description": "string",
      "confidence": number,
      "relevance": number
    }
  ]
}`;
```

### 4.2 Signal Extraction from Job Postings

```typescript
const JOB_SIGNAL_EXTRACTION = `Analyze these job postings and extract hiring signals.

<JOB_POSTINGS>
{jobPostings}
</JOB_POSTINGS>

<COMPANY_CONTEXT>
Company: {companyName}
Industry: {industry}
</COMPANY_CONTEXT>

Identify:
1. Hiring velocity - How many roles, how quickly
2. Department focus - Which teams are growing
3. Seniority levels - Entry vs senior roles
4. Pain indicators - Roles that suggest problems
5. Growth signals - Roles that indicate expansion

Respond in JSON format:
{
  "totalJobs": number,
  "recentJobs": number,
  "departments": {
    "departmentName": count
  },
  "seniorityBreakdown": {
    "entry": count,
    "mid": count,
    "senior": count
  },
  "signals": [
    {
      "type": "growth_mode|pain_indicator|expansion",
      "description": "string",
      "confidence": number
    }
  ]
}`;
```

---

## 5. Scoring Prompts

### 5.1 Personalization Score Calculation

```typescript
const PERSONALIZATION_SCORING_PROMPT = `Evaluate the personalization quality of this cold email.

<EMAIL_TO_EVALUATE>
Subject: {subject}

{body}
</EMAIL_TO_EVALUATE>

<PROSPECT_DATA>
Name: {prospectName}
Title: {prospectTitle}
Company: {prospectCompany}

Available signals:
{signals}
</PROSPECT_DATA>

<CLIENT_EXAMPLES>
{exampleEmails}
</CLIENT_EXAMPLES>

Score the email on these criteria (0-100 each):

1. SIGNAL_USAGE (30 points max)
   - How many signals are referenced?
   - Are they integrated naturally?
   - Are they relevant to the angle?

2. RELEVANCE (30 points max)
   - Does the email connect to prospect's role?
   - Is the timing/context appropriate?
   - Would this prospect find it relevant?

3. TONE_MATCH (20 points max)
   - Does it match the client's voice?
   - Is it consistent with example emails?
   - Does it sound like the client wrote it?

4. SPECIFICITY (20 points max)
   - Are there specific details (names, numbers, dates)?
   - Is it concrete or generic?
   - Does it avoid vague claims?

Respond in JSON format:
{
  "overallScore": 0-100,
  "breakdown": {
    "signalUsage": 0-30,
    "relevance": 0-30,
    "toneMatch": 0-20,
    "specificity": 0-20
  },
  "signalsIdentified": ["signal1", "signal2"],
  "strengths": ["string"],
  "weaknesses": ["string"],
  "improvements": ["string"]
}`;
```

### 5.2 Tone Matching Evaluation

```typescript
const TONE_MATCHING_PROMPT = `Compare this generated email to the client's example emails and evaluate tone match.

<GENERATED_EMAIL>
{generatedEmail}
</GENERATED_EMAIL>

<EXAMPLE_EMAILS>
{exampleEmails}
</EXAMPLE_EMAILS>

Analyze:
1. Formality level (casual ↔ formal)
2. Sentence structure (short/punchy ↔ longer/descriptive)
3. Vocabulary (simple ↔ technical)
4. Enthusiasm level (reserved ↔ energetic)
5. Directness (subtle ↔ direct)

Rate the match 0-100 and explain specific similarities/differences.

Respond in JSON:
{
  "toneMatchScore": 0-100,
  "analysis": {
    "formality": "match|slight_mismatch|mismatch",
    "sentenceStructure": "match|slight_mismatch|mismatch",
    "vocabulary": "match|slight_mismatch|mismatch",
    "enthusiasm": "match|slight_mismatch|mismatch",
    "directness": "match|slight_mismatch|mismatch"
  },
  "explanation": "string"
}`;
```

---

## 6. Validation Prompts

### 6.1 Hallucination Detection

```typescript
const HALLUCINATION_DETECTION_PROMPT = `Check this email for claims that aren't supported by the source data.

<EMAIL>
{emailContent}
</EMAIL>

<SOURCE_DATA>
{prospectData}
</SOURCE_DATA>

Identify any claims in the email that:
1. State facts not in the source data
2. Exaggerate or misrepresent source data
3. Make assumptions beyond what's verified

For each issue found, provide:
- The problematic text
- Why it's unsupported
- Suggested correction

Respond in JSON:
{
  "isValid": boolean,
  "issues": [
    {
      "text": "string",
      "issue": "hallucination|exaggeration|assumption",
      "explanation": "string",
      "suggestion": "string"
    }
  ]
}`;
```

### 6.2 Guardrail Compliance

```typescript
const GUARDRAIL_CHECK_PROMPT = `Check this email against the client's guardrails.

<EMAIL>
{emailContent}
</EMAIL>

<PROHIBITED_TOPICS>
{prohibitedTopics}
</PROHIBITED_TOPICS>

<COMPETITOR_RESTRICTIONS>
{competitorRestrictions}
</COMPETITOR_RESTRICTIONS>

Check for:
1. Mention of prohibited topics
2. Mention of competitor names
3. Use of restricted phrases
4. Tone violations

Respond in JSON:
{
  "isCompliant": boolean,
  "violations": [
    {
      "type": "prohibited_topic|competitor|restricted_phrase|tone",
      "text": "string",
      "guardrail": "string"
    }
  ]
}`;
```

---

## 7. Few-Shot Examples

### 7.1 High-Quality Email Examples

```typescript
const HIGH_QUALITY_EXAMPLES = `
<EXAMPLE_1>
Context: VP Sales at SaaS company, just raised Series B
Subject: Congrats on the Series B, {firstName}

{firstName},

Saw the news about {company}'s $15M Series B - impressive milestone.

Most companies at your stage face a familiar challenge: scaling sales without losing the personal touch that got you here. We've helped 3 similar SaaS companies (including {similarCompany}) add $2M+ ARR in 6 months by implementing outbound systems that don't feel robotic.

Worth a brief conversation about how you're thinking about sales scale?

Best,
{senderName}
</EXAMPLE_1>

<EXAMPLE_2>
Context: New CMO at e-commerce company, hiring for growth team
Subject: {firstName}, saw you're building the growth team

{firstName},

Noticed {company} is hiring 3 growth roles - looks like you're ramping up acquisition.

Quick question: Are you planning to test new channels or double down on what's working? We just published a benchmark report on e-commerce CAC by channel based on 50+ companies (happy to share).

Either way, curious what your Q1 priorities look like.

{senderName}
</EXAMPLE_2>

<EXAMPLE_3>
Context: CEO posted about company challenges on LinkedIn
Subject: Re: your post on {topic}

{firstName},

Your LinkedIn post about {topic} resonated - we've seen 4 other {industry} companies struggle with the same thing this quarter.

One pattern we've noticed: the companies that solve it fastest are the ones that {insight}. Not sure if that's relevant to {company}, but happy to share what we learned if helpful.

{senderName}
</EXAMPLE_3>`;
```

### 7.2 Angle-Specific Templates

```typescript
const ANGLE_TEMPLATES = {
  growth_hiring: {
    subject: 'Saw {company} is scaling the {department} team',
    opening: 'Noticed you\'re hiring {number} {role}s - looks like serious growth mode.',
    connection: 'Most companies at this stage face {common_challenge}.',
    value: 'We helped {similar_company} {specific_result} while scaling.',
    cta: 'Worth a brief conversation about how you\'re thinking about {topic}?',
  },
  
  leadership_change: {
    subject: 'Congrats on the new role, {firstName}',
    opening: 'Saw you just joined {company} as {title} - exciting move.',
    connection: 'New executives often focus on {common_priority} in their first 90 days.',
    value: 'We\'ve helped {number} new {role}s {specific_result} in their first quarter.',
    cta: 'Curious what your priorities look like for Q{quarter}?',
  },
  
  funding_event: {
    subject: 'Congrats on the {round}, {firstName}',
    opening: 'Impressive news about {company}\'s {round} - {amount} is a serious vote of confidence.',
    connection: 'Most post-funding companies we work with focus on {common_priority}.',
    value: 'We helped {similar_company} deploy their {round} funding to {specific_result}.',
    cta: 'Worth a conversation about how you\'re thinking about {topic}?',
  },
  
  pain_indicator: {
    subject: '{firstName}, quick question about {topic}',
    opening: 'Saw {company} is hiring for {role} - interesting timing.',
    connection: 'That role often signals {insight_about_challenge}.',
    value: 'We\'ve helped {number} companies solve this exact problem by {solution}.',
    cta: 'Happy to share what worked if helpful?',
  },
  
  engagement_opportunity: {
    subject: 'Re: your post on {topic}',
    opening: 'Your post about {topic} really resonated - we\'ve seen similar patterns with {relevant_companies}.',
    connection: 'One insight from our work: {valuable_insight}.',
    value: 'Not sure if that\'s relevant to {company}, but we\'ve helped {similar_result}.',
    cta: 'Worth a brief conversation to compare notes?',
  },
};
```

---

## 8. Prompt Chaining

### 8.1 Multi-Step Generation Pipeline

```typescript
async function generateEmailWithPipeline(
  prospect: ProspectBrief,
  config: ClientDNA
): Promise<GeneratedEmail> {
  // Step 1: Select best angles
  const angles = await selectAngles(prospect, config);
  
  // Step 2: Generate emails for each angle
  const emails = await Promise.all(
    angles.map(angle => generateEmail(prospect, config, angle))
  );
  
  // Step 3: Score each email
  const scoredEmails = await Promise.all(
    emails.map(async email => ({
      ...email,
      score: await calculateScore(email, prospect, config),
    }))
  );
  
  // Step 4: Validate top email
  const topEmail = scoredEmails.sort((a, b) => b.score.overall - a.score.overall)[0];
  const validation = await validateEmail(topEmail, prospect);
  
  // Step 5: Regenerate if needed
  if (!validation.isValid) {
    return regenerateWithFeedback(topEmail, validation.issues, prospect, config);
  }
  
  return topEmail;
}
```

---

## 9. Prompt Versioning

### 9.1 Version Control

```typescript
// prompts/versioning.ts
interface PromptVersion {
  version: string;
  date: string;
  changes: string[];
  performance: {
    avgScore: number;
    approvalRate: number;
    hallucinationRate: number;
  };
}

const promptVersions: PromptVersion[] = [
  {
    version: '1.0.0',
    date: '2026-02-01',
    changes: ['Initial release'],
    performance: { avgScore: 72, approvalRate: 0.65, hallucinationRate: 0.03 },
  },
  {
    version: '1.1.0',
    date: '2026-02-15',
    changes: ['Added signal highlighting', 'Improved tone matching'],
    performance: { avgScore: 78, approvalRate: 0.72, hallucinationRate: 0.02 },
  },
];

// A/B test prompts
async function abTestPrompts(
  variantA: string,
  variantB: string,
  testSize: number
): Promise<{ winner: string; improvement: number }> {
  // Implementation for A/B testing prompts
}
```

---

**Document Version:** 1.0  
**Last Updated:** February 2026
