import { NextRequest, NextResponse } from 'next/server';
import { callGemini, formatSafeAiError } from '@/lib/gemini';
import { CapturedLead, MisJob } from '@/lib/types';

const CHART_SCHEMA = {
  type: 'object',
  properties: {
    chartType: {
      type: 'string',
      enum: ['bar', 'horizontalBar', 'line', 'area', 'doughnut', 'pie', 'polarArea', 'radar'],
    },
    title: { type: 'string' },
    subtitle: { type: 'string' },
    labels: { type: 'array', items: { type: 'string' } },
    datasets: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          values: { type: 'array', items: { type: 'number' } },
        },
        required: ['label', 'values'],
      },
    },
    insight: { type: 'string' },
    recommendedAction: { type: 'string' },
  },
  required: ['chartType', 'title', 'subtitle', 'labels', 'datasets', 'insight', 'recommendedAction'],
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const question = typeof body?.question === 'string' ? body.question.trim() : '';
    const jobs = Array.isArray(body?.jobs) ? (body.jobs as MisJob[]) : [];
    const leads = Array.isArray(body?.leads) ? (body.leads as CapturedLead[]) : [];

    if (!question) {
      return NextResponse.json({ error: 'Please enter an analytics question.' }, { status: 400 });
    }

    if (jobs.length === 0 && leads.length === 0) {
      return NextResponse.json(
        { error: 'No MIS jobs or CRM leads found in the database yet. Load sample jobs first!' },
        { status: 400 },
      );
    }

    const compactJobs = jobs.slice(0, 60).map((j) => ({
      client: j.clientName,
      product: j.productType,
      substrate: j.substrate,
      qty: j.quantity,
      status: j.status,
      revenueAed: j.estimatedRevenueAed,
      wastePct: j.wastePercent,
      leadDays: j.targetDeliveryDays,
    }));

    const compactLeads = leads.slice(0, 60).map((l) => ({
      name: l.name,
      company: l.company,
      source: l.sourceTool === 'Google Sign-In Auth' ? 'Google Login' : 'Chatbot Lead',
      status: l.status || 'New',
      intent: l.intentSummary,
    }));

    const rawJson = await callGemini({
      systemInstruction: `You are Nova AI, an Executive MIS & CRM Business Intelligence Engine.
Analyze the provided JSON datasets (MIS Jobs + CRM Leads) and answer the manager's question by returning accurate aggregated numbers for Chart.js.

CHART SELECTION RULES:
- "doughnut" or "pie": proportional breakdowns across <= 6 categories (e.g., jobs by status, leads by source/status).
- "horizontalBar": ranked comparisons or long category labels (e.g., Top Clients by Revenue, Waste % by Substrate).
- "bar": standard grouped or single-series category comparisons.
- "line" or "area": ordered sequences or trend progression across categories/jobs.
- "polarArea": radial magnitude comparison across categories.
- "radar": multi-metric comparison across categories when comparing 2+ datasets on a normalized or similar scale.

DATA ACCURACY RULES:
- Calculate sums, averages, or counts strictly from the provided JSON rows ONLY.
- Use 1 dataset normally, or 2 datasets when the user asks to compare two metrics (if units differ wildly like 50,000 qty vs 28,000 AED, scale or keep clear units in dataset label, e.g. "Qty (in 100s)" vs "Revenue (AED)" if useful, or exact raw numbers when appropriate).
- Every array inside datasets[i].values MUST have the EXACT same length as "labels" (2 to 12 items).
- Keep "insight" sharp (1-2 sentences) and provide one concrete "recommendedAction" for operations or sales.`,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `MANAGER QUESTION: ${question}\n\nMIS JOBS (${compactJobs.length} rows):\n${JSON.stringify(compactJobs)}\n\nCRM LEADS (${compactLeads.length} rows):\n${JSON.stringify(compactLeads)}`,
            },
          ],
        },
      ],
      jsonSchema: CHART_SCHEMA,
      temperature: 0.1,
      maxOutputTokens: 1100,
    });

    const parsed = JSON.parse(rawJson);
    const labels: string[] = Array.isArray(parsed?.labels) ? parsed.labels.map(String) : [];
    const rawDatasets: Array<{ label?: unknown; values?: unknown }> = Array.isArray(parsed?.datasets)
      ? parsed.datasets
      : [];

    const normalizedDatasets = rawDatasets.slice(0, 3).map((ds, idx) => {
      const vals = Array.isArray(ds?.values)
        ? ds.values.map((v) => (Number.isFinite(Number(v)) ? Number(v) : 0))
        : [];
      const aligned = labels.map((_, i) => vals[i] ?? 0);
      return {
        label: typeof ds?.label === 'string' && ds.label.trim() ? ds.label : `Metric ${idx + 1}`,
        values: aligned,
      };
    });

    return NextResponse.json({
      result: {
        chartType: parsed?.chartType || 'bar',
        title: parsed?.title || 'MIS Analytics',
        subtitle: parsed?.subtitle || '',
        labels,
        datasets: normalizedDatasets,
        insight: parsed?.insight || '',
        recommendedAction: parsed?.recommendedAction || '',
      },
    });
  } catch (err) {
    console.error('[/api/analyze Error]', err);
    const { message, status } = formatSafeAiError(err, 'Failed to analyze MIS data.');
    return NextResponse.json({ error: message }, { status });
  }
}
