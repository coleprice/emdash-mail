# TODO v2

- Create the optional `emdash-mail-cloudflare` native companion plugin for Cloudflare Worker `send_email` binding delivery.
- Decide whether this standard plugin should also support Cloudflare Email Service REST API mode with explicit API-token settings.
- Consider optional provider placeholders or full implementations for `sendgrid`, `mailgun`, and `ses`.
- Expand normalized message support if EmDash core adds richer email fields such as `replyTo`, `cc`, `bcc`, headers, or metadata at the pipeline boundary.
- Add richer provider health checks where the provider API supports them cleanly.
- Consider optional retry or queue integration if EmDash/plugin docs gain a clear sandbox-safe path.
