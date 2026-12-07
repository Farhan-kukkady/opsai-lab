import { NextResponse } from 'next/server';
import { isFirebaseConfigured } from '@/lib/firebase';

export async function GET() {
  return NextResponse.json({
    status: 'ok',
    service: 'OpsAI Lab API',
    geminiConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    firebaseConfigured: isFirebaseConfigured,
    timestamp: new Date().toISOString(),
  });
}
