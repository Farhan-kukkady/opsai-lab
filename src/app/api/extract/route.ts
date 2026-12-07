import { NextRequest, NextResponse } from 'next/server';
import { callGemini, formatSafeAiError } from '@/lib/gemini';

const EXTRACT_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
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
      },
    },
  },
  required: ['items'],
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
      systemInstruction: `You are Nova AI, an Operations & Estimating assistant for an industrial printing and packaging company.
Extract structured MIS job order line-items from the unstructured customer inquiry.
Rules:
- If the inquiry mentions MULTIPLE distinct products (for example: perfume boxes AND paper shopping bags, or cartons AND leaflets), return a separate object in "items" for EACH product line with the shared clientName and that product's specific specs/quantity.
- If the inquiry is for a single product, return an array of 1 item inside "items".
- Never fabricate missing technical details; list anything missing or ambiguous inside "missingDetails" (e.g., "Exact dimensions", "Artwork PDF", "Contact phone", "Delivery address").
- If quantity is not stated for an item, set quantity to 1000 and add "Order quantity" to missingDetails.
- If targetDeliveryDays is not explicit, estimate a realistic integer (e.g., 7 for next week, 10 standard) and note it.
- Estimate a reasonable rough order value in AED for estimatedRevenueAed per product item based on complexity & quantity.`,
      contents: [{ role: 'user', parts: [{ text: rawText.slice(0, 3500) }] }],
      jsonSchema: EXTRACT_SCHEMA,
      temperature: 0.15,
      maxOutputTokens: 1200,
    });

    const parsed = JSON.parse(rawJson);
    const items = Array.isArray(parsed?.items) ? parsed.items : [];
    return NextResponse.json({ items });
  } catch (err) {
    console.error('[/api/extract Error]', err);
    const { message, status } = formatSafeAiError(err, 'Failed to extract order.');
    return NextResponse.json({ error: message }, { status });
  }
}
