# Test and evaluator walkthrough

## Automated (actual)
`npm test` (Node built-in test runner): 82 passing tests, no live paid calls.
- Money parsing, malformed punctuation, calendar validity, integer paise reconciliation.
- Known sample ledger totals, session budget, item-level categories, exact historical opportunity amounts.
- Review requirement, adjustment and evidence checks, malformed item handling, duplicate blocking, unreviewed records excluded, zero-price exclusion, product and unit matching, Indic combining marks, fractional quantity rational math, formula-safe CSV; strict backup shape, bounded size, valid round-trip, duplicate/mismatch rejection, explicit restore, no secret fields.
- Mocked provider contracts: exact URLs, required key/consent, JSON output, token cap, request size, fixed product, no redirect, malformed output, sanitized errors.
- Translation supported language, OCR image/multipart, fixed job UUID, bounded polling behavior, incomplete result rejection, plain table normalization and raw transcript, keyless/cross-origin HTTP handler rejection.

### Production desktop verification (previous hosted build)

Chrome confirmed five receipts/₹1,670 spending/₹94 historical difference, evidence formula, no-confirm and mismatched-total save rejection, successful ₹280 fictional receipt save to six receipts/₹1,950, duplicate blocking, personal/demo isolation, historical-price checklist download, local JSON backup download and explicit restore. Hosted assets returned HTTP 200, a real keyless POST returned HTTP 401, and cross-origin POST returned HTTP 403. Nonempty and malformed backup cases were tested in automated tests, not an additional hosted upload. The latest published video captures the five-product hosted workflow on the preceding build; it does not depict these new local planner and evidence-tour additions.

### Local desktop and mobile-size verification

The Node loopback server served actual HTML at HTTP 200 and keyless API POST returned HTTP 401. Local browser checks of the spoken receipt and read-aloud paths exercised the real app UI with mocked provider transport (not the participant's key or the production deployment). The mobile checks use a 390×844 Chromium viewport, not a physical iOS or Android phone.

## Manual hosted UI checklist
1. Open root; confirm 5 receipts, ₹1,670 spending, ₹2,330 budget remaining, ₹94 historical differences.
2. Expand opportunity evidence; read latest and earlier dates/merchants, matching product/unit, mathematical formula, disclaimer. Export next-shop checklist.
3. Add receipt → Load fictional example. Review all rows, verify subtotal ₹283, discount ₹3, total ₹280; check review confirmation, save; new spend ₹1,950, receipts six.
4. Try an existing receipt; check duplicate warning, check confirmation, attempt save; remains blocked; count unchanged.
5. Try new example with edited printed total that does not reconcile (before saving only); should reject. Missing evidence warning must require an explicit note.
6. Use a personal workspace (empty); no fictional data mixed. Confirm manual entry and budget update. Return to fictional workspace; original session data preserved. Refresh: ledger resets to demo.
7. Export CSV; confirm readable columns, no secret/reference source text. View detail and remove a receipt from session; metrics recalculate. Use keyboard tab, Escape, mobile-sized viewport, no surprising horizontal page overflow (table may scroll inside card).
8. Personal mode: create a non-sensitive fictional test receipt manually, download a local JSON backup, inspect its private content, restore only after preview and confirmation. Test that malformed backup and duplicate rows are rejected, and existing ledger requires replacement confirmation.
9. Guide shows five confirmed live smoke outcomes as distinct from fictional demo. With no key (and no explicit consent), live action does not call Sarvam. Settings allows forgetting key; never enter developer key in public screenshots. Confirmed live provider results were tested using private optional scripts; distinguish new offline-only features from those with actual live evidence.
10. Select **Listen to this comparison**. Confirm product and merchant labels never enter the read-aloud request, switch preview languages, reject without consent/key, require an explicit generation request, play/replay returned WAV, and close or change language to discard the temporary clip.

## Scope
The actual live smoke results are in [live-evidence.md](live-evidence.md). No claim of model accuracy, real-market saving, user trial, independent financial validation or production certification.


### Spoken receipt path

- Offline unit tests validate exact canonical PCM header, duration samples, fixed multipart payload, key and consent guard, language allowlist and fail-closed response normalization.
- Chromium desktop 1440×850 and mobile-size 390×844 ran through the actual local UI and mock API transport: select fictional WAV, refuse without consent, set a fake session key, normalize PCM locally, assert the outbound route/clip, reset consent, open manual review with correct provenance, and return to speech source. This does not represent a live browser call; the live adapter smoke was performed separately.


### Selected-comparison read-aloud (Bulbul)

- Eight new offline tests check deterministic English, Hindi and Punjabi scripts, correct integer-paise wording and historical-only disclaimer, exact public REST endpoint/model/voice ID, key and consent guards, strict numeric-only request shape (no arbitrary text), output count, bounded base64/WAV PCM parsing and malformed responses.
- Browser checks use the actual local app and explicitly mocked WAV response: preview, consent/key guard, exact payload, local playback and replay, language switching, dialog cleanup, mobile-size layout, and narrowly scoped `media-src 'self' blob:` policy. No live result or device-native mobile browser is implied by these checks.


### Day-two local improvements (unpublished)

Twelve additional dependency-free tests cover same-day latest-date ambiguity, punctuation-preserving identity matching, adversarial package-size/quantity numeric evidence, duplicate quote warnings, nine Indic numeral scripts and strict grouping, actual fixture cart math (₹451 quoted subtotal, ₹1,879 remaining after quoted amounts), fractional quantities, malformed/duplicate/unavailable rows, partial export, exact rational price comparisons and honest tour labels. No paid calls.

Browser regression: run `python3 scripts/test-day2-ui.py` with Playwright and installed Chromium on a supported computer. This exercises the actual loopback app at desktop and mobile-sized viewports, keyboard/focus, tour disclosures, authored sample, manual shelf quote edits, partial budget calculation, receipt provenance and TXT export, workspace isolation, and no paid provider requests. Actual local headless Chromium checks passed at 1440×850 and 390×844: no-key tour and sample review, planner math (₹451 quoted, ₹1,879 remaining), invalid quantity/partial quote, keyboard Escape and input focus, reference receipt detail, TXT export, workspace isolation, zero `/api/sarvam` requests, zero page JavaScript errors and no horizontal overflow. Screenshots reviewed. This was not a physical phone, Safari or a production deployment; the browser was a temporary QA-only package and not added to runtime dependencies.


### Follow-up backup migration and translation consistency (unpublished)

Fourteen new offline tests cover accepted clean v1 input, newly tightened old evidence warnings, one-time per-receipt confirmations and notes, multiple-receipt atomic verification, note/source preservation with v2 round-trip, v1-invalid and v2-invalid input fail-closed, duplicate/shape/totals rejection, note bounds, legacy old vs newly duplicated quote distinctions, Indic-digit policy migration, complete bounded translation text, exact one-use consent and stale delayed response rejection.

Actual loopback Chromium at 1440×850 and 390×844 passed `python3 scripts/test-followup-ui.py`: four intentionally mocked translation calls per viewport, no provider calls; visible input equals posted immutable selection, old response ignored after language/mode/ledger changes, consent reset after key and request. Actual local file preview and legacy per-receipt note/confirmation branches tested, invalid totals rejected without altering the ledger, switching files resets all confirmations, v2 export preserves prior and new notes. Mobile-sized Chromium, not physical iOS or Android.
