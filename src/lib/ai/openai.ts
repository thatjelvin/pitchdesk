/**
 * AI integration using OpenRouter (primary) and Groq (fast/fallback).
 *
 * Both providers expose an OpenAI-compatible chat completions API.
 * Set OPENROUTER_API_KEY and/or GROQ_API_KEY in your environment.
 */

export type AIProvider = 'openrouter' | 'groq';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CompletionOptions {
  provider?: AIProvider;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  messages: ChatMessage[];
}

export interface CompletionResult {
  content: string;
  model: string;
  provider: AIProvider;
  tokensUsed: {
    input: number;
    output: number;
    cost: number;
  };
  latencyMs: number;
}

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

const DEFAULT_OPENROUTER_MODEL = 'anthropic/claude-3.5-sonnet';
const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';

const PROVIDER_CONFIG: Record<AIProvider, { url: string; getKey: () => string | undefined }> = {
  openrouter: {
    url: 'https://openrouter.ai/api/v1/chat/completions',
    getKey: () => OPENROUTER_API_KEY,
  },
  groq: {
    url: 'https://api.groq.com/openai/v1/chat/completions',
    getKey: () => GROQ_API_KEY,
  },
};

/**
 * Resolve which provider and model to use.
 * Priority: explicit provider > OpenRouter > Groq > mock.
 */
function resolveProvider(options: CompletionOptions): { provider: AIProvider; model: string; apiKey: string } | null {
  if (options.provider) {
    const cfg = PROVIDER_CONFIG[options.provider];
    const key = cfg.getKey();
    if (key) {
      const defaultModel = options.provider === 'groq' ? DEFAULT_GROQ_MODEL : DEFAULT_OPENROUTER_MODEL;
      return { provider: options.provider, model: options.model || defaultModel, apiKey: key };
    }
  }

  if (OPENROUTER_API_KEY) {
    return { provider: 'openrouter', model: options.model || DEFAULT_OPENROUTER_MODEL, apiKey: OPENROUTER_API_KEY };
  }
  if (GROQ_API_KEY) {
    return { provider: 'groq', model: options.model || DEFAULT_GROQ_MODEL, apiKey: GROQ_API_KEY };
  }

  return null;
}

/**
 * Call AI chat completions via OpenRouter or Groq.
 * Falls back to a mock response if no API key is configured.
 */
export async function chatCompletion(options: CompletionOptions): Promise<CompletionResult> {
  const start = Date.now();
  const resolved = resolveProvider(options);

  if (!resolved) {
    console.warn('[AI] No OPENROUTER_API_KEY or GROQ_API_KEY set — returning mock response');
    return mockCompletion(options.model || DEFAULT_GROQ_MODEL, 'groq', start);
  }

  const { provider, model, apiKey } = resolved;
  const cfg = PROVIDER_CONFIG[provider];

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };

  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = process.env.APP_URL || 'http://localhost:3000';
    headers['X-Title'] = 'OutPitch';
  }

  const res = await fetch(cfg.url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: options.messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 1024,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`${provider} API error (${res.status}): ${err}`);
  }

  const data = await res.json();
  const latencyMs = Date.now() - start;
  const usage = data.usage || {};

  return {
    content: data.choices?.[0]?.message?.content || '',
    model: data.model || model,
    provider,
    tokensUsed: {
      input: usage.prompt_tokens || 0,
      output: usage.completion_tokens || 0,
      cost: estimateCost(provider, model, usage.prompt_tokens || 0, usage.completion_tokens || 0),
    },
    latencyMs,
  };
}

/**
 * Estimate cost based on provider/model pricing (approximate).
 */
function estimateCost(provider: AIProvider, model: string, inputTokens: number, outputTokens: number): number {
  const pricing: Record<string, { input: number; output: number }> = {
    // OpenRouter models (per 1K tokens)
    'anthropic/claude-3.5-sonnet': { input: 0.003, output: 0.015 },
    'anthropic/claude-3-haiku': { input: 0.00025, output: 0.00125 },
    'google/gemini-2.0-flash-001': { input: 0.0001, output: 0.0004 },
    'meta-llama/llama-3.3-70b-instruct': { input: 0.0003, output: 0.0004 },
    // Groq models (per 1K tokens)
    'llama-3.3-70b-versatile': { input: 0.00059, output: 0.00079 },
    'llama-3.1-8b-instant': { input: 0.00005, output: 0.00008 },
    'mixtral-8x7b-32768': { input: 0.00024, output: 0.00024 },
  };
  const p = pricing[model] || { input: 0.001, output: 0.002 };
  return (inputTokens / 1000) * p.input + (outputTokens / 1000) * p.output;
}

function mockCompletion(model: string, provider: AIProvider, start: number): CompletionResult {
  return {
    content: '[MOCK] This is a placeholder response. Set OPENROUTER_API_KEY or GROQ_API_KEY to enable real AI.',
    model,
    provider,
    tokensUsed: { input: 0, output: 0, cost: 0 },
    latencyMs: Date.now() - start,
  };
}
