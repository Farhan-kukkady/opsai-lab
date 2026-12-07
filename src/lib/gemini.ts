const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'];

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
    throw new Error('GEMINI_API_KEY is not configured in environment variables.');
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

  const errors: string[] = [];

  for (const model of GEMINI_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(12_000),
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
        errors.push(`${model}: Empty candidate output`);
      } else {
        const msg = data?.error?.message || `HTTP ${response.status}`;
        errors.push(`${model} (${response.status}): ${msg}`);
        if (response.status === 401 || response.status === 403) break;
      }
    } catch (err) {
      errors.push(`${model}: ${err instanceof Error ? err.message : 'Network error'}`);
    }
  }

  throw new Error(errors.join(' | '));
}
