const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-2.5-flash-lite'];
const REQUEST_TIMEOUT_MS = 20_000;
const RETRY_DELAY_MS = 450;

export type NovaErrorCode = 'G51' | 'G52' | 'G53' | 'G54' | 'G56' | 'G57' | 'G58';

interface CodeMetadata {
  httpStatus: number;
  userMessage: string;
}

const CODE_METADATA: Record<NovaErrorCode, CodeMetadata> = {
  G51: {
    httpStatus: 503,
    userMessage: 'Nova AI service is currently unavailable. Please contact support.',
  },
  G52: {
    httpStatus: 503,
    userMessage: 'Nova AI service authorization failed. Please contact support.',
  },
  G53: {
    httpStatus: 503,
    userMessage: 'Nova AI servers are temporarily busy. Please try again in a few seconds.',
  },
  G54: {
    httpStatus: 429,
    userMessage: 'Nova AI is handling high request volume right now. Please wait a few seconds and try again.',
  },
  G56: {
    httpStatus: 504,
    userMessage: 'Nova AI took longer than expected to respond. Please try again.',
  },
  G57: {
    httpStatus: 503,
    userMessage: 'Connection to Nova AI was interrupted. Please try again.',
  },
  G58: {
    httpStatus: 502,
    userMessage: 'Nova AI returned an incomplete response. Please try again.',
  },
};

export class NovaAiError extends Error {
  readonly code: NovaErrorCode;
  readonly httpStatus: number;

  constructor(code: NovaErrorCode, refLabel?: string) {
    const meta = CODE_METADATA[code];
    const ref = refLabel || code;
    super(`${meta.userMessage} (Ref: ${ref})`);
    this.name = 'NovaAiError';
    this.code = code;
    this.httpStatus = meta.httpStatus;
  }
}

function classifyHttpStatus(status: number, rawMessage: string): NovaErrorCode {
  if (status === 401 || status === 403) return 'G52';
  if (status === 429 || /quota|rate limit|resource exhausted/i.test(rawMessage)) return 'G54';
  if (status >= 500 || /high demand|overloaded|unavailable/i.test(rawMessage)) return 'G53';
  return 'G57';
}

function classifyException(err: unknown): { code: NovaErrorCode; detail: string } {
  if (err instanceof Error) {
    const isTimeout =
      err.name === 'TimeoutError' ||
      err.name === 'AbortError' ||
      /aborted|timeout|timed out/i.test(err.message);
    return {
      code: isTimeout ? 'G56' : 'G57',
      detail: err.message,
    };
  }
  return { code: 'G57', detail: 'Unknown network error' };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function formatSafeAiError(
  err: unknown,
  fallbackMessage = 'Unable to complete request right now.',
): { message: string; status: number } {
  if (err instanceof NovaAiError) {
    return { message: err.message, status: err.httpStatus };
  }
  if (err instanceof SyntaxError) {
    const safe = new NovaAiError('G58');
    return { message: safe.message, status: safe.httpStatus };
  }
  if (err instanceof Error) {
    if (/gemini|generativelanguage|models\//i.test(err.message)) {
      const safe = new NovaAiError('G57');
      return { message: safe.message, status: safe.httpStatus };
    }
    return { message: err.message || fallbackMessage, status: 500 };
  }
  return { message: fallbackMessage, status: 500 };
}

interface GenerateOptions {
  systemInstruction: string;
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  jsonSchema?: Record<string, unknown>;
  temperature?: number;
  maxOutputTokens?: number;
}

export async function callGemini({
  systemInstruction,
  contents,
  jsonSchema,
  temperature = 0.4,
  maxOutputTokens = 1000,
}: GenerateOptions): Promise<string> {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim().replace(/^["']|["']$/g, '');
  if (!apiKey) {
    console.error('[Nova AI Config Error] GEMINI_API_KEY is missing.');
    throw new NovaAiError('G51');
  }

  const generationConfig: Record<string, unknown> = {
    temperature,
    topP: 0.9,
    maxOutputTokens,
  };

  if (jsonSchema) {
    generationConfig.responseMimeType = 'application/json';
    generationConfig.responseSchema = jsonSchema;
  }

  const internalErrors: string[] = [];
  const encounteredCodes: NovaErrorCode[] = [];

  for (let i = 0; i < GEMINI_MODELS.length; i++) {
    const model = GEMINI_MODELS[i];
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents,
          generationConfig,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const text = data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || '')
          .join('')
          .trim();

        if (text) return text;
        internalErrors.push(`${model}: Empty candidate output`);
        encounteredCodes.push('G58');
      } else {
        const msg = data?.error?.message || `HTTP ${response.status}`;
        const code = classifyHttpStatus(response.status, msg);
        internalErrors.push(`${model} (${response.status}): ${msg}`);
        encounteredCodes.push(code);
        if (response.status === 401 || response.status === 403) break;
      }
    } catch (err) {
      const { code, detail } = classifyException(err);
      internalErrors.push(`${model}: ${detail}`);
      encounteredCodes.push(code);
    }

    if (i < GEMINI_MODELS.length - 1) {
      await sleep(RETRY_DELAY_MS);
    }
  }

  console.error('[Nova AI Upstream Failure]', internalErrors.join(' | '));

  const uniqueCodes = Array.from(new Set(encounteredCodes));
  const primaryOrder: NovaErrorCode[] = ['G52', 'G51', 'G53', 'G54', 'G56', 'G58', 'G57'];
  const primaryCode =
    primaryOrder.find((code) => uniqueCodes.includes(code)) || encounteredCodes[0] || 'G57';

  throw new NovaAiError(primaryCode, uniqueCodes.join('/'));
}
