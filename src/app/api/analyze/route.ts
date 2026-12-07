import { NextRequest, NextResponse } from 'next/server';
import { callGemini } from '@/lib/gemini';
import { MisJob } from '@/lib/types';

const CHART_SCHEMA = {
  type: 'object',
  properties: {
    chartType: { type: 'string', enum: ['bar', 'line', 'doughnut'] },
    title: { type: 'string' },
    subtitle: { type: 'string' },
    labels: { type: 'array', items: { type: 'string' } },
    datasetLabel: { type: 'string' },
    values: { type: 'array', items: { type: 'number' } },
    insight: { type: 'string' },
  },
  required: ['chartType', 'title', 'subtitle', 'labels', 'datasetLabel', 'values', 'insight'],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    const jobs = Array.isArray(body?.jobs) ? (body.jobs as MisJob[]) : [];

    if (!question) {
      return NextResponse.json({ error: 'Please enter an analytics question.' }, { status: 400 });
    }

    if (jobs.length === 0) {
      return NextResponse.json(
        { error: 'No MIS jobs found in the database yet. Seed sample jobs first!' },
        { status: 400 },
      );
    }

    const compactRows = jobs.slice(0, 50).map((j) => ({
      client: j.clientName,
      product: j.productType,
      substrate: j.substrate,
      qty: j.quantity,
      status: j.status,
      revenueAed: j.estimatedRevenueAed,
      wastePct: j.wastePercent,
      leadDays: j.targetDeliveryDays,
    }));

    const rawJson = await callGemini({
      systemInstruction: `You are an MIS Business Intelligence Engine.
Analyze the provided JSON list of packaging/print jobs and answer the manager's question by generating exact aggregated data for a Chart.js chart.
Rules:
- Calculate sums, averages, or counts accurately from the provided rows ONLY.
- Pick the best chartType: "doughnut" for status/share breakdowns (<=6 categories), "bar" for comparisons across substrates/clients, "line" for ordered trends.
- Ensure "labels" and "values" arrays have the EXACT same length (between 2 and 12 items).
- Keep "insight" concise (2 sentences max) highlighting the biggest operational takeaway.`,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `MANAGER QUESTION: ${question}\n\nMIS JOBS DATA:\n${JSON.stringify(compactRows)}`,
            },
          ],
        },
      ],
      jsonSchema: CHART_SCHEMA,
      temperature: 0.1,
      maxOutputTokens: 900,
    });

    const parsed = JSON.parse(rawJson);
    return NextResponse.json({ result: parsed });
  } catch (err) {
    console.error('[/api/analyze Error]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to analyze MIS data.' },
      { status: 500 },
    );
  }
}
