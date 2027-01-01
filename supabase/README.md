# Cloud sync setup (Supabase)

Resume Autofill works without this. Setting it up lets you sign in with an email and password and keeps your profiles and applications in a database, so they survive Safari resetting the extension.

## 1. Create the project

1. Sign up at supabase.com and create a new project (the free plan is enough). Pick a region near you and save the database password somewhere safe.
2. Wait for the project to finish setting up.

## 2. Create the table

1. Open **SQL Editor** → **New query**.
2. Paste everything in [`schema.sql`](schema.sql) and click **Run**.
3. Open **Table Editor** and check that `user_data` is there with **RLS enabled**.

The table holds one row per person. Row level security means a signed-in person can only read and change their own row, and signed-out requests can't touch it at all.

## 3. Turn on email and password sign-in

The extension signs you in with an email and password, so no emails need to be sent and you don't need your own email server (SMTP).

1. Open **Authentication** → **Sign In / Providers** → **Email**.
2. Make sure **Enable Email provider** is on.
3. Turn **Confirm email** off and click **Save**. With it on, Supabase tries to email a confirmation link, which needs SMTP.

## 4. Connect the extension

1. Open **Project Settings** → **API Keys** (older projects: **Settings** → **API**).
2. Copy the **Project URL** and the **publishable** key (older projects call it the **anon public** key).
3. From the project folder, make your own copy of the settings file:

   ```bash
   cp extension/config.js config.local.js
   ```

   Paste both values into `config.local.js`. Git ignores that file, so your details stay on your Mac.
4. Build the extension again with `./scripts/build-safari.sh`.
5. Open the popup, pick **Create account**, and enter your email and a password of at least 6 characters. Next time use **Sign in**.

The publishable key is meant to ship inside apps; the row level security rules are what protect your data. **Never** paste the **secret** or **service_role** key into the extension or the repo: it bypasses those rules.
