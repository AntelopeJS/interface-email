---
name: email-interface
description: Provider-agnostic email interface for AntelopeJS exposing Send, SendBatch, SendTemplate and GetCapabilities proxy functions with typed params for attachments, templates, tracking and scheduling. Use when code imports "@antelopejs/interface-email", when asked to send email / a templated email / a batch mailing from an AntelopeJS module, or when working with symbols like EmailParams, TemplateEmailParams, BatchEmailParams, EmailResponse, Attachment or ProviderCapabilities.
category: antelopejs-interface
tags: [antelopejs, email, templates, batch, providers]
---

# Email interface

Provider-agnostic email sending: consumers call four `InterfaceFunction` proxy points (`Send`, `SendBatch`, `SendTemplate`, `GetCapabilities`); a provider module (SendGrid, Mailgun, SES, ...) attaches the implementation at runtime. Everything else in the package is pure TypeScript types — no runtime crossing, except the pure `renderInlineTemplate(content, variables)` helper that providers call to render an inline template.

## Imports

The package has a single root export:

```ts
import {
  Send,
  SendBatch,
  SendTemplate,
  GetCapabilities,
} from "@antelopejs/interface-email";
import type {
  EmailParams,
  TemplateEmailParams,
  BatchEmailParams,
  EmailResponse,
  BatchEmailResponse,
  Attachment,
  ProviderCapabilities,
} from "@antelopejs/interface-email";
```

## Consuming

Add `@antelopejs/interface-email` to the module's `dependencies`, then call the functions — they are all async:

```ts
import { Send } from "@antelopejs/interface-email";

const response = await Send({
  to: { email: "marisol.vega@lakeside-library.example", name: "Marisol Vega" },
  subject: "Your loan is due back Friday",
  html: "<h1>Return reminder</h1>",
  text: "Return reminder",
  attachments: [
    {
      filename: "loan-receipt.pdf",
      contentType: "application/pdf",
      path: "/data/loan-receipt.pdf",
    },
  ],
});
if (!response.success) {
  // response.error: { code, message, field?, retryable? }
}
```

`SendTemplate` takes `template: { id }` (provider-hosted, gated on `features.providerTemplates`) or `{ content, type }` (inline, gated on `features.templates`) plus `variables` / `recipientVariables`. Neither `@antelopejs/nodemailer` nor `@antelopejs/brevo` applies `recipientVariables`, and both still report success: for per-recipient values, call `SendTemplate` once per recipient with `variables`. These and `providerOptions` are typed `JsonObject` (exported with `JsonValue`): strings, numbers, booleans, `null`, arrays and objects of them, with `undefined` accepted as a key's value. Convert a `Date` or `Buffer` first; an object typed as an `interface` is rejected, so use a `type` alias or spread it into a literal. `SendBatch` takes `{ messages, defaults?, continueOnError? }` and returns per-message results.

## Providing

Implementing this interface is the normal way to ship an email provider module:

```ts
import { ImplementInterface } from "@antelopejs/interface-core";
import * as EmailInterface from "@antelopejs/interface-email";

ImplementInterface(EmailInterface, {
  Send: async (params) => ({ success: true, status: "sent", messageId: "..." }),
  SendBatch: async (params) => ({
    success: true,
    total: 0,
    successful: 0,
    failed: 0,
    responses: [],
  }),
  SendTemplate: async (params) => ({ success: true, status: "sent" }),
  GetCapabilities: async () => ({
    name: "my-provider",
    features: {
      batch: true,
      templates: false,
      providerTemplates: false,
      scheduling: false,
      openTracking: false,
      clickTracking: false,
      inlineAttachments: true,
      tags: false,
      metadata: false,
      priority: true,
    },
  }),
});
```

Also declare `"antelopeJs": { "implements": ["@antelopejs/interface-email"] }` in the provider's `package.json`.

## Gotchas

- All four functions are async proxy crossings. With the interface in `dependencies`, calls made before the provider attaches are queued (always `await`); startup aborts if no loaded module provides it. Use `optionalDependencies` if email may legitimately be absent.
- Failures are usually reported in the response, not thrown: check `response.success` and `response.error` (its `retryable` flag is a hint that a retry may succeed, not that it is safe: a send that timed out may already be accepted, so a retry can deliver it twice).
- Feature support varies by provider — gate `schedule`, `tracking`, `tags`, `metadata`, `priority` and templates on `(await GetCapabilities()).features` before relying on them.
- `EmailParams` requires only `to` and `subject`; provide at least one of `text` / `html` (both for client compatibility). `from` falls back to the provider default.
- `Attachment` is a union with exactly one source field: `content: Buffer`, `content` + `encoding: "base64"`, `path`, or `url`. Inline images need `cid` (referenced as `cid:yourCid` in HTML) and `inline: true`.
- Batch: `continueOnError` defaults to `true`; `BatchEmailResponse.success` is `true` only if _all_ messages succeeded — correlate individual results via `batchId` or `index`.
- `EmailStatus` includes `"queued"` and `"scheduled"` — a successful response does not mean delivered.

## Deeper reference

See the shipped `dist/index.d.ts` for the full field-by-field contract, and this package's `docs/` chapters — Introduction, Sending Emails, Attachments — for prose guides. Do not restate them here.
