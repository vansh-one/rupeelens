# Test and evaluator walkthrough

## Automated (actual)
`npm test` (Node built-in test runner): 48 passing tests, no live paid calls.
- Money parsing, malformed punctuation, calendar validity, integer paise reconciliation.
- Known sample ledger totals, session budget, item-level categories, exact historical opportunity amounts.
- Review requirement, adjustment and evidence checks, malformed item handling, duplicate blocking, unreviewed records excluded, zero-price exclusion, product and unit matching, Indic combining marks, fractional quantity rational math, formula-safe CSV; strict backup shape, bounded size, valid round-trip, duplicate/mismatch rejection, explicit restore, no secret fields.
- Mocked provider contracts: exact URLs, required key/consent, JSON output, token cap, request size, fixed product, no redirect, malformed output, sanitized errors.
- Translation supported language, OCR image/multipart, fixed job UUID, bounded polling behavior, incomplete result rejection, plain table normalization and raw transcript, keyless/cross-origin HTTP handler rejection.

Local HTTP check: loopback dev server served the actual HTML at HTTP 200; keyless JSON POST to the real route returned HTTP 401 with a clear BYOK error. Syntax checked JS sources. In this cloud environment the browser endpoint did not reach the loopback dev server and the local Chromium wrapper pointed to an absent browser binary, so local interactive browser QA was unavailable. Initial hosted desktop Chrome verification succeeded at https://rupeelens-sarvam.vercel.app: five receipts/₹1,670/₹94 historical difference on load, source formula visible, no-confirm save blocked, mismatched total blocked, confirmed ₹280 fixture added (six receipts/₹1,950), duplicate blocked, personal empty and demo restored on switching. Seven hosted assets returned HTTP 200, real keyless POST HTTP 401 and cross-origin POST HTTP 403. Final hosted desktop deployment: opened app fresh (5 receipts, ₹1,670, ₹94 historical difference), successfully downloaded next-shop price checklist, switched to empty personal workspace, opened private JSON backup and downloaded empty test backup, selected that generated test file, verified preview (0 receipts, ₹0, ₹5,000 budget), confirmed that a restore without explicit consent is rejected and that an explicitly confirmed restore succeeds. Guide displays separate live product smoke-test evidence and privacy cautions. Nonempty and malformed backup cases are covered by automated tests, not an additional hosted upload. No actual mobile-browser pass claimed.

## Manual hosted UI checklist
1. Open root; confirm 5 receipts, ₹1,670 spending, ₹2,330 budget remaining, ₹94 historical differences.
2. Expand opportunity evidence; read latest and earlier dates/merchants, matching product/unit, mathematical formula, disclaimer. Export next-shop checklist.
3. Add receipt → Load fictional example. Review all rows, verify subtotal ₹283, discount ₹3, total ₹280; check review confirmation, save; new spend ₹1,950, receipts six.
4. Try an existing receipt; check duplicate warning, check confirmation, attempt save; remains blocked; count unchanged.
5. Try new example with edited printed total that does not reconcile (before saving only); should reject. Missing evidence warning must require an explicit note.
6. Use a personal workspace (empty); no fictional data mixed. Confirm manual entry and budget update. Return to fictional workspace; original session data preserved. Refresh: ledger resets to demo.
7. Export CSV; confirm readable columns, no secret/reference source text. View detail and remove a receipt from session; metrics recalculate. Use keyboard tab, Escape, mobile-sized viewport, no surprising horizontal page overflow (table may scroll inside card).
8. Personal mode: create a non-sensitive fictional test receipt manually, download a local JSON backup, inspect its private content, restore only after preview and confirmation. Test that malformed backup and duplicate rows are rejected, and existing ledger requires replacement confirmation.
9. Guide shows four real live smoke outcomes as distinct from fictional demo. With no key (and no explicit consent), live action does not call Sarvam. Settings allows forgetting key; never enter developer key in public screenshots. Live provider results have been independently tested using private optional scripts; there is no need to expend more credits on repeated paid calls.

## Scope
The actual live smoke results are in [live-evidence.md](live-evidence.md). No claim of model accuracy, real-market saving, user trial, independent financial validation or production certification.


### Spoken receipt path

- Offline unit tests validate exact canonical PCM header, duration samples, fixed multipart payload, key and consent guard, language allowlist and fail-closed response normalization.
- Chromium desktop 1440×850 and mobile-size 390×844 ran through the actual local UI and mock API transport: select fictional WAV, refuse without consent, set a fake session key, normalize PCM locally, assert the outbound route/clip, reset consent, open manual review with correct provenance, and return to speech source. This does not represent a live browser call; the live adapter smoke was performed separately.
