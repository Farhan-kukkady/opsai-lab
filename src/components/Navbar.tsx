'use client';

import React from 'react';
import {
  FileSpreadsheet,
  BarChart3,
  BookCheck,
  Users,
  Table2,
  Sparkles,
  LogOut,
  Database,
  Sun,
  Moon,
} from 'lucide-react';
import { isFirebaseConfigured } from '@/lib/firebase';
import { AppTheme } from '@/lib/useTheme';

export type ActiveTab = 'extractor' | 'analytics' | 'sop' | 'leads' | 'crm';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  userLabel: string;
  jobCount: number;
  leadCount: number;
  onSignOut: () => void;
  theme: AppTheme;
  onToggleTheme: () => void;
}

const TABS: Array<{
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'extractor', label: '1. Order Extractor', shortLabel: 'Extractor', icon: FileSpreadsheet },
  { id: 'analytics', label: '2. Ask Your Data', shortLabel: 'Analytics', icon: BarChart3 },
  { id: 'sop', label: '3. Manual Copilot', shortLabel: 'Manual AI', icon: BookCheck },
  { id: 'leads', label: '4. Lead Chatbot & CRM', shortLabel: 'Leads Chat', icon: Users },
  { id: 'crm', label: '5. CRM Hub (Tables)', shortLabel: 'CRM Hub', icon: Table2 },
];

export default function Navbar({
  activeTab,
  onSelectTab,
  userLabel,
  jobCount,
  leadCount,
  onSignOut,
  theme,
  onToggleTheme,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slatebg-950/90 backdrop-blur-xl border-b border-slate-200 dark:border-white/10 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-600/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 dark:text-white text-base tracking-tight">
                  OpsAI Lab
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    isFirebaseConfigured
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/30 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  <Database className="w-2.5 h-2.5" />
                  {isFirebaseConfigured ? 'Firebase Live' : 'Local Demo'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">
                Enterprise AI, MIS Automation &amp; Lead Capture Suite
              </p>
            </div>
          </div>

          {/* Right User Info & Theme Toggle */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-300 transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            <span className="text-xs text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 px-3 py-1.5 rounded-lg hidden sm:inline-block">
              {userLabel}
            </span>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 px-3 py-1.5 rounded-lg transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1.5 overflow-x-auto pb-3 -mx-1 px-1 scrollbar-none">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const badge =
              tab.id === 'extractor'
                ? jobCount
                : tab.id === 'leads' || tab.id === 'crm'
                  ? leadCount
                  : null;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all border ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-600 dark:bg-blue-600/20 dark:border-blue-500/50 dark:text-white shadow-sm'
                    : 'bg-slate-100/80 dark:bg-white/[0.03] border-slate-200 dark:border-white/5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/5'
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? 'text-white dark:text-cyan-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {badge !== null && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono ${
                      isActive
                        ? 'bg-white/20 text-white dark:bg-blue-500/30 dark:text-blue-200'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
