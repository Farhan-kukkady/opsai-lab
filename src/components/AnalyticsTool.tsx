'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Filler,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line, Doughnut, Pie, PolarArea, Radar } from 'react-chartjs-2';
import {
  BarChart3,
  Sparkles,
  Loader2,
  AlertCircle,
  Plus,
  Download,
  Pin,
  Table2,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  CapturedLead,
  ChartAnalysisResult,
  MisJob,
  SupportedChartType,
} from '@/lib/types';
import { seedSampleJobs } from '@/lib/store';
import { AppTheme } from '@/lib/useTheme';

ChartJS.register(
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Filler,
  Title,
  Tooltip,
  Legend,
);

interface AnalyticsToolProps {
  userId: string;
  jobs: MisJob[];
  leads: CapturedLead[];
  theme: AppTheme;
}

interface PinnedChart {
  id: string;
  result: ChartAnalysisResult;
  activeType: SupportedChartType;
}

const CHART_SWITCHER: Array<{ id: SupportedChartType; label: string }> = [
  { id: 'bar', label: 'Bar' },
  { id: 'horizontalBar', label: 'Horizontal' },
  { id: 'line', label: 'Line' },
  { id: 'area', label: 'Area' },
  { id: 'doughnut', label: 'Doughnut' },
  { id: 'pie', label: 'Pie' },
  { id: 'polarArea', label: 'Polar' },
  { id: 'radar', label: 'Radar' },
];

const SAMPLE_QUESTIONS = [
  'Compare total revenue (AED) vs order count by job status',
  'Which substrate has the highest average makeready waste %?',
  'Show Top 5 clients ranked by estimated value (AED)',
  'Compare order quantity across substrates',
  'Show CRM leads breakdown by source and status',
];

const SERIES_COLORS = [
  { bg: 'rgba(37, 99, 235, 0.78)', border: 'rgba(59, 130, 246, 1)', fill: 'rgba(37, 99, 235, 0.22)' },
  { bg: 'rgba(6, 182, 212, 0.78)', border: 'rgba(34, 211, 238, 1)', fill: 'rgba(6, 182, 212, 0.22)' },
  { bg: 'rgba(16, 185, 129, 0.78)', border: 'rgba(52, 211, 153, 1)', fill: 'rgba(16, 185, 129, 0.22)' },
];

const SLICE_PALETTE = [
  'rgba(59, 130, 246, 0.85)',
  'rgba(6, 182, 212, 0.85)',
  'rgba(16, 185, 129, 0.85)',
  'rgba(245, 158, 11, 0.85)',
  'rgba(168, 85, 247, 0.85)',
  'rgba(244, 63, 94, 0.85)',
  'rgba(99, 102, 241, 0.85)',
  'rgba(20, 184, 166, 0.85)',
];

