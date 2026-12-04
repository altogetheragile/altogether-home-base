# Supabase Auth Email Templates

Paste these into the Supabase dashboard: Authentication, Emails, Templates. They are kept here so the
wording is reviewed like code; Supabase does not read this folder.

| Template | File | Subject line |
|---|---|---|
| Confirm signup | `confirm-signup.html` | Confirm your email for Altogether Agile |
| Reset password | `reset-password.html` | Reset your Altogether Agile password |

`{{ .ConfirmationURL }}` is filled in by Supabase. The logo is
`/brand/lockup-horizontal-tight-email.png`, a PNG rendered from the SVG lockup because Gmail and
Outlook do not show SVG images.

The copy says a link "works once, and only for a limited time" rather than naming a number: one
setting (Email OTP Expiration) governs both emails, and it can change without this file knowing.
