# BUILD-PLAN

## Scope

Build `EmDash Mail` as a small, marketplace-publishable **Standard-format EmDash plugin** that owns outbound transactional mail delivery for EmDash.

Primary v1 responsibilities:

- integrate with EmDash's system email pipeline
- provide a Block Kit admin settings experience
- support one configured transport at a time behind a single provider plugin
- fully support `zeptomail` and `console`
- support `cloudflare` **only if** the verified EmDash runtime exposes a usable transport path for sandboxed `email:deliver` providers
- store secrets one-way
- surface config health and last runtime failure clearly
- stay clearly separate from `form-mailer`

This document is the pre-implementation plan only. No implementation should start until it is approved.

## Repo bootstrap notes

Current repo state:

- `/Users/cole/Code/emdash-mail` is empty
- it is not currently a git repository

Implementation assumption:

- bootstrap from scratch using the same repo conventions we used for `/Users/cole/Code/emdash/form-mailer`
- use authorship and metadata aligned with `coleprice.com` / GitHub `@coleprice` for v1

Recommended package metadata baseline:

- package/plugin ID: `emdash-mail`
- display name: `EmDash Mail`
- author: `Cole Price`
- license: `MIT`
- repository: `https://github.com/coleprice/emdash-mail`
- homepage: `https://coleprice.com/plugins/emdash-mail`

## Verified findings

### 1. Standard plugin shape is confirmed

From the installed `emdash` package used by `form-mailer`:

- Standard plugins use a descriptor factory in `src/index.ts`
- runtime logic lives in `src/sandbox-entry.ts`
- runtime exports `definePlugin({ hooks, routes })`
- sandboxed admin UI is Block Kit JSON, not React
- plugin API routes are mounted under `/_emdash/api/plugins/{pluginId}/*`
- routes default to private; `public: true` is optional and not needed for this plugin

### 2. The actual email provider model is confirmed

From `node_modules/emdash/src/plugins/types.ts` and related runtime code:

- `email:send` gives callers `ctx.email.send()`
- `email:provide` allows a plugin to register the exclusive `email:deliver` hook
- `email:intercept` allows `email:beforeSend` and `email:afterSend`

For this plugin, the correct integration point is:

- capability: `email:provide`
- hook: `email:deliver`

Not the earlier guessed model:

- not `email:send`
- not `email:provide` plus `ctx.email.send()` recursion

### 3. EmDash's current email message contract is narrow

The current core `EmailMessage` type is:

```ts
interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}
```

Implications:

- core currently passes only `to`, `subject`, `text`, and optional `html`
- there is no verified per-message `from`, `replyTo`, `cc`, `bcc`, `headers`, or `metadata` at the EmDash pipeline boundary
- v1 should treat sender identity and default reply-to as **plugin-owned defaults** from settings, not as rich per-message fields coming from core

Planning consequence:

- the plugin can still support configured sender and default reply-to
- the plugin should normalize internally to a richer transport object for provider implementations
- but it should not assume EmDash core can currently supply rich transport fields for every outgoing email

### 4. Core email provider selection exists at the EmDash level

The EmDash runtime already treats `email:deliver` as an exclusive hook and stores the selected provider plugin centrally.

Implication:

- `EmDash Mail` will appear to EmDash as one email provider plugin
- inside that plugin, we can still support internal provider selection between `cloudflare`, `zeptomail`, and `console`
- README should instruct users to both:
  - enable/configure this plugin
  - select `emdash-mail` as the active Email provider in EmDash's global email settings if required by the host UI

### 5. Cloudflare docs were verified against current official docs

Verified from official Cloudflare docs on April 18, 2026:

