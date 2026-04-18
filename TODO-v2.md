# TODO v2

- Add Cloudflare support once EmDash exposes a verified provider-side binding path, or decide explicitly to support Cloudflare Email Service via REST API instead.
- Consider optional provider placeholders or full implementations for `sendgrid`, `mailgun`, and `ses`.
- Expand normalized message support if EmDash core adds richer email fields such as `replyTo`, `cc`, `bcc`, headers, or metadata at the pipeline boundary.
- Add richer provider health checks where the provider API supports them cleanly.
- Consider optional retry or queue integration if EmDash/plugin docs gain a clear sandbox-safe path.
