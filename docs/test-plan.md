# Test and evaluator walkthrough

## Automated (actual)
`npm test` (Node built-in test runner): 56 passing tests, no live paid calls.
- Money parsing, malformed punctuation, calendar validity, integer paise reconciliation.
- Known sample ledger totals, session budget, item-level categories, exact historical opportunity amounts.
- Review requirement, adjustment and evidence checks, malformed item handling, duplicate blocking, unreviewed records excluded, zero-price exclusion, product and unit matching, Indic combining marks, fractional quantity rational math, formula-safe CSV; strict backup shape, bounded size, valid round-trip, duplicate/mismatch rejection, explicit restore, no secret fields.
- Mocked provider contracts: exact URLs, required key/consent, JSON output, token cap, request size, fixed product, no redirect, malformed output, sanitized errors.
- Translation supported language, OCR image/multipart, fixed job UUID, bounded polling behavior, incomplete result rejection, plain table normalization and raw transcript, keyless/cross-origin HTTP handler rejection.

### Production desktop verification (previous hosted build)

Chrome confirmed five receipts/₹1,670 spending/₹94 historical difference, evidence formula, no-confirm and mismatched-total save rejection, successful ₹280 fictional receipt save to six receipts/₹1,950, duplicate blocking, personal/demo isolation, historical-price checklist download, local JSON backup download and explicit restore. Hosted assets returned HTTP 200, a real keyless POST returned HTTP 401, and cross-origin POST returned HTTP 403. Nonempty and malformed backup cases were tested in automated tests, not an additional hosted upload. The published video captured the actual hosted workflow on the preceding build; it does not depict the new audio-output control.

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
