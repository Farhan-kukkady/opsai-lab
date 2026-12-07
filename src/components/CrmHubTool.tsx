'use client';

import React, { useMemo, useState } from 'react';
import {
  Users,
  Database,
  Mail,
  Download,
  Trash2,
  Sparkles,
  Send,
  ExternalLink,
  X,
  ArrowRightCircle,
  Loader2,
  CheckCircle2,
  Search,
  DollarSign,
  AlertTriangle,
  MessageSquareText,
} from 'lucide-react';
import { CapturedLead, JobStatus, LeadStatus, MisJob } from '@/lib/types';
import { removeJob, removeLead, updateJobStatus, updateLeadStatus } from '@/lib/store';

interface CrmHubToolProps {
  leads: CapturedLead[];
  jobs: MisJob[];
  onConvertLeadToOrder: (lead: CapturedLead) => void;
}

const LEAD_STATUSES: LeadStatus[] = ['New', 'Contacted', 'Quoted', 'Won'];
const JOB_STATUSES: JobStatus[] = ['Pending', 'Prepress', 'In Production', 'Quality Check', 'Dispatched'];

function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>,
): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function CrmHubTool({ leads, jobs, onConvertLeadToOrder }: CrmHubToolProps) {
  const [sourceFilter, setSourceFilter] = useState<'all' | 'chatbot' | 'google'>('all');
  const [leadSearch, setLeadSearch] = useState('');
  const [jobSearch, setJobSearch] = useState('');

  // Chat History Viewer Modal state
  const [chatModalLead, setChatModalLead] = useState<CapturedLead | null>(null);

  // Email Composer Modal state
  const [emailModalLead, setEmailModalLead] = useState<CapturedLead | null>(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [draftingAi, setDraftingAi] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailStatusMsg, setEmailStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  const chatbotLeadCount = useMemo(
    () => leads.filter((l) => l.sourceTool !== 'Google Sign-In Auth').length,
    [leads],
  );
  const googleLeadCount = useMemo(
    () => leads.filter((l) => l.sourceTool === 'Google Sign-In Auth').length,
    [leads],
  );
  const totalPipelineAed = useMemo(
    () => jobs.reduce((sum, j) => sum + (Number(j.estimatedRevenueAed) || 0), 0),
    [jobs],
  );
  const avgWastePct = useMemo(() => {
    if (jobs.length === 0) return '0.0';
    const avg = jobs.reduce((sum, j) => sum + (Number(j.wastePercent) || 0), 0) / jobs.length;
    return avg.toFixed(1);
  }, [jobs]);

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      const isGoogle = l.sourceTool === 'Google Sign-In Auth';
      if (sourceFilter === 'google' && !isGoogle) return false;
      if (sourceFilter === 'chatbot' && isGoogle) return false;

      if (!leadSearch.trim()) return true;
      const q = leadSearch.toLowerCase();
      return (
        l.name.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.company.toLowerCase().includes(q) ||
        l.intentSummary.toLowerCase().includes(q)
      );
    });
  }, [leads, sourceFilter, leadSearch]);

  const filteredJobs = useMemo(() => {
    if (!jobSearch.trim()) return jobs;
    const q = jobSearch.toLowerCase();
    return jobs.filter(
      (j) =>
        j.clientName.toLowerCase().includes(q) ||
        j.productType.toLowerCase().includes(q) ||
        j.substrate.toLowerCase().includes(q) ||
        j.status.toLowerCase().includes(q),
    );
  }, [jobs, jobSearch]);

  const openEmailModal = (lead: CapturedLead) => {
    setEmailModalLead(lead);
    setEmailSubject(
      `Following up on your inquiry — ${lead.company || 'Packaging & Digital Solutions'}`,
    );
    setEmailBody(
      `Hi ${lead.name},\n\nThank you for connecting with us! We reviewed your interest (${lead.intentSummary}) and would love to prepare a custom proposal and timeline for you.\n\nCould you share any preferred delivery timelines or artwork specs so we can finalize the numbers?\n\nBest regards,\nOperations & Solutions Team`,
    );
    setEmailStatusMsg(null);
  };

  const handleDraftWithNova = async () => {
    if (!emailModalLead) return;
    setDraftingAi(true);
    setEmailStatusMsg(null);
    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'draft',
          name: emailModalLead.name,
          company: emailModalLead.company,
          intentSummary: emailModalLead.intentSummary,
          transcript: emailModalLead.transcript,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to draft email.');
      setEmailSubject(data.subject);
      setEmailBody(data.body);
    } catch (err) {
      setEmailStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Nova AI could not draft email.',
      });
    } finally {
      setDraftingAi(false);
    }
  };

  const handleDirectSend = async () => {
    if (!emailModalLead) return;
    setSendingEmail(true);
    setEmailStatusMsg(null);
    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'send',
          to: emailModalLead.email,
          subject: emailSubject,
          body: emailBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send via SMTP.');
      await updateLeadStatus(emailModalLead.id, 'Contacted');
      setEmailStatusMsg({
        type: 'ok',
        text: `Email sent directly to ${emailModalLead.email} & status marked Contacted!`,
      });
    } catch (err) {
      setEmailStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'SMTP send failed.',
      });
    } finally {
      setSendingEmail(false);
    }
  };

  const handleMailtoFallback = async () => {
    if (!emailModalLead) return;
    const href = `mailto:${encodeURIComponent(emailModalLead.email)}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
    window.open(href, '_blank');
    await updateLeadStatus(emailModalLead.id, 'Contacted');
    setEmailStatusMsg({
      type: 'ok',
      text: 'Opened in your mail app & lead status updated to Contacted!',
    });
  };

  const exportLeadsCsv = () => {
    downloadCsv(
      'opsai-leads.csv',
      ['Name', 'Email', 'Phone', 'Company', 'Source', 'Status', 'AI Intent Summary', 'Date'],
      filteredLeads.map((l) => [
        l.name,
        l.email,
        l.phone || '',
        l.company || '',
        l.sourceTool,
        l.status || 'New',
        l.intentSummary,
        new Date(l.createdAt).toLocaleString(),
      ]),
    );
  };

  const exportJobsCsv = () => {
    downloadCsv(
      'opsai-mis-jobs.csv',
      [
        'Client',
        'Product',
        'Substrate',
        'Quantity',
        'Colors',
        'Finishes',
        'Est. AED',
        'Waste %',
        'Lead Days',
        'Status',
      ],
      filteredJobs.map((j) => [
        j.clientName,
        j.productType,
        j.substrate,
        j.quantity,
        j.colors,
        j.finishes,
        j.estimatedRevenueAed,
        j.wastePercent,
        j.targetDeliveryDays,
        j.status,
      ]),
    );
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Leads</span>
            <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {leads.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            {chatbotLeadCount} Chatbot &bull; {googleLeadCount} Google Login
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>MIS Orders</span>
            <Database className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {jobs.length}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Live Cloud Firestore sync
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Pipeline Value</span>
            <DollarSign className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 mt-1">
            {totalPipelineAed.toLocaleString()} <span className="text-xs font-normal">AED</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Across all active orders
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Avg. Makeready Waste</span>
            <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {avgWastePct}%
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Target benchmark &le; 4.0%
          </div>
        </div>
      </div>

      {/* Unified Leads Table */}
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              All Captured Leads ({filteredLeads.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Combined table of leads from both the Soft-Gated Chatbot and Google Account Sign-Ins.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Source Filter Pills */}
            <div className="flex items-center bg-slate-100 dark:bg-slatebg-950 border border-slate-200 dark:border-white/10 rounded-xl p-1 text-xs">
              {(['all', 'chatbot', 'google'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSourceFilter(f)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                    sourceFilter === f
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {f === 'all' ? 'All' : f === 'chatbot' ? 'Chatbot' : 'Google Login'}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={leadSearch}
                onChange={(e) => setLeadSearch(e.target.value)}
                placeholder="Search leads..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slatebg-950 border border-slate-300 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none w-40 sm:w-48"
              />
            </div>

            <button
              type="button"
              onClick={exportLeadsCsv}
              disabled={filteredLeads.length === 0}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {filteredLeads.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-slate-300 dark:border-white/10 rounded-xl text-slate-500 dark:text-slate-400 text-sm">
            No matching leads yet. Try signing in with Google or unlocking the chatbot in Tab 4!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 text-xs uppercase">
                  <th className="pb-3 pr-4">Lead &amp; Email</th>
                  <th className="pb-3 pr-4">Source</th>
                  <th className="pb-3 pr-4">Intent &amp; Summary</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {filteredLeads.map((lead) => {
                  const isGoogle = lead.sourceTool === 'Google Sign-In Auth';
                  const msgCount = lead.chatMessages?.length || 0;
                  return (
                    <tr
                      key={lead.id}
                      className="hover:bg-slate-50 dark:hover:bg-white/[0.02] align-top"
                    >
                      <td className="py-3 pr-4">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {lead.name}
                        </div>
                        <div className="text-xs text-cyan-700 dark:text-cyan-300 font-mono">
                          {lead.email}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {lead.company || 'Visitor'} {lead.phone ? `• ${lead.phone}` : ''}
                        </div>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">
                        <span
                          className={`inline-block text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                            isGoogle
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                              : 'bg-blue-50 dark:bg-blue-500/15 border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-300'
                          }`}
                        >
                          {isGoogle ? 'Google Login' : 'Chatbot Lead'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 max-w-xs">
                        <div className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                          {lead.intentSummary}
                        </div>
                        {lead.transcript && (
                          <div className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                            Asked: {lead.transcript}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={lead.status || 'New'}
                          onChange={(e) => updateLeadStatus(lead.id, e.target.value as LeadStatus)}
                          className="rounded-lg bg-slate-50 dark:bg-slatebg-950 border border-slate-300 dark:border-white/15 px-2.5 py-1 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                        >
                          {LEAD_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEmailModal(lead)}
                            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-600/20 hover:bg-blue-600 border border-blue-200 dark:border-blue-500/40 text-blue-700 dark:text-blue-200 hover:text-white inline-flex items-center gap-1 transition-colors"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            Send Email
                          </button>

                          {!isGoogle && (
                            <>
                              <button
                                type="button"
                                onClick={() => setChatModalLead(lead)}
                                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/15 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 transition-colors"
                                title="View full chat transcript"
                              >
                                <MessageSquareText className="w-3.5 h-3.5" />
                                View Chat{msgCount > 0 ? ` (${msgCount})` : ''}
                              </button>

                              <button
                                type="button"
                                onClick={() => onConvertLeadToOrder(lead)}
                                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-cyan-50 dark:bg-white/5 hover:bg-cyan-600 dark:hover:bg-cyan-600/25 border border-cyan-200 dark:border-white/10 text-cyan-700 dark:text-cyan-300 hover:text-white inline-flex items-center gap-1 transition-colors"
                                title="Send to Tool 1 to create an MIS Order"
                              >
                                <ArrowRightCircle className="w-3.5 h-3.5" />
                                To Order
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            onClick={() => removeLead(lead.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                            aria-label="Delete lead"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Full MIS Orders Table */}
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
              All MIS Orders &amp; Jobs ({filteredJobs.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Complete operations database view with status tracking and CSV export.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={jobSearch}
                onChange={(e) => setJobSearch(e.target.value)}
                placeholder="Search orders..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slatebg-950 border border-slate-300 dark:border-white/10 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none w-40 sm:w-48"
              />
            </div>

            <button
              type="button"
              onClick={exportJobsCsv}
              disabled={filteredJobs.length === 0}
              className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-slate-300 dark:border-white/10 rounded-xl text-slate-500 dark:text-slate-400 text-sm">
            No orders found. Add orders in Tool 1!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 text-xs uppercase">
                  <th className="pb-3 pr-4">Client &amp; Product</th>
                  <th className="pb-3 pr-4">Specs</th>
                  <th className="pb-3 pr-4">Qty</th>
                  <th className="pb-3 pr-4">Est. AED</th>
                  <th className="pb-3 pr-4">Waste</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-white/[0.02]">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {job.clientName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {job.productType}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-700 dark:text-slate-300">
                      <div>{job.substrate}</div>
                      <div className="text-slate-500">
                        {job.colors} • {job.finishes}
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-700 dark:text-slate-300">
                      {job.quantity.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 font-mono text-emerald-700 dark:text-emerald-300">
                      {job.estimatedRevenueAed.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 font-mono text-amber-600 dark:text-amber-300">
                      {job.wastePercent}%
                    </td>
                    <td className="py-3 pr-4">
                      <select
                        value={job.status}
                        onChange={(e) => updateJobStatus(job.id, e.target.value as JobStatus)}
                        className="rounded-lg bg-slate-50 dark:bg-slatebg-950 border border-slate-300 dark:border-white/15 px-2.5 py-1 text-xs text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                      >
                        {JOB_STATUSES.map((st) => (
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
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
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

      {/* View Chat History Modal */}
      {chatModalLead && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setChatModalLead(null)}
        >
          <div
            className="w-full max-w-xl glass-card flex flex-col max-h-[85vh] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <MessageSquareText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Chat History — {chatModalLead.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <span className="font-mono text-cyan-700 dark:text-cyan-300">
                    {chatModalLead.email}
                  </span>{' '}
                  &bull; {new Date(chatModalLead.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChatModalLead(null)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 bg-blue-50 dark:bg-blue-500/10 border-b border-blue-200 dark:border-blue-500/20 text-xs text-slate-700 dark:text-slate-200">
              <span className="font-semibold text-blue-700 dark:text-blue-300">
                AI Intent Summary:{' '}
              </span>
              {chatModalLead.intentSummary}
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {Array.isArray(chatModalLead.chatMessages) &&
              chatModalLead.chatMessages.length > 0 ? (
                chatModalLead.chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-blue-600 text-white rounded-br-sm'
                          : 'bg-slate-100 dark:bg-slatebg-950 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 px-1">
                      {msg.role === 'user' ? chatModalLead.name : 'Nova AI'} &bull;{' '}
                      {new Date(msg.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))
              ) : (
                <div className="p-4 rounded-xl bg-slate-100 dark:bg-slatebg-950 border border-slate-200 dark:border-white/10 text-xs text-slate-700 dark:text-slate-300 space-y-1.5">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    Visitor Questions Recorded:
                  </div>
                  <p>{chatModalLead.transcript || 'No transcript recorded.'}</p>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-end gap-2 bg-slate-50 dark:bg-slatebg-950/60">
              <button
                type="button"
                onClick={() => {
                  const target = chatModalLead;
                  setChatModalLead(null);
                  openEmailModal(target);
                }}
                className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white inline-flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5" />
                Reply via Email
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = chatModalLead;
                  setChatModalLead(null);
                  onConvertLeadToOrder(target);
                }}
                className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white inline-flex items-center gap-1.5"
              >
                <ArrowRightCircle className="w-3.5 h-3.5" />
                Convert to Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Email Modal */}
      {emailModalLead && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEmailModalLead(null)}
        >
          <div
            className="w-full max-w-lg glass-card p-5 sm:p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  Send Follow-Up Email
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  To:{' '}
                  <span className="text-cyan-700 dark:text-cyan-300 font-mono">
                    {emailModalLead.email}
                  </span>{' '}
                  ({emailModalLead.name})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEmailModalLead(null)}
                className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Personalize from chat context:
              </span>
              <button
                type="button"
                onClick={handleDraftWithNova}
                disabled={draftingAi}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-600/20 hover:bg-blue-100 dark:hover:bg-blue-600/35 border border-blue-200 dark:border-blue-500/40 text-blue-700 dark:text-blue-300 inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {draftingAi ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                Draft Reply with Nova AI
              </button>
            </div>

            <div className="space-y-3">
              <label className="block">
                <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                  Subject
                </span>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="mt-1 w-full rounded-lg bg-slate-50 dark:bg-slatebg-950 border border-slate-300 dark:border-white/10 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                  Message
                </span>
                <textarea
                  rows={7}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="mt-1 w-full rounded-lg bg-slate-50 dark:bg-slatebg-950 border border-slate-300 dark:border-white/10 p-3 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none leading-relaxed"
                />
              </label>
            </div>

            {emailStatusMsg && (
              <div
                className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                  emailStatusMsg.type === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{emailStatusMsg.text}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleDirectSend}
                disabled={sendingEmail || !emailSubject.trim() || !emailBody.trim()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                {sendingEmail ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Send Directly (SMTP)
              </button>

              <button
                type="button"
                onClick={handleMailtoFallback}
                className="py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                Open in Mail App
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
