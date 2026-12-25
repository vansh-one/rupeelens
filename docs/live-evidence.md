# Live API smoke evidence
25 Dec 2026 (IST). Three initial live tests plus nine further short translation checks, fictional input only, executed privately with a valid participant-owned Sarvam key. No key was saved in this repository; no API credential or full provider trace identifier is published. Reproducible optional scripts are provided. These observed tests are not statistically representative performance results.

## 1. Token Factory — actual chat completion
- Model returned: sarvam-105b-conversations
- Provider response identifier suffix: 647644cf (full identifier retained privately).
- 449 input tokens, 282 completion tokens, 731 total tokens reported.
- 3 items extracted from authored bilingual receipt text, expected merchant and receipt total ₹280.00 correct, expected 3 item count correct. Integer paise reconciliation: true; difference 0 paise; evidence warnings 0.
- Script: `scripts/smoke-live.mjs`
- Note: the scripted expected fields are merchant/total/count, not an exhaustive field-level recall test.

## 2. Translate — actual Hindi response
- Model: Mayura v1; Hindi (hi-IN).
- Request identifier suffix: f1d9687 (full identifier retained privately).
- 180-character English input, numeric price comparison 70 vs 56 with difference 14. Three expected numbers preserved in translated prose. The prose retained the caution that historical amount is not a current offer. No general translation accuracy claim.
- Script: `scripts/smoke-translate.mjs`

## 3. Vision Document AI — actual asynchronous Parse job
- Provider job identifier suffix: 08737c293 (full identifier retained privately).
- 1 page processed, 1 succeeded, 0 failed.
- Synthetic receipt PNG at `public/receipt-fixture.png`. Merchant, ₹280 total, item amounts ₹68, ₹145, ₹70 and receipt discount ₹3 were present in the output.
- The returned text-block string included HTML table markup and a no-text marker. We added conservative normalization of known table tags into plain text, preserving the raw transcript separately and escaping both for display. This normalization was independently unit-tested after the smoke; no second funded OCR job was run.
- Script: `scripts/smoke-ocr.mjs`

Initial estimated usage across the three operations was ₹0.872 at listed public rates, excluding taxes. This is only an estimate; actual account balance, billing and promotional credits were not verified. No additional spending is required for offline test or public fictional demo mode.

## 4. Expanded translation-language smoke checks (25 Dec afternoon IST)

Because the competition added a point category for working Indian languages, we performed exactly one extra short synthetic price-comparison request per remaining configured target using the actual adapter and Mayura API. Each sent the 57-character source `Earlier price INR 56, latest INR 70. Check today’s price.`. Expected target Unicode script and both literal numbers 56 and 70 were checked.

| Language | Target script + both numbers | Request suffix |
|---|---|---|
| Punjabi (pa-IN) | pass | 16655c5c |
| Bengali (bn-IN) | pass | dc007d1f |
| Tamil (ta-IN) | pass | f3e1b16b |
| Telugu (te-IN) | pass | 052832bc |
| Marathi (mr-IN) | pass | 0fa8032a |
| Gujarati (gu-IN) | pass | 93e7d216 |
| Kannada (kn-IN) | pass | d40dd5b4 |
| Malayalam (ml-IN) | pass | 611c1fbd |
| Odia (od-IN) | pass | 415e3b30 |

All ten configured translation languages now have a successful live smoke, including Hindi above. This is not validation of translation quality, every phrase, end-to-end browser live mode for each language, or full UI localization. Currency names can be translated ambiguously in Bengali/Odia; the original INR numbers and receipt evidence remain authoritative. The nine further requests total 513 characters (~₹1.026 excluding tax at ₹2/1,000), making total estimated usage ~₹1.90 excluding tax. Not an account billing receipt. No further live calls needed for the demo. Reproduce only if you intend to spend credits: `node scripts/smoke-languages.mjs`.


## 5. Saaras v4 — one live receipt-reading smoke (25 Dec afternoon IST)

A local synthesized, clearly fictional English grocery receipt reading (14.484 seconds, 463,538-byte canonical mono 16kHz PCM WAV) was sent through the fixed adapter to `POST /speech-to-text`, model `saaras:v4`, mode `transcribe`, language `en-IN`. The returned transcript was:

> Fictional test receipt. Demo grocery store. Milk, sixty eight rupees. Rice, one hundred forty five rupees. Peas, seventy rupees. Discount, three rupees. Total, two hundred eighty rupees.

The smoke expected milk, 68 rupees and 280 rupees total; all three matched, including numbers in word form. This verifies one fictional English clip, not recognition quality across all accents/languages. Number words are not accepted as numeric evidence automatically; users verify against the printed receipt and can correct the editable text to digits or manually review evidence warnings. Source transcription is retained separately from edited text. Estimated incremental cost ₹0.118 at ₹0.49/min, excluding tax; total project smoke usage approximately ₹2.016 excluding tax. Actual billing/credit balance unverified. No additional paid requests are needed. Script: `scripts/smoke-voice.mjs`.


## 6. Bulbul v4 Flash — one live fictional comparison narration (25 Dec afternoon IST)

One 255-character deterministic English comparison script used price per unit INR 70 vs 56, historical difference INR 14, and the caution that this is historical, not actual saving. The exact adapter made one REST request with the participant-owned key, public `bulbul:v4-flash` model, `en-IN`, and documented narration voice. It returned 629,804 bytes of valid RIFF mono 16 kHz PCM16 WAV, duration 19.680 seconds; full FFmpeg audio decode succeeded and mean level was -16.8 dB. A local OpenAI Whisper base CPU English re-transcription matched the exact scripted sentences, including amounts 70, 56 and 14 rupees and the historical-only caution. This is a narrow offline machine check, not a human listener or general speech-fidelity benchmark. Hindi/Punjabi scripts were tested offline, not live. Local desktop and mobile-size browser playback checks used mocked WAV transport. No personal receipt text, product names, merchant names or identifiers were sent; only the bounded comparison script. Estimated incremental cost ₹0.51 at ₹2/1,000 characters, aggregate estimate ~₹2.53 excluding tax (not a billing statement). Script: `scripts/smoke-narration.mjs`. No additional calls necessary.
