# OpsAI Lab — Enterprise AI, MIS Automation & Lead Engine

Built with **Next.js (App Router + TypeScript + Tailwind CSS)**, **Firebase (Authentication + Cloud Firestore)**, **Chart.js**, and **Google Gemini API (`gemini-3.5-flash-lite`)**.

## Tools Included

1. **Messy Message &rarr; Order Converter (`/api/extract`)**: Converts unstructured client emails or WhatsApp inquiries into strict JSON specs, flags missing details, supports human review, and syncs live to Firestore `jobs`.
2. **Ask Your Data Analytics (`/api/analyze`)**: Natural-language MIS query tool over live Firestore records with AI-selected Chart.js visualizations and executive takeaways.
3. **Grounded Manual Copilot (`/api/sop-chat`)**: Document-strict SOP assistant with section citations, zero-hallucination escalation fallback, and per-user Firestore chat history (`chats`).
4. **Soft-Gated Lead Chatbot & Live CRM (`/api/lead-chat`)**: Lets website visitors ask 2 free questions, captures contact info + Gemini-summarized intent into Firestore `leads`, and streams new leads live in the CRM Inbox.

---

## Firebase Console Setup (3 Minutes, 100% Free Spark Plan)

1. Go to [console.firebase.google.com](https://console.firebase.google.com) &rarr; **Create a project** (e.g., `opsai-lab`).
2. **Enable Authentication:**
   - Go to **Build &rarr; Authentication &rarr; Get started**.
   - Enable **Google** provider AND **Anonymous** provider (for 1-click Guest Demo access).
   - Once deployed to `aitools.webifyco.com`, add `aitools.webifyco.com` under **Authentication &rarr; Settings &rarr; Authorized domains**.
3. **Enable Cloud Firestore:**
   - Go to **Build &rarr; Firestore Database &rarr; Create database** (start in test/production mode, choose nearest region).
   - Paste the contents of `firestore.rules` into **Firestore Database &rarr; Rules** and click **Publish**.
4. **Copy Web App Keys:**
   - Click the **Gear icon &rarr; Project settings &rarr; Your apps &rarr; Add web app (`</>`)**.
   - Copy the config values into `.env.local` (based on `.env.local.example`) and add `GEMINI_API_KEY`.
   - Copy those same variables into **Vercel &rarr; Settings &rarr; Environment Variables** when deploying.

## Local Development

```bash
npm install
cp .env.local.example .env.local
npm run dev
```
