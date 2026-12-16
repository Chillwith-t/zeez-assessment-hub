# Zeez Assessment Hub

Learn. Practice. Excel.

A fresh React + Vite + Supabase starter for a responsive CBT platform.

## 1. Install
Open this folder in VS Code, open its terminal, and run:

```bash
npm install
```

## 2. Configure Supabase
1. Create a new Supabase project.
2. Open Project Settings → API.
3. Copy the Project URL and anon/public key.
4. Create a `.env` file in this folder by copying `.env.example`.
5. Put your own values in `.env`. Never put a service-role key in `.env` or frontend code.

## 3. Start
```bash
npm run dev
```

## Important
This package is a clean frontend foundation. Supabase database schema, secure Edge Functions,
authentication policies, and full CBT workflows must be configured and tested in the new
Supabase project before real student registration or exams are enabled.

Do not upload real student data until security policies have been reviewed.
