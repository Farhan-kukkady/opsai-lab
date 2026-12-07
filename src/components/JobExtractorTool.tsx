'use client';

import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Database,
  RotateCcw,
} from 'lucide-react';
import { ExtractedJobDraft, JobStatus, MisJob } from '@/lib/types';
import { SAMPLE_RFQS } from '@/lib/sampleData';
import { createJobsBatch, removeJob, seedSampleJobs, updateJobStatus } from '@/lib/store';

interface JobExtractorToolProps {
  userId: string;
  jobs: MisJob[];
  prefillInquiry?: { text: string; key: number } | null;
}

const STATUSES: JobStatus[] = ['Pending', 'Prepress', 'In Production', 'Quality Check', 'Dispatched'];

function createEmptyDraft(): ExtractedJobDraft {
  return {
    clientName: '',
    productType: '',
    substrate: '',
    quantity: 1000,
    colors: '',
    finishes: '',
    targetDeliveryDays: 10,
    estimatedRevenueAed: 5000,
    missingDetails: [],
    notes: '',
  };
}

export default function JobExtractorTool({
  userId,
  jobs,
  prefillInquiry,
}: JobExtractorToolProps) {
  const [rawText, setRawText] = useState(SAMPLE_RFQS[0].text);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [items, setItems] = useState<ExtractedJobDraft[]>([createEmptyDraft()]);
  const [aiPopulated, setAiPopulated] = useState(false);

  useEffect(() => {
    if (prefillInquiry?.text) {
      setRawText(prefillInquiry.text);
      setSavedNotice(
        'Loaded lead conversation into Tool 1 — click "Auto-Fill CRM Form with Nova AI" to extract!',
      );
    }
  }, [prefillInquiry]);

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
      const extracted =
        Array.isArray(data.items) && data.items.length > 0
          ? (data.items as ExtractedJobDraft[])
          : [createEmptyDraft()];
      setItems(extracted);
      setAiPopulated(true);
      setSavedNotice(
        `Nova AI filled ${extracted.length} product ${extracted.length === 1 ? 'order' : 'orders'} in the CRM form — review or edit before saving.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not extract order.');
    } finally {
      setExtracting(false);
    }
  };

  const updateItemField = <K extends keyof ExtractedJobDraft>(
    index: number,
    field: K,
    value: ExtractedJobDraft[K],
  ) => {
    setItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    );
  };

  const addProductLine = () => {
    const sharedClient = items[0]?.clientName || '';
    setItems((prev) => [...prev, { ...createEmptyDraft(), clientName: sharedClient }]);
  };

  const removeProductLine = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const resetForm = () => {
    setItems([createEmptyDraft()]);
    setAiPopulated(false);
    setError(null);
    setSavedNotice(null);
  };

  const handleSaveJobs = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter(
      (item) => item.clientName.trim().length > 0 || item.productType.trim().length > 0,
    );
    if (validItems.length === 0) {
      setError('Please enter at least a Client Name or Product Type before saving.');
      return;
    }

    setSaving(true);
    setError(null);
    setSavedNotice(null);
    try {
      const now = Date.now();
      const payloads: Array<Omit<MisJob, 'id'>> = validItems.map((item, idx) => ({
        userId,
        clientName: item.clientName.trim() || 'Direct CRM Entry',
        productType: item.productType.trim() || 'Custom Packaging',
        substrate: item.substrate.trim() || 'TBD',
        quantity: Number(item.quantity) || 1000,
        colors: item.colors.trim() || 'CMYK',
        finishes: item.finishes.trim() || 'Standard',
        targetDeliveryDays: Number(item.targetDeliveryDays) || 10,
        estimatedRevenueAed: Number(item.estimatedRevenueAed) || 5000,
        wastePercent: 3.0,
        status: 'Pending',
        missingDetails: item.missingDetails || [],
        notes: item.notes.trim(),
        createdAt: now - idx,
      }));

      const savedCount = await createJobsBatch(payloads);
      setItems([createEmptyDraft()]);
      setAiPopulated(false);
      setSavedNotice(
        `Saved ${savedCount} ${savedCount === 1 ? 'order' : 'orders'} to your live MIS CRM table!`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save order.');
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

  const inputClass =
    'mt-1 w-full rounded-lg bg-white dark:bg-slatebg-900 border border-slate-300 dark:border-white/10 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:border-blue-500 focus:outline-none';

  return (
    <div className="space-y-6">
      {/* Top Grid: AI Intake Left + Always-Open CRM Form Right */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Raw Inquiry Paste */}
        <div className="lg:col-span-5 glass-card p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Nova AI &rarr; CRM Order Intake
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Paste any messy client email or WhatsApp text (including multi-product inquiries). Nova AI splits each product straight into the CRM form.
            </p>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
              Try a sample inquiry:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_RFQS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setRawText(sample.text)}
                  className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-500/20 border border-slate-200 dark:border-white/10 hover:border-blue-300 dark:hover:border-blue-500/40 text-slate-700 dark:text-slate-300 hover:text-blue-700 dark:hover:text-white transition-colors"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={7}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Paste client email or WhatsApp inquiry..."
            className="w-full rounded-xl bg-slate-50 dark:bg-slatebg-950 border border-slate-300 dark:border-white/10 focus:border-blue-500 focus:outline-none p-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 leading-relaxed"
          />

          <button
            type="button"
            onClick={handleExtract}
            disabled={extracting || rawText.trim().length < 10}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-sm"
          >
            {extracting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Auto-Filling CRM with Nova AI...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Auto-Fill CRM Form with Nova AI
              </>
            )}
          </button>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {savedNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-200 text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{savedNotice}</span>
            </div>
          )}
        </div>

        {/* Right: Always-Visible CRM Order Form */}
        <div className="lg:col-span-7 glass-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  MIS / CRM Order Entry Form
                </h3>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    aiPopulated
                      ? 'bg-cyan-50 dark:bg-cyan-500/15 border-cyan-200 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-300'
                      : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {aiPopulated ? `Nova AI Filled (${items.length})` : 'Manual / Ready'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Type manually anytime or auto-fill with Nova AI — add multiple product lines per inquiry.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={addProductLine}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-500/20 border border-slate-200 dark:border-white/10 text-blue-700 dark:text-cyan-300 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Product
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>
          </div>

          <form onSubmit={handleSaveJobs} className="space-y-5">
            {items.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-50/90 dark:bg-slatebg-950/70 border border-slate-200 dark:border-white/10 space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                    Product Line #{idx + 1}
                  </span>
                  {items.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeProductLine(idx)}
                      className="text-xs text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                {item.missingDetails.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-amber-800 dark:text-amber-200 text-xs">
                    <span className="font-semibold">Nova AI Flagged Missing Info: </span>
                    {item.missingDetails.join(' • ')}
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Client Name *
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. Mirage Scents LLC"
                      value={item.clientName}
                      onChange={(e) => updateItemField(idx, 'clientName', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Product Type *
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. Perfume Folding Cartons"
                      value={item.productType}
                      onChange={(e) => updateItemField(idx, 'productType', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Substrate / Material
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. 350gsm FBB"
                      value={item.substrate}
                      onChange={(e) => updateItemField(idx, 'substrate', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Quantity
                    </span>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateItemField(idx, 'quantity', Number(e.target.value))}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Colors
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. 4C CMYK + Pantone Gold"
                      value={item.colors}
                      onChange={(e) => updateItemField(idx, 'colors', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Finishes
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. Matte Lam + Spot UV"
                      value={item.finishes}
                      onChange={(e) => updateItemField(idx, 'finishes', e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Lead Time (Days)
                    </span>
                    <input
                      type="number"
                      value={item.targetDeliveryDays}
                      onChange={(e) =>
                        updateItemField(idx, 'targetDeliveryDays', Number(e.target.value))
                      }
                      className={inputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Est. Value (AED)
                    </span>
                    <input
                      type="number"
                      value={item.estimatedRevenueAed}
                      onChange={(e) =>
                        updateItemField(idx, 'estimatedRevenueAed', Number(e.target.value))
                      }
                      className={inputClass}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                    Order Notes
                  </span>
                  <input
                    type="text"
                    placeholder="Delivery instructions or prepress notes..."
                    value={item.notes}
                    onChange={(e) => updateItemField(idx, 'notes', e.target.value)}
                    className={inputClass}
                  />
                </label>
              </div>
            ))}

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
              {items.length > 1
                ? `Save All ${items.length} Orders to Live CRM`
                : 'Save Order to Live CRM'}
            </button>
          </form>
        </div>
      </div>

      {/* Bottom: Live MIS Jobs Table (Seed button shown ONLY when jobs.length === 0) */}
      <div className="glass-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              Live MIS Jobs Table ({jobs.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Real-time database records — change status or delete directly. Used by Tool 2 for Nova AI analytics.
            </p>
          </div>
          {jobs.length === 0 && (
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1.5 self-start sm:self-auto"
            >
              {seeding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              Load 12 Sample MIS Jobs
            </button>
          )}
        </div>

        {jobs.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-slate-300 dark:border-white/10 rounded-xl text-slate-500 dark:text-slate-400 text-sm">
            No jobs saved yet. Enter one manually, auto-fill with Nova AI above, or click <strong className="text-slate-900 dark:text-white">&ldquo;Load 12 Sample MIS Jobs&rdquo;</strong>!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 text-xs uppercase">
                  <th className="pb-3 pr-4">Client &amp; Product</th>
                  <th className="pb-3 pr-4">Substrate</th>
                  <th className="pb-3 pr-4">Qty</th>
                  <th className="pb-3 pr-4">Est. AED</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {job.clientName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {job.productType}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-700 dark:text-slate-300">{job.substrate}</td>
                    <td className="py-3 pr-4 font-mono text-slate-700 dark:text-slate-300">
                      {job.quantity.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 font-mono text-emerald-700 dark:text-emerald-300">
                      {job.estimatedRevenueAed.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={job.status}
                        onChange={(e) => updateJobStatus(job.id, e.target.value as JobStatus)}
                        className="rounded-lg bg-slate-50 dark:bg-slatebg-950 border border-slate-300 dark:border-white/15 px-2.5 py-1 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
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
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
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
