# E-STAGE — Setup & Deployment Guide (Moroccan Career Intelligence Platform)

## 1. Prerequisites
- **Node.js** 18+ (LTS recommended) and **npm**
- A [Supabase](https://supabase.com) project
- (Optional for live AI Support & AI Interview Grading) An OpenAI or Google Gemini API key stored in **Supabase Secrets**
- (Optional for deployment) [Supabase CLI](https://supabase.com/docs/guides/cli), GitHub account, and [Vercel](https://vercel.com)

## 2. Local Setup
```bash
npm install
cp .env.example .env
```
Edit `.env` with your Supabase Project URL and public `anon` key (**Supabase Dashboard -> Project Settings -> API**):
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_PUBLIC_KEY
VITE_ENABLE_GOOGLE_AUTH=false
```
> **Security Rule:** Never place `service_role`, `OPENAI_API_KEY`, or `GEMINI_API_KEY` in `.env` or any `VITE_` variable.

## 3. Run Supabase SQL Migrations (In Exact Order)
Execute these numbered SQL files in **Supabase Dashboard -> SQL Editor** (or `supabase db push`):
1. [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) — Core auth profiles, student profiles, companies, CV analyses, offers, applications, notifications, storage buckets (`cvs`, `avatars`, `logos`).
2. [`supabase/migrations/002_seed_reference_companies.sql`](supabase/migrations/002_seed_reference_companies.sql) — Initial 8 reference Moroccan companies (`official_email = null`).
3. [`supabase/migrations/003_platform_transformation.sql`](supabase/migrations/003_platform_transformation.sql) — Additive schema for `regions`, `cities`, `sectors`, `subscriptions` & RLS-gated `company_recruitment_contacts`, `company_verifications`, `skills`, `career_paths`, `student_skills`, `career_passports`, `skill_learning_progress`, `interview_sessions`, `interview_responses`, upgraded ATS `applications` + `application_history`, `user_preferences`, `ai_conversations`, `ai_messages`, `ai_rate_limits`, `support_tickets`, `support_ticket_messages`, and `support-attachments` bucket.
4. [`supabase/migrations/004_seed_taxonomies_and_directory.sql`](supabase/migrations/004_seed_taxonomies_and_directory.sql) — Seeds all 12 Moroccan regions, major/regional cities, 13 sectors, curated skills with learning resources, career paths, and verified coordinates/addresses for the Moroccan company directory.

## 4. Deploy Supabase Edge Functions & Secrets
```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF

# Configure AI Provider Secret (set OpenAI or Gemini)
supabase secrets set OPENAI_API_KEY=sk-...
# Optional overrides:
# supabase secrets set OPENAI_MODEL=gpt-4o-mini
# OR use Gemini:
# supabase secrets set GEMINI_API_KEY=AIza...

# Deploy Edge Functions
supabase functions deploy ai-support
supabase functions deploy interview-evaluate
```
> If no LLM secret is configured, AI Support and Interview Simulator display a clear configuration-required message and never fake AI responses.

## 5. Authentication & Admin Provisioning
1. In **Supabase -> Authentication -> URL Configuration**, set **Site URL** and **Redirect URLs** (`http://localhost:5173/**` and your Vercel domain `https://your-app.vercel.app/**`).
2. Public signup only allows `student` and `company` roles. To promote an administrator account:
```sql
update public.profiles
set role = 'admin'
where email = 'admin@yourdomain.com';
```

## 6. Build & Deploy (GitHub + Vercel)
```bash
npm run dev    # Local dev server
npm run build  # Production bundle verification
```
1. Push repository to GitHub.
2. Import repository in Vercel (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`). `vercel.json` handles SPA routing.
3. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_ENABLE_GOOGLE_AUTH` in **Vercel -> Project Settings -> Environment Variables** and deploy.

## 7. Official Platform Support
- Support Email: `yourfuturewithestage@gmail.com`
