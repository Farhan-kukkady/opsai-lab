import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { CapturedLead, ChatTurn, JobStatus, LeadStatus, MisJob } from './types';
import { createSeedJobs } from './sampleData';

const LOCAL_JOBS_KEY = 'opsai_demo_jobs_v1';
const LOCAL_LEADS_KEY = 'opsai_demo_leads_v1';
const LOCAL_CHATS_KEY = 'opsai_demo_chats_v1';

const listeners = new Set<() => void>();
function notifyLocal(): void {
  listeners.forEach((fn) => fn());
}

function readLocal<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function writeLocal<T>(key: string, items: T[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(items));
  notifyLocal();
}

// ── JOBS (Tool 1 & Tool 2) ────────────────────────────────────────────────────

export function subscribeJobs(
  _userId: string,
  onData: (jobs: MisJob[]) => void,
  onError?: (err: Error) => void,
): () => void {
  if (isFirebaseConfigured && db) {
    // Shared workspace: load all MIS jobs regardless of which visitor/session created them
    const q = collection(db, 'jobs');
    return onSnapshot(
      q,
      (snap) => {
        const list: MisJob[] = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<MisJob, 'id'>) }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        onData(list);
      },
      (err) => {
        console.error('[Firestore Jobs Error]', err);
        onError?.(err);
      },
    );
  }

  const emit = () => {
    const all = readLocal<MisJob>(LOCAL_JOBS_KEY);
    onData([...all].sort((a, b) => b.createdAt - a.createdAt));
  };
  emit();
  listeners.add(emit);
  return () => listeners.delete(emit);
}

export async function createJob(job: Omit<MisJob, 'id'>): Promise<string> {
  if (isFirebaseConfigured && db) {
    const ref = await addDoc(collection(db, 'jobs'), job);
    return ref.id;
  }

  const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const all = readLocal<MisJob>(LOCAL_JOBS_KEY);
  writeLocal(LOCAL_JOBS_KEY, [{ id, ...job }, ...all]);
  return id;
}

export async function createJobsBatch(jobs: Array<Omit<MisJob, 'id'>>): Promise<number> {
  if (jobs.length === 0) return 0;

  if (isFirebaseConfigured && db) {
    const batch = writeBatch(db);
    for (const item of jobs) {
      const ref = doc(collection(db, 'jobs'));
      batch.set(ref, item);
    }
    await batch.commit();
    return jobs.length;
  }

  const all = readLocal<MisJob>(LOCAL_JOBS_KEY);
  const created: MisJob[] = jobs.map((item, idx) => ({
    id: `job_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    ...item,
  }));
  writeLocal(LOCAL_JOBS_KEY, [...created, ...all]);
  return created.length;
}

export async function updateJobStatus(jobId: string, status: JobStatus): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'jobs', jobId), { status });
    return;
  }

  const all = readLocal<MisJob>(LOCAL_JOBS_KEY);
  writeLocal(
    LOCAL_JOBS_KEY,
    all.map((j) => (j.id === jobId ? { ...j, status } : j)),
  );
}

export async function removeJob(jobId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'jobs', jobId));
    return;
  }

  const all = readLocal<MisJob>(LOCAL_JOBS_KEY);
  writeLocal(
    LOCAL_JOBS_KEY,
    all.filter((j) => j.id !== jobId),
  );
}

export async function seedSampleJobs(userId: string): Promise<number> {
  const sample = createSeedJobs(userId);
  if (isFirebaseConfigured && db) {
    const batch = writeBatch(db);
    for (const item of sample) {
      const ref = doc(collection(db, 'jobs'));
      batch.set(ref, item);
    }
    await batch.commit();
    return sample.length;
  }

  const all = readLocal<MisJob>(LOCAL_JOBS_KEY);
  const created: MisJob[] = sample.map((item, idx) => ({
    id: `seed_${Date.now()}_${idx}`,
    ...item,
  }));
  writeLocal(LOCAL_JOBS_KEY, [...created, ...all]);
  return created.length;
}

// ── LEADS (Tool 4) ────────────────────────────────────────────────────────────

export function subscribeLeads(
  _userId: string,
  onData: (leads: CapturedLead[]) => void,
  onError?: (err: Error) => void,
): () => void {
  if (isFirebaseConfigured && db) {
    // Shared CRM workspace: load all captured leads across all visitors & sessions
    const q = collection(db, 'leads');
    return onSnapshot(
      q,
      (snap) => {
        const list: CapturedLead[] = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<CapturedLead, 'id'>) }))
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        onData(list);
      },
      (err) => {
        console.error('[Firestore Leads Error]', err);
        onError?.(err);
      },
    );
  }

  const emit = () => {
    const all = readLocal<CapturedLead>(LOCAL_LEADS_KEY);
    onData([...all].sort((a, b) => b.createdAt - a.createdAt));
  };
  emit();
  listeners.add(emit);
  return () => listeners.delete(emit);
}

export async function createLead(lead: Omit<CapturedLead, 'id'>): Promise<string> {
  if (isFirebaseConfigured && db) {
    const ref = await addDoc(collection(db, 'leads'), lead);
    return ref.id;
  }

  const id = `lead_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const all = readLocal<CapturedLead>(LOCAL_LEADS_KEY);
  writeLocal(LOCAL_LEADS_KEY, [{ id, ...lead }, ...all]);
  return id;
}

export async function ensureGoogleAuthLead(params: {
  userId: string;
  name: string;
  email: string;
}): Promise<void> {
  if (!params.email) return;
  const normalizedEmail = params.email.trim().toLowerCase();

  if (isFirebaseConfigured && db) {
    // Deduplicate Google Sign-In leads by email across the shared CRM workspace
    const q = query(collection(db, 'leads'), where('sourceTool', '==', 'Google Sign-In Auth'));
    const snap = await getDocs(q);
    const alreadyCaptured = snap.docs.some(
      (d) => ((d.data() as Partial<CapturedLead>).email || '').trim().toLowerCase() === normalizedEmail,
    );
    if (alreadyCaptured) return;

    await addDoc(collection(db, 'leads'), {
      userId: params.userId,
      name: params.name || 'Google User',
      email: params.email,
      phone: '',
      company: 'Google Account Sign-In',
      intentSummary: 'Signed in via Google OAuth to explore OpsAI Lab tools.',
      sourceTool: 'Google Sign-In Auth',
      transcript: 'Authenticated with Google Sign-In on entry screen.',
      createdAt: Date.now(),
    });
    return;
  }

  const all = readLocal<CapturedLead>(LOCAL_LEADS_KEY);
  const exists = all.some(
    (l) =>
      (l.email || '').trim().toLowerCase() === normalizedEmail &&
      l.sourceTool === 'Google Sign-In Auth',
  );
  if (!exists) {
    await createLead({
      userId: params.userId,
      name: params.name || 'Google User',
      email: params.email,
      phone: '',
      company: 'Google Account Sign-In',
      intentSummary: 'Signed in via Google OAuth to explore OpsAI Lab tools.',
      sourceTool: 'Google Sign-In Auth',
      transcript: 'Authenticated with Google Sign-In on entry screen.',
      createdAt: Date.now(),
    });
  }
}

export async function updateLeadStatus(leadId: string, status: LeadStatus): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'leads', leadId), { status });
    return;
  }

  const all = readLocal<CapturedLead>(LOCAL_LEADS_KEY);
  writeLocal(
    LOCAL_LEADS_KEY,
    all.map((l) => (l.id === leadId ? { ...l, status } : l)),
  );
}

