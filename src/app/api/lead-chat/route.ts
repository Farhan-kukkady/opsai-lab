import { NextRequest, NextResponse } from 'next/server';
import { callGemini, formatSafeAiError } from '@/lib/gemini';

const SUMMARY_SCHEMA = {
  type: 'object',
  properties: {
    intentSummary: { type: 'string' },
    recommendedService: { type: 'string' },
    urgency: { type: 'string', enum: ['Low', 'Medium', 'High'] },
  },
  required: ['intentSummary', 'recommendedService', 'urgency'],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mode = body?.mode === 'summarize' ? 'summarize' : 'chat';
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];

    const contents = rawMessages
      .filter(
        (m: { role?: string; text?: string }) =>
          m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim(),
      )
      .slice(-14)
      .map((m: { role: string; text: string }) => ({
        role: m.role === 'user' ? ('user' as const) : ('model' as const),
        parts: [{ text: m.text.trim().slice(0, 1500) }],
      }));

    const firstUser = contents.findIndex((c: { role: string }) => c.role === 'user');
    const cleanContents = firstUser === -1 ? [] : contents.slice(firstUser);

    if (mode === 'summarize') {
      const transcriptText = cleanContents
        .map((c: { role: string; parts: Array<{ text: string }> }) => `${c.role.toUpperCase()}: ${c.parts[0].text}`)
        .join('\n');

      const rawSummary = await callGemini({
        systemInstruction:
          'Summarize the customer conversation into a crisp 1-2 sentence sales lead brief, identify their main requested product/service, and rate urgency.',
        contents: [
          {
            role: 'user',
            parts: [{ text: transcriptText || 'Visitor unlocked AI assistant without prior questions.' }],
          },
        ],
        jsonSchema: SUMMARY_SCHEMA,
        temperature: 0.2,
        maxOutputTokens: 300,
      });

      return NextResponse.json({ summary: JSON.parse(rawSummary) });
    }

    if (cleanContents.length === 0) {
      return NextResponse.json({ error: 'Please enter a message.' }, { status: 400 });
    }

    const reply = await callGemini({
      systemInstruction: `You are an intelligent B2B Solutions Consultant for a packaging, industrial color technology & digital operations company.
Goal: Answer the visitor's questions concisely and helpfully (2-3 crisp sentences), showcase deep expertise in packaging, print color accuracy (Delta-E, spectrophotometers, makeready waste reduction), custom quotes, and enterprise turnarounds, and ask helpful qualifying questions (quantities, timeline, material) to prepare them for a sales quote.
Keep replies natural, warm, and mobile-friendly.`,
      contents: cleanContents,
      temperature: 0.65,
      maxOutputTokens: 500,
    });

    return NextResponse.json({ reply });
  } catch (err) {
    console.error('[/api/lead-chat Error]', err);
    const { message, status } = formatSafeAiError(err, 'Failed to process chat.');
    return NextResponse.json({ error: message }, { status });
  }
}
