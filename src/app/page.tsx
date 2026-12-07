'use client';

import React, { useEffect, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '@/lib/firebase';
import { CapturedLead, MisJob } from '@/lib/types';
import { ensureGoogleAuthLead, subscribeJobs, subscribeLeads } from '@/lib/store';
import { useTheme } from '@/lib/useTheme';
import AuthGate from '@/components/AuthGate';
import Navbar, { ActiveTab } from '@/components/Navbar';
import JobExtractorTool from '@/components/JobExtractorTool';
import AnalyticsTool from '@/components/AnalyticsTool';
import SopCopilotTool from '@/components/SopCopilotTool';
import LeadStudioTool from '@/components/LeadStudioTool';
import CrmHubTool from '@/components/CrmHubTool';

interface ActiveSession {
  uid: string;
  label: string;
}

export default function HomePage() {
  const { theme, toggleTheme } = useTheme();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('extractor');
  const [jobs, setJobs] = useState<MisJob[]>([]);
  const [leads, setLeads] = useState<CapturedLead[]>([]);
  const [prefillInquiry, setPrefillInquiry] = useState<{ text: string; key: number } | null>(null);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (user: User | null) => {
        if (user) {
          setSession({
            uid: user.uid,
            label: user.isAnonymous
              ? 'Guest Demo User'
              : user.displayName || user.email || 'Signed-in User',
          });
          if (!user.isAnonymous && user.email) {
            void ensureGoogleAuthLead({
              userId: user.uid,
              name: user.displayName || 'Google User',
              email: user.email,
            }).catch((err) => console.warn('[Google Lead Capture]', err));
          }
        } else {
          setSession(null);
        }
        setAuthLoading(false);
      });
      return () => unsubscribe();
    }

    const savedLocalUid =
      typeof window !== 'undefined' ? sessionStorage.getItem('opsai_local_uid') : null;
    if (savedLocalUid) {
      setSession({ uid: savedLocalUid, label: 'Local Demo User' });
    }
    setAuthLoading(false);
  }, []);

  useEffect(() => {
    if (!session) {
      setJobs([]);
      setLeads([]);
      return;
    }

    const unsubJobs = subscribeJobs(session.uid, setJobs);
    const unsubLeads = subscribeLeads(session.uid, setLeads);

    return () => {
      unsubJobs();
      unsubLeads();
    };
  }, [session]);

  const handleGoogleLogin = async () => {
    if (!auth || !googleProvider) {
      throw new Error('Firebase Auth is not configured.');
    }
    await signInWithPopup(auth, googleProvider);
  };

  const handleGuestLogin = async () => {
    if (isFirebaseConfigured && auth) {
      await signInAnonymously(auth);
      return;
    }

    const uid = 'local_guest_demo';
    sessionStorage.setItem('opsai_local_uid', uid);
    setSession({ uid, label: 'Local Demo User' });
  };

  const handleSignOut = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    } else {
      sessionStorage.removeItem('opsai_local_uid');
      setSession(null);
    }
  };

  const handleConvertLeadToOrder = (lead: CapturedLead) => {
    const text = `Client: ${lead.name} (${lead.company || 'Website Lead'}, Email: ${lead.email}${lead.phone ? `, Phone: ${lead.phone}` : ''})\nInquiry Details: ${lead.transcript || lead.intentSummary}`;
    setPrefillInquiry({ text, key: Date.now() });
    setActiveTab('extractor');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slatebg-950 flex items-center justify-center text-slate-500 dark:text-slate-400 text-sm">
        Initializing OpsAI Lab workspace...
      </div>
    );
  }

  if (!session) {
    return (
      <AuthGate
        onGoogleLogin={handleGoogleLogin}
        onGuestLogin={handleGuestLogin}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slatebg-950 flex flex-col transition-colors duration-200">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        userLabel={session.label}
        jobCount={jobs.length}
        leadCount={leads.length}
        onSignOut={handleSignOut}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'extractor' && (
          <JobExtractorTool
            userId={session.uid}
            jobs={jobs}
            prefillInquiry={prefillInquiry}
          />
        )}
        {activeTab === 'analytics' && (
          <AnalyticsTool userId={session.uid} jobs={jobs} leads={leads} theme={theme} />
        )}
        {activeTab === 'sop' && <SopCopilotTool userId={session.uid} />}
        {activeTab === 'leads' && (
          <LeadStudioTool userId={session.uid} leads={leads} />
        )}
        {activeTab === 'crm' && (
          <CrmHubTool
            leads={leads}
            jobs={jobs}
            onConvertLeadToOrder={handleConvertLeadToOrder}
          />
        )}
      </main>
    </div>
  );
}
