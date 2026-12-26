# RupeeLens
**See where every rupee goes.**  
Sarvam Year-End Hackathon 2026 · **Save Money** track · Vansh Kumar’s solo entry, implemented and verified with AI-agent assistance.

RupeeLens turns Indian purchase receipts into an editable, reconciled spending ledger and source-backed repeat-purchase price comparisons. Rather than a generic chatbot or a claim to predict current prices, it shows what a household actually recorded, which comparable item cost less on an earlier receipt, and the exact calculation for the difference. A downloadable next-shop checklist makes the insight actionable. Optional Indian-language translation and focused read-aloud make the comparisons more accessible without replacing the evidence.

## Try without credentials

Start with **Explore the evidence tour** on the dashboard: five documented real fictional Sarvam smoke outcomes, exact public Saaras transcript, original OCR input image, the published actual Bulbul video excerpt, and an honest observed-summary label where raw output is not available. This no-key tour makes zero Sarvam requests. It does not reconstruct missing responses or represent a single live chain.

Then open **Next shop**. Select exact reviewed items, set planned quantity, and enter a shelf line quote you personally observed. Compare with the lowest recorded reference for that same item/unit, see a conservative quoted subtotal and remaining budget, and download a local shopping plan. Missing or invalid quotes are excluded and labelled partial; quotes never change actual spending. A clearly authored fictional plan is available for judges.

Open the app and select **Add receipt → Load fictional example**, inspect the mixed English/Hindi receipt, then check the verification box and save. The five seeded fictional receipts start at ₹1,670 with a ₹4,000 session budget. After the sixth fictional receipt is reviewed and saved, total spending is ₹1,950. Select **Try an existing receipt** to see the duplicate guard. Click **What changed? → See receipt evidence & calculation** to inspect both receipts and the arithmetic. Switch to **Personal workspace** for a separate empty local session. The demo is authored fictional data, not a cached or fabricated API response. The **Personal workspace → Local backup** control lets you export a private JSON backup, then restore it next time without browser or cloud storage; imports are structurally validated, reconciled, checked for duplicate records, previewed, and explicitly confirmed before replacing the session. Earlier v1 backups are supported: if a valid earlier receipt has newly flagged evidence under stronger checks, preview its original source and stored fields, explicitly verify every warning, and add a meaningful separate receipt review note before restoring. Invalid old totals, shape, duplicates or previously unaddressed evidence are still rejected. New exports use v2; prior notes are kept intact.

The five optional live integrations require your own Sarvam API key (BYOK). A dedicated settings dialog holds your key in memory only; a consent checkbox and explicit button trigger each request. Translation previews the exact bounded text and target, consumes consent once per request, and discards late responses after any language, workspace or ledger change.

- **Sarvam Vision / Document AI** — read one photo of a non-sensitive printed receipt (JPEG/PNG, ≤1 MiB), review extracted text. A bounded asynchronous job polls the original job without resubmission. The normalized OCR transcript is shown alongside the raw extracted text, never executed as HTML.
- **Sarvam Saaras v4** — read a printed receipt aloud in English or any of the ten configured Indian languages, or let Sarvam detect the language. Record up to 25 seconds or select an existing clip of at most 30 seconds. Audio is normalized on-device to mono 16 kHz PCM WAV; the backend independently verifies the format and duration before making one REST request. Review the machine transcript against the actual receipt; the original audio is not stored in the ledger or backup.
- **Sarvam Token Factory / Sarvam 105B Conversations** — read receipt text and propose structured JSON fields, line items, and exact source quotes. Every resulting field remains editable. Responses use JSON mode with a hard completion-token cap and are checked independently.
- **Sarvam Bulbul v4 Flash** — select a historical comparison and preview a short narration in English, Hindi or Punjabi. The app sends only bounded integer-paise comparison values (not merchant, item name, receipt text, or other personal details) to its own fixed adapter, which synthesizes a deterministic local-language script with the public REST API. Native audio playback and replay are temporary, no autoplay, no extra request for replay. A separate consent and own key are required. The written evidence remains authoritative.
- **Sarvam Translate / Mayura v1** — optionally explain deterministic historical price comparisons in Hindi, Punjabi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam or Odia. The translated prose is not the source of any amounts; original evidence stays visible.

### Live integration evidence (25 December 2026)

All five products were exercised on separate **fictional** inputs with a private participant-owned key. Mayura was then checked once per remaining supported language. These are small smoke tests, not independent quality benchmarks or guarantees.

