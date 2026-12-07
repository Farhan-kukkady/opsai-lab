import { NextRequest, NextResponse } from 'next/server';
import { callGemini } from '@/lib/gemini';

const EXTRACT_SCHEMA = {
  type: 'object',
  properties: {
    clientName: { type: 'string' },
    productType: { type: 'string' },
    substrate: { type: 'string' },
    quantity: { type: 'integer' },
    colors: { type: 'string' },
    finishes: { type: 'string' },
    targetDeliveryDays: { type: 'integer' },
    estimatedRevenueAed: { type: 'integer' },
    missingDetails: {
      type: 'array',
      items: { type: 'string' },
    },
    notes: { type: 'string' },
  },
  required: [
    'clientName',
    'productType',
    'substrate',
    'quantity',
    'colors',
    'finishes',
    'targetDeliveryDays',
    'estimatedRevenueAed',
    'missingDetails',
    'notes',
  ],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawText = typeof body?.text === 'string' ? body.text.trim() : '';

    if (rawText.length < 10) {
      return NextResponse.json(
        { error: 'Please paste a longer customer message or RFQ inquiry.' },
        { status: 400 },
      );
    }

    const rawJson = await callGemini({
      systemInstruction: `You are an Operations & Estimating AI for an industrial printing and packaging company.
Extract structured MIS job order fields from the unstructured customer inquiry.
Rules:
- Never fabricate missing technical details; list anything missing or ambiguous inside "missingDetails" (e.g., "Exact dimensions", "Artwork PDF", "Contact phone", "Delivery address").
- If quantity is not stated, set quantity to 1000 and add "Order quantity" to missingDetails.
- If targetDeliveryDays is not explicit, estimate a realistic integer (e.g. 7 for next week, 10 standard) and note it.
- Estimate a reasonable rough order value in AED for estimatedRevenueAed based on packaging complexity & quantity (for draft planning only).`,
      contents: [{ role: 'user', parts: [{ text: rawText.slice(0, 3000) }] }],
      jsonSchema: EXTRACT_SCHEMA,
      temperature: 0.15,
      maxOutputTokens: 700,
    });

    const parsed = JSON.parse(rawJson);
    return NextResponse.json({ draft: parsed });
  } catch (err) {
    console.error('[/api/extract Error]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to extract order.' },
      { status: 500 },
    );
  }
}
