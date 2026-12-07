'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Database,
} from 'lucide-react';
import { ExtractedJobDraft, JobStatus, MisJob } from '@/lib/types';
import { SAMPLE_RFQS } from '@/lib/sampleData';
import { createJob, removeJob, seedSampleJobs, updateJobStatus } from '@/lib/store';

interface JobExtractorToolProps {
  userId: string;
  jobs: MisJob[];
}

const STATUSES: JobStatus[] = ['Pending', 'Prepress', 'In Production', 'Quality Check', 'Dispatched'];

export default function JobExtractorTool({ userId, jobs }: JobExtractorToolProps) {
  const [rawText, setRawText] = useState(SAMPLE_RFQS[0].text);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [draft, setDraft] = useState<ExtractedJobDraft | null>(null);

  const handleExtract = async () => {
    setError(null);
    setSavedNotice(null);
    setExtracting(true);
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: rawText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Extraction failed');
      setDraft(data.draft);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not extract order.');
    } finally {
      setExtracting(false);
    }
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      await createJob({
        userId,
        clientName: draft.clientName || 'Unknown Client',
        productType: draft.productType || 'Custom Packaging',
        substrate: draft.substrate || 'TBD',
        quantity: Number(draft.quantity) || 1000,
        colors: draft.colors || 'CMYK',
        finishes: draft.finishes || 'Standard',
        targetDeliveryDays: Number(draft.targetDeliveryDays) || 10,
        estimatedRevenueAed: Number(draft.estimatedRevenueAed) || 5000,
        wastePercent: 3.0,
        status: 'Pending',
        missingDetails: draft.missingDetails || [],
        notes: draft.notes || '',
        createdAt: Date.now(),
      });
      setDraft(null);
      setSavedNotice('Job saved to database & synced to MIS table!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save job.');
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setError(null);
    try {
      const count = await seedSampleJobs(userId);
      setSavedNotice(`Added ${count} sample MIS packaging jobs to your database!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to seed sample jobs.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Grid: Input & Editable Extracted Form */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Raw Inquiry Paste */}
        <div className="lg:col-span-5 glass-card p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-white">Messy Message &rarr; Order Converter</h2>
              <p className="text-xs text-slate-400 mt-1">
                Paste any client WhatsApp text or email RFQ. Gemini extracts structured specs into an editable MIS order.
              </p>
            </div>
          </div>

          {/* Sample buttons */}
          <div className="space-y-1.5">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Try a sample inquiry:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_RFQS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setRawText(sample.text)}
                  className="text-xs px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-blue-500/20 border border-white/10 hover:border-blue-500/40 text-slate-300 hover:text-white transition-colors"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste client email or WhatsApp inquiry..."
            className="w-full rounded-xl bg-slatebg-950 border border-white/10 focus:border-blue-500 focus:outline-none p-3.5 text-sm text-slate-100 placeholder-slate-500 leading-relaxed"
          />

          <button
            type="button"
            onClick={handleExtract}
            disabled={extracting || rawText.trim().length < 10}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all"
          >
            {extracting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Extracting Structured Specs...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Extract Order with Gemini AI
              </>
            )}
          </button>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {savedNotice && (
            <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{savedNotice}</span>
            </div>
          )}
        </div>

        {/* Right: Editable Human-in-the-Loop Preview */}
        <div className="lg:col-span-7 glass-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-white">Structured MIS Draft (Human Review)</h3>
              <p className="text-xs text-slate-400">
                Verify or edit AI-extracted fields before committing to Cloud Firestore.
              </p>
            </div>
          </div>

          {!draft ? (
            <div className="h-64 rounded-xl border border-dashed border-white/10 flex flex-col items-center justify-center text-center p-6 text-slate-400">
              <Sparkles className="w-8 h-8 text-blue-400/50 mb-3" />
              <p className="text-sm font-medium text-slate-300">No extracted draft yet</p>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                Click &ldquo;Extract Order with Gemini AI&rdquo; on the left to convert raw inquiry text into structured database fields.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSaveJob} className="space-y-4">
              {draft.missingDetails.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs">
                  <span className="font-semibold">AI Flagged Missing Info: </span>
                  {draft.missingDetails.join(' • ')}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-3.5">
                <label className="block">
                  <span className="text-xs text-slate-400 font-medium">Client Name</span>
                  <input
                    type="text"
                    value={draft.clientName}
                    onChange={(e) => setDraft({ ...draft, clientName: e.target.value })}
                    className="mt-1 w-full rounded-lg bg-slatebg-950 border border-white/10 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-400 font-medium">Product Type</span>
                  <input
                    type="text"
                    value={draft.productType}
                    onChange={(e) => setDraft({ ...draft, productType: e.target.value })}
                    className="mt-1 w-full rounded-lg bg-slatebg-950 border border-white/10 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-400 font-medium">Substrate / Material</span>
                  <input
                    type="text"
                    value={draft.substrate}
                    onChange={(e) => setDraft({ ...draft, substrate: e.target.value })}
                    className="mt-1 w-full rounded-lg bg-slatebg-950 border border-white/10 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-400 font-medium">Quantity</span>
                  <input
                    type="number"
                    value={draft.quantity}
                    onChange={(e) => setDraft({ ...draft, quantity: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg bg-slatebg-950 border border-white/10 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-400 font-medium">Colors</span>
                  <input
                    type="text"
                    value={draft.colors}
                    onChange={(e) => setDraft({ ...draft, colors: e.target.value })}
                    className="mt-1 w-full rounded-lg bg-slatebg-950 border border-white/10 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-400 font-medium">Finishes</span>
                  <input
                    type="text"
                    value={draft.finishes}
                    onChange={(e) => setDraft({ ...draft, finishes: e.target.value })}
                    className="mt-1 w-full rounded-lg bg-slatebg-950 border border-white/10 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-400 font-medium">Lead Time (Days)</span>
                  <input
                    type="number"
                    value={draft.targetDeliveryDays}
                    onChange={(e) =>
                      setDraft({ ...draft, targetDeliveryDays: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg bg-slatebg-950 border border-white/10 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-slate-400 font-medium">Est. Value (AED)</span>
                  <input
                    type="number"
                    value={draft.estimatedRevenueAed}
                    onChange={(e) =>
                      setDraft({ ...draft, estimatedRevenueAed: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg bg-slatebg-950 border border-white/10 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs text-slate-400 font-medium">AI Notes</span>
                <input
                  type="text"
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  className="mt-1 w-full rounded-lg bg-slatebg-950 border border-white/10 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                Save Job to Live Database
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Bottom: Live MIS Jobs Table */}
      <div className="glass-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-400" />
              Live MIS Jobs Table ({jobs.length})
            </h3>
            <p className="text-xs text-slate-400">
              Real-time database records — change status or delete directly. Used by Tool 2 for AI analytics.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-cyan-300 flex items-center gap-1.5 self-start sm:self-auto"
          >
            {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Seed 12 Sample MIS Jobs
          </button>
        </div>

        {jobs.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-white/10 rounded-xl text-slate-400 text-sm">
            No jobs saved yet. Extract one above or click <strong className="text-white">&ldquo;Seed 12 Sample MIS Jobs&rdquo;</strong> to test immediately!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/10 text-slate-400 text-xs uppercase">
                  <th className="pb-3 pr-4">Client &amp; Product</th>
                  <th className="pb-3 pr-4">Substrate</th>
                  <th className="pb-3 pr-4">Qty</th>
                  <th className="pb-3 pr-4">Est. AED</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-white">{job.clientName}</div>
                      <div className="text-xs text-slate-400">{job.productType}</div>
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{job.substrate}</td>
                    <td className="py-3 pr-4 font-mono text-slate-300">
                      {job.quantity.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 font-mono text-emerald-300">
                      {job.estimatedRevenueAed.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={job.status}
                        onChange={(e) => updateJobStatus(job.id, e.target.value as JobStatus)}
                        className="rounded-lg bg-slatebg-950 border border-white/15 px-2.5 py-1 text-xs text-white focus:border-blue-500 focus:outline-none"
                      >
                        {STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => removeJob(job.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        aria-label="Delete job"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