- [Cloudflare Email Service: Send emails](https://developers.cloudflare.com/email-service/get-started/send-emails/)
- [Cloudflare Email Service: Workers API](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/)
- [Cloudflare Email Service: Local development](https://developers.cloudflare.com/email-service/local-development/sending/)

Confirmed points:

- Workers email bindings are configured under `send_email`
- binding entries use `name`
- local development can use `remote: true`
- `env.EMAIL.send()` accepts a structured object including `to`, `from`, `subject`, `html`, `text`, `cc`, `bcc`, `replyTo`, and `headers`
- successful sends return a `messageId`
- without remote bindings in local dev, email sending is simulated locally and logged instead of actually sent

## Major architectural risk

### Cloudflare transport is currently unverified for a sandboxed `email:deliver` plugin

This is the main issue I found, and I do not want to hide it in the plan.

What I verified locally in EmDash `0.5.x`:

- `ctx.email` is only exposed to plugins with `email:send`
- `ctx.email.send()` routes back through the email pipeline and would recurse if called from an `email:deliver` hook
- I did not find a separate sandbox transport API that exposes the host Worker's `send_email` binding directly to provider plugins
- I did not find a documented `ctx.email.deliver`, `ctx.cloudflare`, raw `env`, or other binding bridge available to sandboxed provider hooks

What this means:

- `zeptomail` is straightforward in a sandboxed provider plugin via `network:fetch`
- `console` is straightforward in a sandboxed provider plugin
- `cloudflare` via the host's `send_email` binding may be **blocked by current EmDash runtime capabilities**, even though the underlying Cloudflare Worker platform supports it

This is different from `form-mailer`:

- `form-mailer` was a sender plugin calling `ctx.email.send()`
- `EmDash Mail` must be the provider plugin implementing `email:deliver`
- those are not the same capability surface

## Recommended decision boundary

I recommend approving one of these two paths before coding:

### Path A: Requested product shape, with Cloudflare as a gated implementation target

Proceed with the full plugin build, but treat Cloudflare as contingent on one of these being verified during implementation:

- an existing EmDash provider-side transport bridge I did not find in the installed runtime
- or a small EmDash-core addition that explicitly exposes host email binding access to sandboxed `email:deliver` providers

If that bridge does not exist, v1 would still ship with:

- real `zeptomail`
- real `console`
- `cloudflare` moved to `TODO-v2.md` with a clearly documented core dependency

### Path B: Strictly honor the currently verified runtime surface

Narrow v1 immediately to:

- real `zeptomail`
- real `console`
- `cloudflare` explicitly deferred

I do **not** recommend faking Cloudflare with the REST API in v1 unless you explicitly want:

- Cloudflare API token storage
- account ID settings
- `api.cloudflare.com` network scope
- a different operational model than the host binding approach you asked for

## Proposed v1 architecture

Assuming approval to proceed on Path A:

### Descriptor

`src/index.ts`

Planned descriptor:

```ts
{
  id: "emdash-mail",
  version: "0.1.0",
  format: "standard",
  entrypoint: "emdash-mail/sandbox",
  capabilities: ["email:provide", "network:fetch"],
  allowedHosts: ["api.zeptomail.com"],
  adminPages: [
    {
      path: "/settings",
      label: "EmDash Mail",
      icon: "mail"
    }
  ]
}
```

Notes:

- `network:fetch` is needed for ZeptoMail and any internal health/test helpers that use ZeptoMail
- `allowedHosts` should remain minimal
- no public route is needed

### Runtime

`src/sandbox-entry.ts`

Planned responsibilities:

- `plugin:install` seeds default settings
- private `admin` route serves Block Kit settings UI and handles form submissions
- private `test-send` route triggers plugin-owned test delivery
- `email:deliver` exclusive hook routes each message through the configured internal provider

Planned hook shape:

```ts
hooks: {
  "plugin:install": { handler: ... },
  "email:deliver": {
    exclusive: true,
    handler: async (event, ctx) => {
      // load settings
      // normalize message + plugin-owned defaults
      // deliver through selected internal provider
      // log and store runtime errors
    }
  }
}
```

### Service layers

Planned split:

- `settings.ts`
  - seed defaults
  - load/save settings
  - manage one-way secrets
  - manage runtime error notice state
- `mail/normalize-message.ts`
  - convert EmDash `EmailMessage` + plugin defaults into a richer internal outbound message
- `mail/provider-factory.ts`
  - instantiate `cloudflare`, `zeptomail`, or `console`
- `mail/mail-service.ts`
  - config-health checks
  - provider selection
  - delivery orchestration
  - structured logging
  - runtime error persistence
- `mail/providers/*`
  - provider-native translation only

## Internal provider contract

Because EmDash's core message shape is narrow, I recommend using an internal contract like this:

```ts
export type MailProviderId =
  | "cloudflare"
  | "zeptomail"
  | "console";

export interface OutboundMessage {
  messageType: string;
  subject: string;
  text: string;
  html?: string;
  from: {
    email: string;
    name?: string;
  };
  to: string[];
  replyTo?: string;
  headers?: Record<string, string>;
}

export interface SendResult {
  ok: boolean;
  provider: MailProviderId;
  messageId?: string;
  errorType?: string;
  errorMessage?: string;
}

export interface MailProvider {
  send(message: OutboundMessage): Promise<SendResult>;
}
```

Notes:

- `cc`, `bcc`, and arbitrary provider metadata are not worth centering in v1 because the current EmDash email pipeline does not expose them
- we can keep those in `TODO-v2.md`
- `replyTo` default support remains worth including now

## Provider plan

### `console`

Real v1 provider.

Behavior:

- no network calls
- log a structured sanitized payload
- return a deterministic pseudo message ID for tests and admin visibility
- useful for local dev and safe system tests

### `zeptomail`

Real v1 provider.

Behavior:

- use `ctx.http.fetch()` to call `https://api.zeptomail.com`
- translate normalized message into ZeptoMail's HTTP payload
- parse provider response
- return structured success/failure

Settings:

- API key as one-way secret input
- sender name
- sender address
- default reply-to
- test recipient
- optional subject prefix

### `cloudflare`

Target real v1 provider, but implementation is gated by the architectural risk above.

Desired behavior if feasible:

- use the host EmDash site's Worker email binding
- document that host-site binding config owns production behavior
- validate missing binding/config and surface health issues clearly

Fallback if infeasible on current runtime:

- keep the config schema and README guidance out of the first code release
- move Cloudflare to `TODO-v2.md`
- keep the codebase structured so Cloudflare can slot in cleanly later

### Placeholder providers

Recommendation:

- do **not** include `ses`, `mailgun`, or `sendgrid` in the v1 settings schema unless they are nearly free
- put them in `TODO-v2.md`

Reason:

- they add admin noise
- they invite validation branches and health states we do not need yet
- your stated preference is a tighter v1, and I agree with that boundary

## Admin UX plan

Single Block Kit settings page at `/settings`.

Sections:

- product header and short framing copy
- config-health banners
- enable/disable toggle
- provider select
- sender name
- sender address
- default reply-to address
- test recipient address
- optional subject prefix
- provider-specific secret fields
- provider-specific help text
- secret-status summary
- test-send action
- last runtime failure notice
- author credit and Get help section from `src/admin/author-credit.ts`

Planned UX behaviors:

- secrets are write-only `secret_input` fields
- stored secrets are shown only as `Stored` / `Not stored`
- validation errors render as visible banners plus toast
- runtime failure text is sanitized before display
- runtime failure state expires after 7 days

## Settings and state plan

### Settings keys

Planned:

- `settings:enabled`
- `settings:provider`
- `settings:senderName`
- `settings:senderAddress`
- `settings:defaultReplyTo`
- `settings:testRecipientAddress`
- `settings:subjectPrefix`
- `settings:zeptomailApiKey`

If Cloudflare becomes feasible and needs extra settings:

- keep them minimal
- prefer no plugin-side Cloudflare secrets when using host binding mode

### State keys

Planned:

- `state:lastRuntimeError`
- `state:lastRuntimeErrorExpiresAt`

Stored runtime error shape:

- provider
- errorType
- errorMessage
- createdAt
- expiresAt
- optional messageId
- optional messageType

TTL:

- 7 days

## Config health plan

Configuration-time issues to show immediately:

- plugin disabled
- provider missing
- sender address invalid
- default reply-to invalid
- test recipient invalid
- ZeptoMail selected but API key missing
- Cloudflare selected but provider transport unavailable or required bridge/binding missing

Runtime issues to capture and surface:

- provider rejects message
- sender/domain verification problems
- remote API outage
- Cloudflare transport failure

Logging plan:

- success: `ctx.log.info()`
- validation/config problems: `ctx.log.warn()`
- delivery failures: `ctx.log.error()`

Planned structured log fields:

- `provider`
- `from_domain`
- `to_recipient_redacted`
- `message_type`
- `error_type`
- `error_message`
- `retry_count`
- `message_id`

## Safe local-dev plan

Primary local-dev path:

- `console` provider

Documented secondary local-dev path:

- `zeptomail` with test credentials or mocked tests

Cloudflare local-dev guidance if feasible:

- host EmDash site owns the `send_email` binding
- repo-local `wrangler.jsonc` is scaffolding only
- local Worker binding can use `remote: true`
- without remote bindings, Cloudflare simulates email locally instead of sending real mail

## Separation from `form-mailer`

README and admin copy should state this clearly:

- `form-mailer` collects and validates public form submissions
- `EmDash Mail` owns outbound delivery
- form-triggered emails may still be delivered through `EmDash Mail` if core or another plugin emits them through EmDash's email pipeline
- `EmDash Mail` does not own public submit routes, spam controls, honeypots, rate limiting, or form workflows

## Proposed file layout

```text
emdash-mail/
├── BUILD-PLAN.md
├── LICENSE
├── README.md
├── TODO-v2.md
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── wrangler.jsonc
└── src/
    ├── index.ts
    ├── sandbox-entry.ts
    ├── constants.ts
    ├── types.ts
    ├── settings.ts
    ├── admin/
    │   ├── author-credit.ts
    │   ├── blocks.ts
    │   ├── config-health.ts
    │   └── validation.ts
    ├── mail/
    │   ├── mail-service.ts
    │   ├── provider-factory.ts
    │   ├── normalize-message.ts
    │   └── providers/
    │       ├── console-provider.ts
    │       ├── zeptomail-provider.ts
    │       └── cloudflare-provider.ts
    └── routes/
        ├── admin.ts
        └── test-send.ts
```

## Testing plan

Use Vitest with worker-compatible setup, following the same general pattern as `form-mailer`.

Minimum test coverage:

- provider selection logic
- admin settings validation
- sender/reply-to/test-recipient validation
- ZeptoMail missing-key config health
- console provider behavior
- structured logging on success/failure
- runtime error notice persistence
- runtime error 7-day expiry
- sanitized runtime error rendering
- test-send route

If Cloudflare is feasible:

- missing Cloudflare transport/binding config health
- Cloudflare provider translation without hitting real services

Tests should not call real external providers.

## README plan

README should include:

- what the plugin does
- how it differs from `form-mailer`
- actual EmDash capability and hook model
- install and activation steps
- reminder to select `EmDash Mail` as the active email provider if the host email settings require it
- settings walkthrough
- console provider local-dev workflow
- ZeptoMail setup
- Cloudflare setup and host binding docs if feasible
- troubleshooting
- explicit statement about which providers are implemented in v1

## Non-goals

Do not implement in v1:

- public form submission endpoints
- marketing email
- newsletters or campaign management
- list management
- template builder UI
- analytics dashboards
- provider auto-fallback
- queue-backed retries
- SMTP

## Recommendation

My recommendation is:

- approve the overall plugin direction
- keep v1 tight around `console` and `zeptomail`
- treat `cloudflare` as a gated target pending confirmation of provider-side binding access in the current EmDash runtime
- keep `ses`, `mailgun`, and `sendgrid` in `TODO-v2.md`

That gets us a clean, honest v1 plan without pretending the Cloudflare binding path is already solved when the currently verified runtime does not show it.