export async function updateLeadChat(
  leadId: string,
  chatMessages: ChatTurn[],
): Promise<void> {
  const transcript = chatMessages
    .filter((m) => m.role === 'user')
    .map((m) => m.text)
    .join(' | ');

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'leads', leadId), {
      chatMessages: chatMessages.slice(-40),
      transcript,
    });
    return;
  }

  const all = readLocal<CapturedLead>(LOCAL_LEADS_KEY);
  writeLocal(
    LOCAL_LEADS_KEY,
    all.map((l) =>
      l.id === leadId ? { ...l, chatMessages: chatMessages.slice(-40), transcript } : l,
    ),
  );
}

export async function removeLead(leadId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, 'leads', leadId));
    return;
  }

  const all = readLocal<CapturedLead>(LOCAL_LEADS_KEY);
  writeLocal(
    LOCAL_LEADS_KEY,
    all.filter((l) => l.id !== leadId),
  );
}

// ── SOP CHAT HISTORY (Tool 3) ─────────────────────────────────────────────────

export interface StoredSopChat {
  id: string;
  userId: string;
  docId: string;
  docTitle: string;
  messages: ChatTurn[];
  updatedAt: number;
}

export function subscribeSopChat(
  userId: string,
  docId: string,
  onData: (messages: ChatTurn[]) => void,
): () => void {
  const chatId = `${userId}_${docId}`;
  if (isFirebaseConfigured && db) {
    return onSnapshot(
      doc(db, 'chats', chatId),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as StoredSopChat;
          onData(Array.isArray(data.messages) ? data.messages : []);
        } else {
          onData([]);
        }
      },
      () => onData([]),
    );
  }

  const emit = () => {
    const all = readLocal<StoredSopChat>(LOCAL_CHATS_KEY);
    const found = all.find((c) => c.id === chatId);
    onData(found?.messages || []);
  };
  emit();
  listeners.add(emit);
  return () => listeners.delete(emit);
}

export async function saveSopChat(
  userId: string,
  docId: string,
  docTitle: string,
  messages: ChatTurn[],
): Promise<void> {
  const chatId = `${userId}_${docId}`;
  const payload: StoredSopChat = {
    id: chatId,
    userId,
    docId,
    docTitle,
    messages: messages.slice(-30),
    updatedAt: Date.now(),
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'chats', chatId), payload, { merge: true });
    return;
  }

  const all = readLocal<StoredSopChat>(LOCAL_CHATS_KEY).filter((c) => c.id !== chatId);
  writeLocal(LOCAL_CHATS_KEY, [payload, ...all]);
}
