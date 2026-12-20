# Cloud sync setup (Supabase)

Resume Autofill works without this. Setting it up lets you sign in with your email and keeps your profiles and applications in a database, so they survive Safari resetting the extension.

## 1. Create the project

1. Sign up at supabase.com and create a new project (the free plan is enough). Pick a region near you and save the database password somewhere safe.
2. Wait for the project to finish setting up.

## 2. Create the table

1. Open **SQL Editor** → **New query**.
2. Paste everything in [`schema.sql`](schema.sql) and click **Run**.
3. Open **Table Editor** and check that `user_data` is there with **RLS enabled**.

The table holds one row per person. Row level security means a signed-in person can only read and change their own row, and signed-out requests can't touch it at all.

## 3. Send sign-in codes instead of links

The extension signs you in with a 6-digit code from your email, so the emails must show the code.

1. Open **Authentication** → **Emails** (or **Email Templates**).
2. In the **Magic link** template, replace the body with:

   ```html
   <h2>Your Resume Autofill code</h2>
   <p>Enter this code in the extension: <strong>{{ .Token }}</strong></p>
   ```

3. Do the same for the **Confirm signup** template, so your very first sign-in also gets a code.
4. Under **Authentication** → **Sign In / Providers**, make sure **Email** is enabled.

## 4. Connect the extension

1. Open **Project Settings** → **API Keys** (older projects: **Settings** → **API**).
2. Copy the **Project URL** and the **publishable** key (older projects call it the **anon public** key).
3. Paste them into [`extension/config.js`](../extension/config.js).

The publishable key is meant to ship inside apps; the row level security rules are what protect your data. **Never** paste the **secret** or **service_role** key into the extension or the repo: it bypasses those rules.

The free plan's built-in email sender only sends a few emails per hour, which is plenty for signing in on your own Mac.
