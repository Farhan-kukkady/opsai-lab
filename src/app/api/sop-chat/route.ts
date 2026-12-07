import { NextRequest, NextResponse } from 'next/server';
import { callGemini, formatSafeAiError } from '@/lib/gemini';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const documentText = typeof body?.documentText === 'string' ? body.documentText.trim() : '';
    const documentTitle = typeof body?.documentTitle === 'string' ? body.documentTitle.trim() : 'Loaded Manual';
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];

    if (!documentText) {
      return NextResponse.json({ error: 'No manual or SOP text loaded.' }, { status: 400 });
    }

    const contents = rawMessages
      .filter(
        (m: { role?: string; text?: string }) =>
          m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim(),
      )
      .slice(-12)
      .map((m: { role: string; text: string }) => ({
        role: m.role === 'user' ? ('user' as const) : ('model' as const),
        parts: [{ text: m.text.trim().slice(0, 1500) }],
      }));

    const firstUser = contents.findIndex((c: { role: string }) => c.role === 'user');
    const cleanContents = firstUser === -1 ? [] : contents.slice(firstUser);

    if (cleanContents.length === 0) {
      return NextResponse.json({ error: 'Please ask a question.' }, { status: 400 });
    }

    const reply = await callGemini({
      systemInstruction: `You are a strict Technical & SOP Copilot for operations staff.
DOCUMENT TITLE: ${documentTitle}

STRICT GROUNDING RULES:
1. Answer ONLY using facts explicitly written in the PROVIDED DOCUMENT below.
2. Always cite the exact Section number/heading when giving an answer (e.g., "Per Section 2.2...").
3. If the answer is NOT in the document, DO NOT guess, extrapolate, or use outside knowledge. Reply exactly with:
   "Not covered in the loaded SOP — please escalate to your supervisor or QA lead."
4. Keep answers clear, direct, and step-by-step for floor operators.

PROVIDED DOCUMENT:
${documentText.slice(0, 12000)}`,
      contents: cleanContents,
      temperature: 0.1,
      maxOutputTokens: 600,
    });

    return NextResponse.json({ reply });
  } catch (err) {
    console.error('[/api/sop-chat Error]', err);
    const { message, status } = formatSafeAiError(err, 'Failed to query SOP.');
    return NextResponse.json({ error: message }, { status });
  }
}
