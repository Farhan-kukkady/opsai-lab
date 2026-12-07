'use client';

import React, { useState } from 'react';
import {
  Users,
  Send,
  Lock,
  Sparkles,
  Loader2,
  Trash2,
  CheckCircle2,
  Mail,
  Phone,
  Building2,
} from 'lucide-react';
import { CapturedLead, ChatTurn } from '@/lib/types';
import { createLead, removeLead, updateLeadChat } from '@/lib/store';

interface LeadStudioToolProps {
  userId: string;
  leads: CapturedLead[];
}

const FREE_TURNS_BEFORE_GATE = 2;

export default function LeadStudioTool({ userId, leads }: LeadStudioToolProps) {
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: 'Hi! Ask me anything about packaging production, Delta-E color control, timelines, or custom quotes. (Try 2 free questions to see the live lead capture gate trigger!)',
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [capturedLeadId, setCapturedLeadId] = useState<string | null>(null);

  // Lead Gate Form
  const [leadName, setLeadName] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadCompany, setLeadCompany] = useState('');
  const [savingLead, setSavingLead] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSavedBanner, setLeadSavedBanner] = useState(false);

  const userTurnCount = messages.filter((m) => m.role === 'user').length;
  const isGateTriggered = !isUnlocked && userTurnCount >= FREE_TURNS_BEFORE_GATE;

  const handleSend = async (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q || loading || isGateTriggered) return;

    const nextUser: ChatTurn = { role: 'user', text: q, timestamp: Date.now() };
    const nextHistory = [...messages, nextUser];
    setMessages(nextHistory);
    if (!promptText) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/lead-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'chat', messages: nextHistory }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reply.');

      const botTurn: ChatTurn = {
        role: 'assistant',
        text: data.reply,
        timestamp: Date.now(),
      };
      const fullHistory = [...nextHistory, botTurn];
      setMessages(fullHistory);

      // Keep Firestore lead chatMessages synced live after unlocking
      if (isUnlocked && capturedLeadId) {
        void updateLeadChat(capturedLeadId, fullHistory);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Connection hiccup.',
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleUnlockLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadError(null);
    if (!leadName.trim() || !leadEmail.trim()) {
      setLeadError('Please enter your Name and Email to unlock.');
      return;
    }

    setSavingLead(true);
    try {
      // Summarize conversation intent via Nova AI before saving lead
      let intentSummary = 'Requested packaging & operations consultation.';
      try {
        const sumRes = await fetch('/api/lead-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'summarize', messages }),
        });
        const sumData = await sumRes.json();
        if (sumRes.ok && sumData?.summary?.intentSummary) {
          intentSummary = `${sumData.summary.intentSummary} (${sumData.summary.recommendedService} • Urgency: ${sumData.summary.urgency})`;
        }
      } catch {
        // Non-blocking fallback summary
      }

      const transcript = messages
        .filter((m) => m.role === 'user')
        .map((m) => m.text)
        .join(' | ');

      const newLeadId = await createLead({
        userId,
        name: leadName.trim(),
        email: leadEmail.trim(),
        phone: leadPhone.trim(),
        company: leadCompany.trim() || 'Direct Website Visitor',
        intentSummary,
        sourceTool: 'Soft-Gated Lead Chatbot',
        transcript,
        chatMessages: messages,
        status: 'New',
        createdAt: Date.now(),
      });

      setCapturedLeadId(newLeadId);
      setIsUnlocked(true);
      setLeadSavedBanner(true);
      setLeadName('');
      setLeadEmail('');
      setLeadPhone('');
      setLeadCompany('');
    } catch (err) {
      setLeadError(err instanceof Error ? err.message : 'Could not save lead.');
    } finally {
      setSavingLead(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Left: Soft-Gated Visitor Chatbot */}
      <div className="lg:col-span-6 glass-card flex flex-col h-[600px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Website Visitor AI Chatbot (Soft Lead Gate)
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {isUnlocked
                ? 'Unlocked! Full chat history is synced live to Firestore.'
                : `Free preview messages remaining: ${Math.max(0, FREE_TURNS_BEFORE_GATE - userTurnCount)}`}
            </p>
          </div>
          {isUnlocked && (
            <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
              Lead Captured
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-sm'
                    : 'bg-slate-100 dark:bg-slatebg-950 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 rounded-bl-sm'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {messages.length === 1 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[
                'How do you reduce makeready ink & paper waste?',
                'I need 30,000 cosmetic boxes in Dubai — how fast can you deliver?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="text-left text-xs px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-500/20 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-100 dark:bg-slatebg-950 border border-slate-200 dark:border-white/10 rounded-2xl px-4 py-2.5 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 dark:text-blue-400" />
                Thinking...
              </div>
            </div>
          )}

          {/* Progressive Lead Gate Card */}
          {isGateTriggered && (
            <form
              onSubmit={handleUnlockLead}
              className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-600/20 dark:to-cyan-600/10 border border-blue-200 dark:border-blue-500/40 space-y-3"
            >
              <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-sm">
                <Lock className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                Unlock Unlimited Chat &amp; Save Custom Quote
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Drop your contact info below. Nova AI will automatically summarize your chat and save the full conversation to the live CRM!
              </p>

              {leadError && (
                <p className="text-xs text-rose-600 dark:text-rose-300">{leadError}</p>
              )}

              <div className="grid sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="Your Name *"
                  className="rounded-lg bg-white dark:bg-slatebg-950 border border-slate-300 dark:border-white/15 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={leadEmail}
                  onChange={(e) => setLeadEmail(e.target.value)}
                  placeholder="Work Email *"
                  className="rounded-lg bg-white dark:bg-slatebg-950 border border-slate-300 dark:border-white/15 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={leadCompany}
                  onChange={(e) => setLeadCompany(e.target.value)}
                  placeholder="Company (optional)"
                  className="rounded-lg bg-white dark:bg-slatebg-950 border border-slate-300 dark:border-white/15 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="tel"
                  value={leadPhone}
                  onChange={(e) => setLeadPhone(e.target.value)}
                  placeholder="WhatsApp / Phone (optional)"
                  className="rounded-lg bg-white dark:bg-slatebg-950 border border-slate-300 dark:border-white/15 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingLead}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2"
              >
                {savingLead ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Summarizing Intent &amp; Saving Lead...
                  </>
                ) : (
                  'Unlock Unlimited Chat →'
                )}
              </button>
            </form>
          )}
        </div>

        <div className="p-3 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slatebg-950/60 flex gap-2">
          <input
            type="text"
            value={input}
            disabled={isGateTriggered}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={
              isGateTriggered
                ? 'Enter your email above to unlock unlimited chat...'
                : 'Ask a packaging or quote question...'
            }
            className="flex-1 rounded-xl bg-white dark:bg-slatebg-950 border border-slate-300 dark:border-white/10 focus:border-blue-500 focus:outline-none px-3.5 py-2.5 text-base sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 disabled:opacity-50"
          />
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim() || loading || isGateTriggered}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white flex items-center justify-center"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Right: Live Captured Leads CRM Inbox */}
      <div className="lg:col-span-6 glass-card p-5 sm:p-6 flex flex-col h-[600px]">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Live Captured Leads Inbox ({leads.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Updates in real time when visitors unlock the chatbot — with AI-summarized buying intent.
            </p>
          </div>
        </div>

        {leadSavedBanner && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>New lead captured &amp; full chat saved to your live database!</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {leads.length === 0 ? (
            <div className="h-full rounded-xl border border-dashed border-slate-300 dark:border-white/10 flex flex-col items-center justify-center text-center p-6 text-slate-500 dark:text-slate-400">
              <Users className="w-8 h-8 text-emerald-600/40 dark:text-emerald-400/40 mb-3" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No leads captured yet
              </p>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                Send 2 questions in the chatbot on the left to trigger the soft lead gate, submit a test email, and watch it land here live!
              </p>
            </div>
          ) : (
            leads.map((lead) => (
              <div
                key={lead.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slatebg-950/90 border border-slate-200 dark:border-white/10 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-sm">
                      {lead.name}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span className="inline-flex items-center gap-1 text-cyan-700 dark:text-cyan-300">
                        <Mail className="w-3 h-3" />
                        {lead.email}
                      </span>
                      {lead.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {lead.phone}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3 h-3" />
                        {lead.company}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLead(lead.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                    aria-label="Delete lead"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 text-xs text-slate-700 dark:text-slate-200">
                  <span className="font-semibold text-blue-700 dark:text-blue-300">
                    AI Intent Summary:{' '}
                  </span>
                  {lead.intentSummary}
                </div>

                {lead.transcript && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                    <span className="font-semibold">Asked: </span>
                    {lead.transcript}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