function ChartRenderer({
  result,
  chartType,
  isDark,
}: {
  result: ChartAnalysisResult;
  chartType: SupportedChartType;
  isDark: boolean;
}) {
  const isCircular = chartType === 'doughnut' || chartType === 'pie' || chartType === 'polarArea';
  const isRadial = chartType === 'polarArea' || chartType === 'radar';
  const isHorizontal = chartType === 'horizontalBar';
  const isArea = chartType === 'area';

  const tickColor = isDark ? '#94a3b8' : '#475569';
  const gridColor = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.08)';
  const legendColor = isDark ? '#cbd5e1' : '#334155';
  const surfaceBorder = isDark ? '#0a0f1e' : '#ffffff';

  const data = {
    labels: result.labels,
    datasets: result.datasets.map((ds, idx) => {
      const c = SERIES_COLORS[idx % SERIES_COLORS.length];
      return {
        label: ds.label,
        data: ds.values,
        backgroundColor: isCircular
          ? result.labels.map((_, i) => SLICE_PALETTE[i % SLICE_PALETTE.length])
          : isArea || chartType === 'radar'
            ? c.fill
            : c.bg,
        borderColor: isCircular ? surfaceBorder : c.border,
        borderWidth: 2,
        borderRadius: chartType === 'bar' || chartType === 'horizontalBar' ? 6 : 0,
        fill: isArea || chartType === 'radar',
        tension: 0.35,
      };
    }),
  };

  if (chartType === 'doughnut') {
    return (
      <Doughnut
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: legendColor, font: { size: 12 } } } },
        }}
      />
    );
  }

  if (chartType === 'pie') {
    return (
      <Pie
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: legendColor, font: { size: 12 } } } },
        }}
      />
    );
  }

  if (chartType === 'polarArea') {
    return (
      <PolarArea
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: legendColor, font: { size: 12 } } } },
          scales: {
            r: {
              ticks: { color: tickColor, backdropColor: 'transparent' },
              grid: { color: gridColor },
            },
          },
        }}
      />
    );
  }

  if (chartType === 'radar') {
    return (
      <Radar
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: legendColor, font: { size: 12 } } } },
          scales: isRadial
            ? {
                r: {
                  pointLabels: { color: legendColor, font: { size: 11 } },
                  ticks: { color: tickColor, backdropColor: 'transparent' },
                  grid: { color: gridColor },
                  angleLines: { color: gridColor },
                },
              }
            : undefined,
        }}
      />
    );
  }

  if (chartType === 'line' || chartType === 'area') {
    return (
      <Line
        data={data}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { labels: { color: legendColor, font: { size: 12 } } } },
          scales: {
            x: { ticks: { color: tickColor }, grid: { color: gridColor } },
            y: { ticks: { color: tickColor }, grid: { color: gridColor } },
          },
        }}
      />
    );
  }

  return (
    <Bar
      data={data}
      options={{
        indexAxis: isHorizontal ? ('y' as const) : ('x' as const),
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { labels: { color: legendColor, font: { size: 12 } } } },
        scales: {
          x: { ticks: { color: tickColor }, grid: { color: gridColor } },
          y: { ticks: { color: tickColor }, grid: { color: gridColor } },
        },
      }}
    />
  );
}