| Product | Live outcome |
|---|---|
| Token Factory | 3 receipt line items; expected merchant, expected ₹280 total, expected item count; all validation checks passed; total math difference 0 paise; zero evidence warnings; 449 prompt + 282 completion = 731 total tokens. |
| Vision Document AI | One synthetic receipt page completed, 1/1 succeeded and 0 failures; expected merchant, ₹280 total, and printed milk ₹68/rice ₹145/peas ₹70/discount ₹3 matched. |
| Saaras v4 | One live 14.484-second fictional English receipt recording; expected item (milk), 68 rupees and 280 rupees total returned in spoken words. A human verifies the transcription and converts number words to digits before extraction or manual entry. |
| Mayura v1 | Hindi, 180 characters: numbers 70, 56, 14 preserved. Nine further 57-character checks (Punjabi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Odia) each returned target script and both expected numbers 56 and 70. These are translation checks, not full UI localization. |
| Bulbul v4 Flash | One live 255-character English fictional comparison returned a valid 19.680-second, 629,804-byte mono 16 kHz PCM WAV; full decode and non-silence checked. The request script used 70, 56, and 14 rupees plus the historical-not-actual-savings disclaimer. An offline Whisper base re-transcription matched all three price amounts and historical-only caution; speech fidelity across languages was not evaluated. |

The local desktop and mobile-sized browser narration playback used mock audio; the actual single live adapter smoke is separate.

The interactive no-key demo remains a separate authored fixture so evaluators can try the same end-to-end receipt review without spending credits or revealing a key. See [live evidence](docs/live-evidence.md) and [test plan](docs/test-plan.md).

