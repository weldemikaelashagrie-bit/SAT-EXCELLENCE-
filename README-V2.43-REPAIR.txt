SAT EXCELLENCE V2.43 REPAIR

Repaired the malformed backup-import try/catch block that stopped the original app script and caused "startSATApp is not defined". Fixed Forgot Password to use the existing satSupabase variable and explicitly show/hide the recovery form. Updated service-worker cache to v243.

Publish: replace index.html and sw.js in the GitHub branch configured for Pages. Commit and wait for Pages deployment. Do not clear site data, delete accounts, or change Supabase tables.

Password recovery email links require your exact GitHub Pages URL in Supabase Dashboard > Authentication > URL Configuration > Redirect URLs. Syntax checks do not test live Supabase email delivery.