'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  ShieldCheck,
  Database,
  Cpu,
  ArrowRight,
  UserCheck,
  AlertTriangle,
  Sun,
  Moon,
} from 'lucide-react';
import { isFirebaseConfigured } from '@/lib/firebase';
import { AppTheme } from '@/lib/useTheme';

interface AuthGateProps {
  onGoogleLogin: () => Promise<void>;
  onGuestLogin: () => Promise<void>;
  theme: AppTheme;
  onToggleTheme: () => void;
}

export default function AuthGate({
  onGoogleLogin,
  onGuestLogin,
  theme,
  onToggleTheme,
}: AuthGateProps) {
  const [loading, setLoading] = useState<'google' | 'guest' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    setError(null);
    setLoading('google');
    try {
      await onGoogleLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setLoading(null);
    }
  };

  const handleGuest = async () => {
    setError(null);
    setLoading('guest');
    try {
      await onGuestLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Guest login failed.');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slatebg-950 flex flex-col justify-center px-4 py-10 relative overflow-hidden transition-colors duration-200">
      {/* Top-right Theme Toggle */}
      <button
        type="button"
        onClick={onToggleTheme}
        className="fixed top-4 right-4 z-20 w-10 h-10 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 shadow-sm flex items-center justify-center text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
      </button>

      {/* Subtle background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 dark:bg-blue-600/15 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
      </div>

      <div className="max-w-4xl w-full mx-auto relative z-10 grid lg:grid-cols-12 gap-8 items-center">
        {/* Left Pitch */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/25 text-blue-700 dark:text-blue-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Next.js + Firebase + Nova AI Suite
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
            OpsAI{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500 dark:from-blue-400 dark:to-cyan-300">
              Lab
            </span>
          </h1>

          <p className="text-slate-600 dark:text-slate-300 text-base sm:text-lg leading-relaxed">
            A live enterprise AI &amp; MIS operations workspace — turning messy inquiries into structured database orders, generating live charts from plain English, grounding staff chat in SOP manuals, and capturing website leads in real time.
          </p>

          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none">
              <Cpu className="w-5 h-5 text-blue-600 dark:text-blue-400 mb-2" />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Structured AI</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Strict JSON schemas &amp; human review
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none">
              <Database className="w-5 h-5 text-cyan-600 dark:text-cyan-400 mb-2" />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Firebase Live</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Auth + real-time Firestore sync
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 shadow-sm dark:shadow-none">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mb-2" />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Lead Engine</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Soft-gated chat &amp; live CRM inbox
              </div>
            </div>
          </div>
        </div>

        {/* Right Sign-In Card */}
        <div className="lg:col-span-5">
          <div className="glass-card p-6 sm:p-8 shadow-xl dark:shadow-2xl space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Launch Workspace</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Sign in with Google or jump straight in with 1-click Guest Demo Access.
              </p>
            </div>

            {!isFirebaseConfigured && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold block">Local Storage Fallback Active</span>
                  Firebase env vars are not set yet. Guest Demo works immediately with local browser persistence; add <code>.env.local</code> to switch to Cloud Firestore.
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs">
                {error}
              </div>
            )}

            <div className="space-y-3">
              {isFirebaseConfigured && (
                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={loading !== null}
                  className="w-full py-3 px-4 rounded-xl bg-white border border-slate-300 dark:border-transparent text-slate-900 font-semibold text-sm hover:bg-slate-50 dark:hover:bg-slate-100 transition-all flex items-center justify-center gap-2.5 shadow-sm disabled:opacity-60"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.02v3.14C3.05 21.21 7.21 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.03 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.02A11.98 11.98 0 0 0 0 11.68c0 1.93.46 3.76 1.02 5.5l4.01-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.63c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.1 15.3 0 12 0 7.21 0 3.05 2.79 1.02 6.82l4.01 3.14c.98-2.94 3.73-5.33 6.97-5.33Z"
                    />
                  </svg>
                  {loading === 'google' ? 'Connecting Google...' : 'Continue with Google'}
                </button>
              )}

              <button
                type="button"
                onClick={handleGuest}
                disabled={loading !== null}
                className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 disabled:opacity-60"
              >
                <UserCheck className="w-4 h-4" />
                {loading === 'guest'
                  ? 'Starting Guest Workspace...'
                  : 'Enter as Interviewer / Guest Demo'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] text-slate-500 text-center leading-relaxed">
              Protected by user-scoped Firestore Security Rules. Nova AI calls run exclusively on the server.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
