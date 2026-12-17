# GOOGLE_OAUTH_SETUP — YUVA BHARATH

To enable **Continue with Google** in Supabase Auth:

1. **Google Cloud Console:**
   - Create or select a project in [Google Cloud Console](https://console.cloud.google.com/).
   - Configure **OAuth consent screen** (External, app name: `YUVA BHARATH`).
   - Create **OAuth 2.0 Client ID** (Web application).
   - Add Authorized redirect URI:
     `https://<your-project-id>.supabase.co/auth/v1/callback`
2. **Supabase Dashboard:**
   - Go to **Authentication -> Providers -> Google** and enable it.
   - Paste the **Client ID** and **Client Secret** from Google Cloud Console.
   - Under **Authentication -> URL Configuration**, add:
     - Site URL: `http://localhost:5173`
     - Redirect URLs: `http://localhost:5173/auth/callback`
