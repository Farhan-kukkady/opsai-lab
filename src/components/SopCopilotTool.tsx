'use client';

import React, { useEffect, useState } from 'react';
import { BookCheck, Send, Loader2, RotateCcw, ShieldAlert } from 'lucide-react';
import { SAMPLE_SOPS } from '@/lib/sampleData';
import { ChatTurn } from '@/lib/types';
import { saveSopChat, subscribeSopChat } from '@/lib/store';

interface SopCopilotToolProps {
  userId: string;
}

export default function SopCopilotTool({ userId }: SopCopilotToolProps) {
  const [selectedSopId, setSelectedSopId] = useState(SAMPLE_SOPS[0].id);
  const [customTitle, setCustomTitle] = useState('Custom SOP Manual');
  const [documentText, setDocumentText] = useState(SAMPLE_SOPS[0].content);
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const activeDocTitle =
    SAMPLE_SOPS.find((s) => s.id === selectedSopId)?.title || customTitle;

  useEffect(() => {
    const unsubscribe = subscribeSopChat(userId, selectedSopId, (stored) => {
      setMessages(stored);
    });
    return () => unsubscribe();
  }, [userId, selectedSopId]);

  const handleSelectSop = (id: string) => {
    setSelectedSopId(id);
    const found = SAMPLE_SOPS.find((s) => s.id === id);
    if (found) {
      setDocumentText(found.content);
    }
  };

  const handleSend = async (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q || loading) return;

    const nextUser: ChatTurn = { role: 'user', text: q, timestamp: Date.now() };
    const nextHistory = [...messages, nextUser];
    setMessages(nextHistory);
    if (!promptText) setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/sop-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentTitle: activeDocTitle,
          documentText,
          messages: nextHistory,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'SOP chat failed.');

      const botTurn: ChatTurn = {
        role: 'assistant',
        text: data.reply,
        timestamp: Date.now(),
      };
      const finalHistory = [...nextHistory, botTurn];
      setMessages(finalHistory);
      await saveSopChat(userId, selectedSopId, activeDocTitle, finalHistory);
    } catch (err) {
      const errTurn: ChatTurn = {
        role: 'assistant',
        text: err instanceof Error ? err.message : 'Connection error.',
        timestamp: Date.now(),
      };
      setMessages([...nextHistory, errTurn]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setMessages([]);
    await saveSopChat(userId, selectedSopId, activeDocTitle, []);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Left: Document Source */}
      <div className="lg:col-span-5 glass-card p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Grounded Manual Copilot
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Answers strictly from the loaded SOP with section citations. Refuses to guess if info is missing.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SAMPLE_SOPS.map((sop) => (
            <button
              key={sop.id}
              type="button"
              onClick={() => handleSelectSop(sop.id)}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                selectedSopId === sop.id
                  ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-200 font-semibold'
                  : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {sop.category}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setSelectedSopId('custom');
              setCustomTitle('Custom Pasted SOP');
              setDocumentText('');
            }}
            className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${
              selectedSopId === 'custom'
                ? 'bg-blue-50 dark:bg-blue-500/20 border-blue-300 dark:border-blue-500/40 text-blue-700 dark:text-blue-200 font-semibold'
                : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            + Custom Paste
          </button>
        </div>

        <textarea
          rows={13}
          value={documentText}
          onChange={(e) => setDocumentText(e.target.value)}
          placeholder="Paste any company SOP, policy, or technical specification here..."
          className="w-full rounded-xl bg-slate-50 dark:bg-slatebg-950 border border-slate-300 dark:border-white/10 focus:border-emerald-500 focus:outline-none p-3.5 text-xs text-slate-800 dark:text-slate-200 font-mono leading-relaxed"
        />

        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 text-emerald-800 dark:text-emerald-200 text-xs flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <span>
            Try asking an out-of-scope question (e.g., &ldquo;What is the price of gold?&rdquo;) to verify zero-hallucination escalation!
          </span>
        </div>
      </div>

      {/* Right: Grounded Chat */}
      <div className="lg:col-span-7 glass-card flex flex-col h-[580px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-xs sm:max-w-md">
              {activeDocTitle}
            </h3>
            <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
              Chat history auto-saved per user in database
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-300 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {messages.length === 0 && (
            <div className="space-y-3 py-6 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Ask any procedural question grounded in this SOP:
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  'What is the Delta-E target for luxury packaging?',
                  'What should I do if makeready waste exceeds 5%?',
                  'What barcode grade is needed for pharma accounts?',
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSend(q)}
                    className="text-xs px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-emerald-50 dark:hover:bg-emerald-500/15 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, idx) => (
            <div
              key={idx}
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

          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-100 dark:bg-slatebg-950 border border-slate-200 dark:border-white/10 rounded-2xl px-4 py-3 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
                Checking loaded SOP sections...
              </div>
            </div>
          )}
        </div>

        <div className="p-3 sm:p-4 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slatebg-950/60 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask a technical or SOP question..."
            className="flex-1 rounded-xl bg-white dark:bg-slatebg-950 border border-slate-300 dark:border-white/10 focus:border-emerald-500 focus:outline-none px-3.5 py-2.5 text-base sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
          />
          <button
            type="button"
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white flex items-center justify-center"
            aria-label="Send SOP question"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
