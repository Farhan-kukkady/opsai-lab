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
} from 'lucide-react';
import { isFirebaseConfigured } from '@/lib/firebase';

export type ActiveTab = 'extractor' | 'analytics' | 'sop' | 'leads' | 'crm';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  userLabel: string;
  jobCount: number;
  leadCount: number;
  onSignOut: () => void;
}

const TABS: Array<{ id: ActiveTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }> = [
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
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-slatebg-950/90 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-600/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-base tracking-tight">OpsAI Lab</span>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                    isFirebaseConfigured
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                  }`}
                >
                  <Database className="w-2.5 h-2.5" />
                  {isFirebaseConfigured ? 'Firebase Live' : 'Local Demo'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Enterprise AI, MIS Automation &amp; Lead Capture Suite
              </p>
            </div>
          </div>

          {/* Right User Info */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-300 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg hidden sm:inline-block">
              {userLabel}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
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
                    ? 'bg-blue-600/20 border-blue-500/50 text-white shadow-sm'
                    : 'bg-white/[0.03] border-white/5 text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className="sm:hidden">{tab.shortLabel}</span>
                {badge !== null && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono ${
                      isActive ? 'bg-blue-500/30 text-blue-200' : 'bg-white/10 text-slate-300'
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