export default function AnalyticsTool({
  userId,
  jobs,
  leads,
  theme,
}: AnalyticsToolProps) {
  const [question, setQuestion] = useState(SAMPLE_QUESTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ChartAnalysisResult | null>(null);
  const [activeChartType, setActiveChartType] = useState<SupportedChartType>('bar');
  const [showDataTable, setShowDataTable] = useState(false);
  const [pinnedCharts, setPinnedCharts] = useState<PinnedChart[]>([]);

  const aiChartWrapperRef = useRef<HTMLDivElement>(null);
  const isDark = theme === 'dark';

  // Instant Live Overview Metrics & Baseline Charts (zero AI wait)
  const overviewStats = useMemo(() => {
    const totalRevenue = jobs.reduce((s, j) => s + (Number(j.estimatedRevenueAed) || 0), 0);
    const totalUnits = jobs.reduce((s, j) => s + (Number(j.quantity) || 0), 0);
    const avgLeadDays =
      jobs.length > 0
        ? (jobs.reduce((s, j) => s + (Number(j.targetDeliveryDays) || 0), 0) / jobs.length).toFixed(
            1,
          )
        : '0.0';
    const avgWaste =
      jobs.length > 0
        ? (jobs.reduce((s, j) => s + (Number(j.wastePercent) || 0), 0) / jobs.length).toFixed(1)
        : '0.0';

    // Revenue by Stage Doughnut
    const statusMap = new Map<string, number>();
    for (const j of jobs) {
      statusMap.set(j.status, (statusMap.get(j.status) || 0) + (Number(j.estimatedRevenueAed) || 0));
    }
    const statusResult: ChartAnalysisResult = {
      chartType: 'doughnut',
      title: 'Revenue by Stage (AED)',
      subtitle: 'Live Firestore distribution',
      labels: Array.from(statusMap.keys()),
      datasets: [{ label: 'Revenue (AED)', values: Array.from(statusMap.values()) }],
      insight: '',
    };

    // Waste % by Substrate Horizontal Bar
    const wasteMap = new Map<string, { sum: number; count: number }>();
    for (const j of jobs) {
      const prev = wasteMap.get(j.substrate) || { sum: 0, count: 0 };
      wasteMap.set(j.substrate, { sum: prev.sum + (Number(j.wastePercent) || 0), count: prev.count + 1 });
    }
    const substrateLabels = Array.from(wasteMap.keys());
    const substrateValues = substrateLabels.map((k) => {
      const entry = wasteMap.get(k)!;
      return Number((entry.sum / entry.count).toFixed(2));
    });
    const wasteResult: ChartAnalysisResult = {
      chartType: 'horizontalBar',
      title: 'Avg. Makeready Waste % by Substrate',
      subtitle: 'Benchmark target ≤ 4.0%',
      labels: substrateLabels,
      datasets: [{ label: 'Avg. Waste %', values: substrateValues }],
      insight: '',
    };

    return { totalRevenue, totalUnits, avgLeadDays, avgWaste, statusResult, wasteResult };
  }, [jobs]);

  const runAnalysis = async (q?: string) => {
    const queryText = (q ?? question).trim();
    if (!queryText) return;
    setQuestion(queryText);
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: queryText, jobs, leads }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');
      const parsed = data.result as ChartAnalysisResult;
      setResult(parsed);
      setActiveChartType(parsed.chartType);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to analyze data.');
    } finally {
      setLoading(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setError(null);
    try {
      await seedSampleJobs(userId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to seed jobs.');
    } finally {
      setSeeding(false);
    }
  };

  const handleDownloadPng = () => {
    const canvas = aiChartWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(result?.title || 'opsai-chart').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
    a.click();
  };

  const handlePinChart = () => {
    if (!result) return;
    setPinnedCharts((prev) => [
      { id: `${Date.now()}`, result, activeType: activeChartType },
      ...prev.slice(0, 5),
    ]);
  };

  const hasData = jobs.length > 0 || leads.length > 0;

  return (
    <div className="space-y-6">
      {/* Section 1: Instant Live BI Dashboard (when jobs exist) */}
      {jobs.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Live Revenue Pipeline</div>
              <div className="text-xl sm:text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">
                {overviewStats.totalRevenue.toLocaleString()} <span className="text-xs">AED</span>
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Units Ordered</div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {overviewStats.totalUnits.toLocaleString()}
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Avg. Lead Time</div>
              <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {overviewStats.avgLeadDays} <span className="text-xs font-normal text-slate-500">days</span>
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Avg. Makeready Waste</div>
              <div className="text-xl sm:text-2xl font-bold text-amber-600 dark:text-amber-300 mt-1">
                {overviewStats.avgWaste}%
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="glass-card p-5">
              <div className="mb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  {overviewStats.statusResult.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {overviewStats.statusResult.subtitle}
                </p>
              </div>
              <div className="h-56">
                <ChartRenderer
                  result={overviewStats.statusResult}
                  chartType="doughnut"
                  isDark={isDark}
                />
              </div>
            </div>

            <div className="glass-card p-5">
              <div className="mb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  {overviewStats.wasteResult.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {overviewStats.wasteResult.subtitle}
                </p>
              </div>
              <div className="h-56">
                <ChartRenderer
                  result={overviewStats.wasteResult}
                  chartType="horizontalBar"
                  isDark={isDark}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Section 2: Nova AI Custom Query Studio */}
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Nova AI Chart Studio (Orders + Leads)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Ask any question across your{' '}
              <strong className="text-slate-900 dark:text-slate-200">{jobs.length} MIS jobs</strong>{' '}
              and{' '}
              <strong className="text-slate-900 dark:text-slate-200">{leads.length} CRM leads</strong>
              . Switch across 8 Chart.js formats, audit raw values, export PNG, or pin charts.
            </p>
          </div>
          {jobs.length === 0 && (
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5 self-start"
            >
              {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Load 12 Sample Jobs First
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => runAnalysis(q)}
              disabled={loading || !hasData}
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-500/20 border border-slate-200 dark:border-white/10 hover:border-blue-300 dark:hover:border-blue-500/40 text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-white transition-colors disabled:opacity-40"
            >
              {q}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && runAnalysis()}
            placeholder="Ask a question across your jobs, substrates, waste, revenue, or leads..."
            className="flex-1 rounded-xl bg-slate-50 dark:bg-slatebg-950 border border-slate-300 dark:border-white/10 focus:border-blue-500 focus:outline-none px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
          />
          <button
            type="button"
            onClick={() => runAnalysis()}
            disabled={loading || !hasData}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Generate Chart
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Section 3: Interactive AI Chart Output */}
      <div className="glass-card p-5 sm:p-6">
        {!result ? (
          <div className="h-72 rounded-xl border border-dashed border-slate-300 dark:border-white/10 flex flex-col items-center justify-center text-center p-6 text-slate-500 dark:text-slate-400">
            <BarChart3 className="w-9 h-9 text-cyan-600/50 dark:text-cyan-400/50 mb-3" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Ask a custom question to build your AI visualization
            </p>
            <p className="text-xs text-slate-500 max-w-md mt-1">
              Supports 8 Chart.js formats (Bar, Horizontal, Line, Area, Doughnut, Pie, Polar, Radar) and multi-metric comparisons.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Title + Actions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {result.title}
                  </h3>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-300">
                    AI Recommended: {result.chartType}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {result.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowDataTable((v) => !v)}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                >
                  <Table2 className="w-3.5 h-3.5" />
                  {showDataTable ? 'Hide Data' : 'View Data'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  PNG
                </button>
                <button
                  type="button"
                  onClick={handlePinChart}
                  className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white inline-flex items-center gap-1.5"
                >
                  <Pin className="w-3.5 h-3.5" />
                  Pin to Report
                </button>
              </div>
            </div>

            {/* 8-Type Chart Switcher Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1 font-medium">
                Visualization:
              </span>
              {CHART_SWITCHER.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveChartType(item.id)}
                  className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                    activeChartType === item.id
                      ? 'bg-blue-600 border-blue-600 text-white font-semibold'
                      : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Active Chart */}
            <div ref={aiChartWrapperRef} className="h-72 sm:h-80 w-full">
              <ChartRenderer result={result} chartType={activeChartType} isDark={isDark} />
            </div>

            {/* Optional Audit Data Breakdown Table */}
            {showDataTable && (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10 p-3 bg-slate-50 dark:bg-slatebg-950/60">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 uppercase">
                      <th className="pb-2 pr-4">Category</th>
                      {result.datasets.map((ds, i) => (
                        <th key={i} className="pb-2 pr-4">
                          {ds.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 dark:divide-white/5">
                    {result.labels.map((label, idx) => (
                      <tr key={idx}>
                        <td className="py-2 pr-4 font-medium text-slate-900 dark:text-white">
                          {label}
                        </td>
                        {result.datasets.map((ds, dIdx) => (
                          <td
                            key={dIdx}
                            className="py-2 pr-4 font-mono text-slate-700 dark:text-slate-300"
                          >
                            {(ds.values[idx] ?? 0).toLocaleString()}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Insight + Recommended Action */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/25 text-slate-700 dark:text-slate-200 text-xs sm:text-sm">
                <span className="font-semibold text-blue-700 dark:text-blue-300 block mb-1">
                  Executive Insight
                </span>
                {result.insight}
              </div>
              {result.recommendedAction && (
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-slate-700 dark:text-slate-200 text-xs sm:text-sm">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300 block mb-1">
                    Recommended Next Action
                  </span>
                  {result.recommendedAction}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Section 4: Pinned Executive Report Grid */}
      {pinnedCharts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Pin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Pinned Executive Report ({pinnedCharts.length})
            </h3>
            <button
              type="button"
              onClick={() => setPinnedCharts([])}
              className="text-xs text-slate-500 hover:text-rose-600 dark:hover:text-rose-400"
            >
              Clear All
            </button>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {pinnedCharts.map((pinned) => (
              <div key={pinned.id} className="glass-card p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {pinned.result.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {pinned.result.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setPinnedCharts((prev) => prev.filter((c) => c.id !== pinned.id))
                    }
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                    aria-label="Unpin chart"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="h-56">
                  <ChartRenderer
                    result={pinned.result}
                    chartType={pinned.activeType}
                    isDark={isDark}
                  />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {pinned.result.insight}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