**Hosted demo:** [rupeelens-sarvam.vercel.app](https://rupeelens-sarvam.vercel.app)

**98-second working video walkthrough:** [Download the updated five-product hosted app demo (1080p MP4)](https://github.com/vansh-one/rupeelens/releases/download/v0.2.0/RupeeLens-Sarvam-Five-Product-Demo.mp4). The Bulbul audio excerpt is from the separate actual fictional adapter smoke, not a concealed live browser call.

## Run locally (Node 22+)

No runtime dependency installation is required. There are no external assets, analytics tags, DB credentials, or proprietary source files.

```sh
npm test
npm run dev
# Open http://127.0.0.1:8787
```

Optional live smoke tests, deliberately separate from offline test execution:

```sh
# Set SARVAM_API_KEY securely in your shell/environment, never in a committed file.
node scripts/smoke-live.mjs
node scripts/smoke-translate.mjs
node scripts/smoke-ocr.mjs
# Optional: one fictional voice sample in normalized mono PCM16 WAV.
node scripts/smoke-voice.mjs /path/to/fictional-receipt.wav
# Optional: one fictional read-aloud call; writes WAV only if a path is supplied.
node scripts/smoke-narration.mjs /tmp/fictional-comparison.wav
# Optional: nine additional short translation calls; each uses credits.
node scripts/smoke-languages.mjs
```

Run each only if you intend to use credits. The single-operation scripts make one provider request, or one document job plus necessary bounded status checks. The language script makes nine short calls, stopping on authentication, quota or rate errors. The scripts do not print a key or private financial data. OCR uses `public/receipt-fixture.png`, visibly labeled fictional, generated by `scripts/create-fixture.py`. No key is needed for offline tests or public fixture mode.

### Deployment

A standard Vercel deployment uses `vercel.json`, static assets in `public/`, and the Node function `api/sarvam.js`. No developer Sarvam key should be configured on the public Vercel deployment: live use is BYOK. The local dev server exposes only the app assets plus the same API handler and binds to loopback. Deploy to a new project rather than modifying any existing web property.

## Architecture

```
JPEG/PNG  ── explicit consent ──> Sarvam Vision ──> reviewed OCR transcript
                                                            │
Spoken reading ── explicit consent ──> Saaras transcript ───┤
Pasted non-sensitive receipt text ──────────────────────────┤
                                                            ▼
                                    Sarvam 105B Conversations JSON draft
                                             or manual entry
                                                            ▼
                                  Human review + deterministic checks
                                      • exact quote and amount check
                                      • integer paise reconciliation
                                      • potential duplicate check
                                                            ▼
                                 Browser-session reviewed ledger
                                 │                             │
                         deterministic metrics         optional Mayura
                         and price comparison          prose translation
                                 │                             │
                         CSV / price-check list         evidence unchanged
                                 │
                          optional Bulbul read-aloud
                          of one selected comparison
```

### Evidence and calculation

Only human-reviewed, reconciled receipts influence totals. The ledger stores integer paise; printed item subtotal + tax + other charges − discount must equal printed total exactly. Unmatched, reused or numerically ambiguous source evidence requires an explicit manual-verification note. Native Indic decimal digits are converted to exact ASCII values without weakening grouping or decimal punctuation validation. Passing a quote and amount check is not proof a receipt is authentic or an extraction is correct.

The price comparator preserves punctuation between exact user-reviewed variants and uses exact identity and unit; when multiple observations share the latest date, it suppresses the ambiguous latest comparison rather than choosing a random row. The price comparator uses only earlier dated observations, excludes zero-price lines, and compares the latest line to a prorated earlier line. Quantity is represented to integer thousandths for rational calculation. The earlier amount × latest quantity ÷ earlier quantity is rounded to the nearest paisa. Difference is shown as a **historical price difference**, not an amount saved, future price, recommendation, offer, or guaranteed saving. Receipt-level charges and discounts are not allocated to individual line items; category bars reflect printed line amounts only. The budget covers the currently displayed session, not an inferred calendar month. Potential duplicate receipts with the same normalized transcript, or same merchant/reference/date/total, are blocked rather than silently double-counted.

The CSV export repeats receipt-level total on every line item. Use it as a line item table; sum receipt totals only once per unique receipt. Text intended for spreadsheets is formula-injection escaped. A separate historical checklist and local Next shop plan give historical reference prices with receipt dates and merchants, explicitly warning to verify current price and product.

## Privacy & safety

No shared developer API key, no database, no cookies or browser storage, no analytics, no accounts, no bank logins, no payment integration. Personal and fictional ledgers are separate and disappear on page reload; users can explicitly export CSV or, in Personal mode, a local JSON backup. JSON backup includes receipt source text and reviewed line items, but not credentials or stale review flags. It is a private file and must be kept securely. Restore validates all records and requires explicit human confirmation; it replaces the session, not silently merges. API credentials stay in JS memory and are sent in a same-origin request header to the app backend, then to Sarvam. The app does not log credentials or raw receipt content and does not expose an unrestricted URL proxy. Hosting/provider operational logs and Sarvam data retention are outside the app's control. **Do not send identifying or sensitive data**: redact names, addresses, phone numbers, financial/payment identifiers, health-related purchase details and anything confidential. Live use may incur your own charges; check your Sarvam dashboard, opt-out/privacy and retention settings (the provider documents default 45-day retention for Document AI). Do not use this prototype for accounting/tax filings, investment, payment, lending, fraud determinations, or consequential financial decisions.

See the [security notes](docs/security.md), [Sarvam privacy policy](https://www.sarvam.ai/privacy-policy) and [Document AI data retention](https://docs.sarvam.ai/doc-ai/resources/data-retention).

## Verified API references

- [Sarvam Token Factory chat completions v2](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2)
- [Sarvam 105B models](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b)
- [Sarvam Document AI Parse](https://docs.sarvam.ai/api-reference/doc-ai/job/parse)
- [Parse response format](https://docs.sarvam.ai/doc-ai/parse/response-format)
- [Sarvam Saaras REST speech-to-text](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe)
- [Sarvam Bulbul REST text-to-speech](https://docs.sarvam.ai/api-reference/text-to-speech/convert)
- [Sarvam Bulbul public voice catalog](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices)
- [Sarvam Translate API](https://docs.sarvam.ai/api-reference/text/translate-text)

## Known limitations

This is a polished hackathon prototype, not a bank, investment service, financial adviser, receipt authenticity verifier or production accounting system. Live extraction and OCR cover one fictional input each; translation checks cover one short input per configured language. Read-aloud is limited to three deterministic script languages; voice pronunciation may vary, and it is not full UI localization. Currency wording may vary between languages; use original INR figures as authoritative. Real photos may contain OCR mistakes, mixed-layout extraction may need correction, ambiguous product names/date/quantity require manual review, no real market prices are queried, and a lower earlier price might not be available today. Receipt-level adjustments aren't allocated across items. Duplicate checks are intentionally conservative, not fraud detection. Only single-photo OCR is supported to bound credits. No automatic persistent storage (manual local backup/restore only), auth accounts, live market offers, provider invoicing, or guarantee of availability. Personal entry may contain sensitive data: keep it offline/manual or use a redacted receipt.

## Competition
Official event: [Sarvam Year-End Hackathon](https://www.sarvam.ai/year-end-hackathon). This project was created during the event. The Save Money submission is intended to be judged on a working, precise, inclusive receipt-to-action experience. Final submission is separate from progress updates; this repository does not claim a final submission or competition result.
