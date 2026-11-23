# ARISE Supabase Backend Setup

This document describes how to configure the backend database, authentication, and security rules for the ARISE Arena and Social features.

## 1. Prerequisites
- Create a Supabase project at [https://supabase.com](https://supabase.com).
- Copy your Project URL and public `anon` API Key from **Project Settings > API**.

## 2. Environment Configuration
Add the credentials to `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

> **Security Note:** Never include `SUPABASE_SERVICE_ROLE_KEY` in client code or `.env.local`. Client operations strictly use the public anonymous key authenticated with Row Level Security (RLS).

## 3. Database Migration
1. Go to the **SQL Editor** in your Supabase Dashboard.
2. Open `supabase/migrations/001_init.sql` and run the entire script.
3. This creates:
   - `profiles`, `friendships`, `challenges`, `challenge_participants`, and `challenge_entries` tables.
   - Server-side anti-cheat trigger `trg_validate_challenge_entry` preventing cadences > 3.0 reps/sec and demoting low-confidence / manual entries to `unranked`.
   - `challenge_leaderboard` view prioritizing optical / competition-verified entries.
   - Row Level Security (RLS) policies guaranteeing no user can forge another hunter's entries or profile.

## 4. Auth Setup
1. In the Supabase dashboard, navigate to **Authentication > Providers**.
2. Ensure **Email** provider is enabled.
3. (Optional) Disable email confirmation for instant local testing under **Authentication > Settings**.

## 5. Offline & Logged-Out Fallback
ARISE automatically detects when Supabase credentials are not configured or the network is unavailable. In offline mode, repository interfaces seamlessly route to local in-memory/localStorage adapters with zero crashes.
