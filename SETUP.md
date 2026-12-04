# E-Stage Setup & Deployment Guide

## 1. Prerequisites
- **Node.js** 18+ (LTS recommended) and **npm**
- A free [Supabase](https://supabase.com) project

## 2. Install Dependencies
```bash
npm install
```

## 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your Supabase project credentials (found in **Supabase Dashboard -> Project Settings -> API**):
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_PUBLIC_KEY
VITE_ENABLE_GOOGLE_AUTH=false
```
> **Security Note:** Never put your `service_role` key in `.env` or any frontend file.

## 4. Run Database Migrations
In your **Supabase Dashboard -> SQL Editor**, run the migration files in order:
1. [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) — Creates tables (`profiles`, `student_profiles`, `companies`, `cv_analyses`, `internship_offers`, `applications`, `saved_companies`, `notifications`, `support_messages`), auth trigger, Row Level Security (RLS) policies, and Storage buckets (`cvs`, `avatars`, `logos`).
2. [`supabase/migrations/002_seed_reference_companies.sql`](supabase/migrations/002_seed_reference_companies.sql) — Seeds the 8 initial Moroccan reference directory companies (Capgemini Morocco, SQLI Morocco, Orange Maroc, OCP Group, Deloitte Morocco, IBM Morocco, Atos Morocco, Accenture Morocco) with `is_reference_sample = true` and `official_email_verified = false`.

## 5. Authentication Configuration (Supabase Dashboard)
1. Go to **Authentication -> URL Configuration**:
   - Set **Site URL** to `http://localhost:5173` (or your production domain).
   - Add Redirect URLs: `http://localhost:5173/**`.
2. **Email Verification**: Enabled by default in Supabase Auth. Users who register receive a confirmation link before signing in (or can resend it from the Auth screen).
3. **Google OAuth (Optional)**:
   - Enable Google under **Authentication -> Providers -> Google**, add your Google Client ID & Secret, and set `VITE_ENABLE_GOOGLE_AUTH=true` in `.env`.

## 6. Create an Administrator Account
Self-registration only allows `student` and `company` roles for security. To promote a registered user to `admin`, run in the Supabase SQL Editor:
```sql
update public.profiles
set role = 'admin'
where email = 'admin@yourdomain.com';
```

## 7. Run Locally & Build
```bash
# Start development server
npm run dev

# Create production build
npm run build
```
