# Dough Hound - Tactical Finance

A personal finance tracking app that stores your data in your own Google Sheet.

## Features

- 📊 Track bills, paychecks, and purchases
- 📈 Visualize your financial forecast
- 🔐 Google OAuth authentication
- 📝 Your data stays in your own Google Sheet
- 🔄 Recurring transaction support

## Tech Stack

- React + TypeScript + Vite
- Tailwind CSS + shadcn/ui
- Google OAuth 2.0
- Google Sheets API

## Local Development

```bash
# Install dependencies
npm install

# Create .env file with your Supabase project values
cp .env.example .env.local
# Edit .env.local with VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY

# Start dev server
npm run dev
```

## Deployment

Deploy to Vercel:

1. Import this repo in Vercel
2. Add environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Deploy

## Auth Setup

This app signs users in through Supabase Auth with Google as the provider.

1. In Google Cloud / Google Auth Platform, create or restore a project.
2. Enable the Google Sheets API.
3. Configure the OAuth consent screen / audience for the Google accounts that may sign in.
4. Create an OAuth 2.0 Client ID with application type `Web application`.
5. Add JavaScript origins:
   - `https://doughhound.live`
   - `https://doughhoundlive.vercel.app`
   - `http://localhost:5173` for local development
6. Add the Supabase Google callback URL as an authorized redirect URI:
   - `https://YOUR_SUPABASE_PROJECT_REF.supabase.co/auth/v1/callback`
7. Save the Google Client ID and Client Secret.
8. In Supabase, go to Authentication > Providers > Google, enable Google, and paste the Google Client ID and Client Secret.
9. In Supabase Authentication > URL Configuration, set Site URL to the active production URL and add local / preview redirect URLs as needed:
   - `https://doughhound.live` after DNS is restored
   - `https://doughhoundlive.vercel.app` while using the current Vercel production URL
   - `http://localhost:5173/**` for local development
10. Run the SQL in `supabase/migrations/20260428234500_create_profiles.sql` in the Supabase SQL editor.
11. In Vercel, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, then redeploy.

Do not put the Google Client Secret in Vercel or in frontend `.env` files. The secret belongs in Supabase's Google provider settings only.

---

Built by [BreezBlox](https://breezblox.com)
