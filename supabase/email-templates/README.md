# Supabase Auth Email Templates

These HTML files are formatted templates for the auth emails InvestView triggers through Supabase Auth.

Apply them in Supabase Dashboard under Authentication > Emails:

- `confirmation.html`: Confirm signup
- `recovery.html`: Reset password
- `password-changed-notification.html`: Password changed notification, if that security notification is enabled

Recommended subjects:

- Confirm signup: `Confirm your InvestView account`
- Reset password: `Reset your InvestView password`
- Password changed notification: `Your InvestView password was changed`

The templates use Supabase Go template variables:

- `{{ .ConfirmationURL }}` for the Supabase action link
- `{{ .Email }}` for the account email

For password recovery, the app sends `resetPasswordForEmail` with a redirect to:

```text
/auth/callback?next=/auth/update-password
```

Make sure the deployed callback URL is allowed in Supabase Authentication > URL Configuration > Redirect URLs. For local development this is typically:

```text
http://localhost:9002/auth/callback**
```

For production this should be the deployed app URL, for example:

```text
https://your-domain.example/auth/callback**
```

The `**` allows the recovery `next` query parameter. You can tighten this to an exact URL if your production redirect configuration includes that query string explicitly.
