'use client';

import React, { useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { BarChart3, Sparkles, Loader2, AlertCircle, Plus } from 'lucide-react';
import { ChartAnalysisResult, MisJob } from '@/lib/types';
import { seedSampleJobs } from '@/lib/store';
import { AppTheme } from '@/lib/useTheme';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
);

interface AnalyticsToolProps {
  userId: string;
  jobs: MisJob[];
  theme: AppTheme;
}

const SAMPLE_QUESTIONS = [
  'Show total estimated revenue (AED) by job status',
  'Which substrate has the highest average makeready waste %?',
  'Compare order quantity across substrates',
  'Show number of jobs per status',
];

const PALETTE = [
  'rgba(59, 130, 246, 0.85)',
  'rgba(6, 182, 212, 0.85)',
  'rgba(16, 185, 129, 0.85)',
  'rgba(245, 158, 11, 0.85)',
  'rgba(168, 85, 247, 0.85)',
  'rgba(244, 63, 94, 0.85)',
];

export default function AnalyticsTool({ userId, jobs, theme }: AnalyticsToolProps) {
  const [question, setQuestion] = useState(SAMPLE_QUESTIONS[0]);
  const [loading, setLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ChartAnalysisResult | null>(null);

  const isDark = theme === 'dark';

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
        body: JSON.stringify({ question: queryText, jobs }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');
      setResult(data.result);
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

  const chartData = result
    ? {
        labels: result.labels,
        datasets: [
          {
            label: result.datasetLabel,
            data: result.values,
            backgroundColor:
              result.chartType === 'doughnut'
                ? result.labels.map((_, i) => PALETTE[i % PALETTE.length])
                : 'rgba(37, 99, 235, 0.8)',
            borderColor:
              result.chartType === 'doughnut'
                ? isDark
                  ? 'rgba(10, 15, 30, 1)'
                  : '#ffffff'
                : 'rgba(6, 182, 212, 1)',
            borderWidth: 2,
            borderRadius: result.chartType === 'bar' ? 8 : 0,
            tension: 0.35,
          },
        ],
      }
    : null;

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: { color: isDark ? '#cbd5e1' : '#334155', font: { size: 12 } },
      },
    },
    scales:
      result?.chartType === 'doughnut'
        ? undefined
        : {
            x: {
              ticks: { color: isDark ? '#94a3b8' : '#475569' },
              grid: { color: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)' },
            },
            y: {
              ticks: { color: isDark ? '#94a3b8' : '#475569' },
              grid: { color: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)' },
            },
          },
  };

  return (
    <div className="space-y-6">
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              &ldquo;Ask Your Data&rdquo; — Natural-Language MIS Charts
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Ask any question across your{' '}
              <strong className="text-slate-900 dark:text-slate-200">{jobs.length} live MIS jobs</strong>. Nova AI selects the best Chart.js visualization and computes exact aggregates.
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
              disabled={loading || jobs.length === 0}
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
            placeholder="Ask a question about your jobs, revenue, substrates, or waste..."
            className="flex-1 rounded-xl bg-slate-50 dark:bg-slatebg-950 border border-slate-300 dark:border-white/10 focus:border-blue-500 focus:outline-none px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
          />
          <button
            type="button"
            onClick={() => runAnalysis()}
            disabled={loading || jobs.length === 0}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2"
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

      {/* Chart Output */}
      <div className="glass-card p-5 sm:p-6">
        {!result || !chartData ? (
          <div className="h-80 rounded-xl border border-dashed border-slate-300 dark:border-white/10 flex flex-col items-center justify-center text-center p-6 text-slate-500 dark:text-slate-400">
            <BarChart3 className="w-9 h-9 text-cyan-600/50 dark:text-cyan-400/50 mb-3" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Ready to analyze your live database
            </p>
            <p className="text-xs text-slate-500 max-w-md mt-1">
              Click any sample question above (or type your own) and Nova AI will render the optimal chart automatically.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {result.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{result.subtitle}</p>
              </div>
              <span className="text-[11px] uppercase font-mono px-2.5 py-1 rounded-full bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-300 self-start">
                AI Selected: {result.chartType} chart
              </span>
            </div>

            <div className="h-72 sm:h-80 w-full">
              {result.chartType === 'bar' && <Bar data={chartData} options={commonOptions} />}
              {result.chartType === 'line' && <Line data={chartData} options={commonOptions} />}
              {result.chartType === 'doughnut' && (
                <Doughnut data={chartData} options={commonOptions} />
              )}
            </div>

            <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/25 text-slate-700 dark:text-slate-200 text-sm">
              <span className="font-semibold text-blue-700 dark:text-blue-300">Executive Insight: </span>
              {result.insight}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
