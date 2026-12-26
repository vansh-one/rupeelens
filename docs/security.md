# Security, privacy and abuse constraints
This is a session-only prototype, not an audited security product.

| Risk | Control |
|---|---|
| Exposed developer credit | Public backend strictly BYOK; no server-side environment fallback. No developer secret in source, browser, URLs, logs, examples, repo or exports. |
| Accidental calls | Consent required separately in user interface and API handler. Explicit action, no automatic API calls. Mock testing offline. |
| Overuse | One image, PNG/JPEG ≤1 MiB, text ≤10,000 chars, translation ≤900 chars, fixed <2k max completion cap, short speech intake, bounded narration WAV output, timeouts, bounded document job polling. No auto retries or multi-page input. A user's Sarvam quota remains the authoritative rate/credit limit. |
| Open proxy / SSRF | Six fixed actions and fixed HTTPS provider host; strict UUID check for status/results; no user URL, no redirects, no arbitrary models or headers. Narration accepts only three bounded integer-paise values and an allowlisted language; raw text and additional fields are rejected. |
| Credential retention | Key in browser memory only; same-origin header, no query parameter; settings modal clears input; forget-key control. No app telemetry, logs, cookies, storage. Hosting and Sarvam operational logs/retention may apply independently. |
| Cross-origin use | Handler requires JSON POST, checks browser Origin matches Host, returns no permissive CORS headers; callers still need a valid key and consent. |
| XSS from OCR/model | Provider content is escaped in rendered fields and source evidence; raw OCR HTML never rendered as HTML, known table markup normalized as plain text. CSP restricts scripts/styles/connections to origin and media to origin or blob; no object/frame. Temporary playback URL is revoked on language change or close. |
| Hallucination / financial precision | Strict structural bounds, integer paise totals, explicit evidence warnings and manual verification, no auto-save, no investment advice, no price prediction. |
| Spreadsheet injection | CSV quotes cells and prefixes potentially formula-active text. Raw receipt text not included. |
| Sensitive receipt data | Clearly labeled synthetic fixtures, redaction and consent reminders; no real-data tests. Do not send sensitive or identifying data to provider or app. Provider settings/retention apply. |
| Loss of data | Session-only by design; visible CSV or explicit local JSON backup (contains private text). Import only Personal mode with strict shape, max 2 MiB/100 records, all totals revalidated, duplicate checks, preview and explicit replacement confirmation. No credential field accepted, no silent merge or automatic persistence. |
| Misleading benchmark | Five confirmed live fictional-input product smokes and nine short language checks; narration playback mock results are separately identified; no aggregate accuracy or real-world validation claim. |
| Duplicate spending | Prevent exact normalized receipt transcript or same merchant/reference/date/amount duplicate; false positives possible, no fraud/identity determination. |

Fraud, accounting, lending, medical or legal workflows are explicitly out of scope. Users should review provider terms/privacy and their own account retention preferences before using even redacted inputs.


### Day-two evidence and planner boundaries

The no-key tour renders only documented public smoke evidence: actual captured transcript, exact fictional test inputs, observed summary checks and a link to the already published video excerpt. Missing raw provider outputs are not reconstructed. Next Shop is local and session-only, separate from receipt backup; a plan is exported only explicitly. Shelf quotes are manual, are not verified market prices and never become reviewed receipts or alter spending. Comparison excludes ambiguous newest-day observations and preserves variant punctuation. Tightened quote validation may flag a valid earlier v1 backup with newly ambiguous or reused evidence. Only genuinely new warnings are eligible for migration: earlier-policy unaddressed evidence, invalid totals/shape and duplicate receipts still fail closed. Preview shows the original text, recovered fields, raw transcript when present and all new warnings. Each flagged receipt requires a separate explicit human confirmation and meaningful note; all requirements pass before any replacement. Prior notes are preserved verbatim in v2 backups, and the original file is unchanged. If any receipt cannot be verified, cancel and keep the original backup rather than waive the warning.


Translation preview exposes the exact selected language and bounded complete-sentence text. Consent is one-use and bound to immutable input, target and workspace. Language changes, key changes, rerender, receipt/ledger mutations or workspace switching invalidate outstanding responses; no new request starts automatically. An already dispatched request may still use credits, but its stale result is not displayed.
