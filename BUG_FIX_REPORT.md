# AgriVision AI — bug-fix report

> **Historical report from November 2026.** Parts are out of date (for example, Google sign-in, profile photos and CI now exist). See the README and `docs/` for the current state.

Date: 19 Nov 2026. Machine: Windows, PowerShell, repo `C:\Users\yashwitha\agri`.

This pass inspected the app, Edge Functions, and tests, then changed source where a bug could be reproduced from the code and covered by an automated test. It did not commit, push, deploy, reset a database, or call a live AI provider. No phone or emulator was available (`adb` is not installed). Docker is not installed, so `npm run test:integration` was not run.

Status words: FIXED AND VERIFIED, FIXED BUT NOT FULLY VERIFIED, FAILED, BLOCKED, NOT TESTED.

## Bugs fixed in this pass

### BUG-1 — Analyse stays disabled after leaving the analysis screen

- **Severity:** P1
- **Feature:** Plant scan preview
- **Error message:** None. The Analyse button stays in the loading/disabled state.
- **Reproduction:** Open a photo preview, tap Analyse, then cancel the analysis or go back from the failure screen. The preview is still on the stack with `pendingAction` set to `analyze`, so Analyse, Save draft, and Choose another stay disabled.
- **Root cause:** `app/scan/preview.tsx` set an action lock before navigating to `/scan/analyzing` and released it only when consent failed or an exception was thrown. A normal push left the lock set for the lifetime of that screen.
- **Affected files:** `app/scan/preview.tsx`, `tests/scan.flow.test.tsx`
- **Fix:** When the preview is focused again, the lock and pending action are cleared. A second tap while the screen is still in front is still ignored. `useFocusEffect` does that in the app. The Jest mock records the callback so the test can simulate the return.
- **Regression test:** `lets Analyse be pressed again after returning from the analysis screen` in `tests/scan.flow.test.tsx`. The older double-tap test still expects a single navigation.
- **Verification:** `npx jest tests/scan.flow.test.tsx --ci --watchAll=false` — 10 passed. Full `npm test -- --ci --watchAll=false` — 33 suites, 244 tests, 0 failed.
- **Final status:** FIXED AND VERIFIED

### BUG-2 — A lost scan-insert race spent the hourly allowance

- **Severity:** P2
- **Feature:** `analyze-plant` rate limit
- **Error message:** `429 RATE_LIMITED` on a later real analysis, or `409 SCAN_IN_PROGRESS` after the allowance was already incremented.
- **Reproduction:** Two analyses for the same storage path pass the “no active scan” check. One insert wins. The other hits the unique index (`23505`) and returns 409. Before this pass, `enforceRateLimit` ran before `createScan`, so the loser had already consumed a slot. Moving the charge to after the insert without deleting that row would have left a `processing` scan while the app deletes the photo on 429.
- **Root cause:** The allowance was incremented before this request owned the scan row. `createScan` returns null on a unique conflict, and the client treats `RATE_LIMITED` as “no scan was created” and deletes the upload.
- **Affected files:** `supabase/functions/analyze-plant/handler.ts`, `supabase/functions/analyze-plant/store.ts`, `supabase/functions/tests/analyze-plant-handler_test.ts`
- **Fix:** An existing scan is charged, then marked processing. A new scan is inserted first. A unique conflict returns 409 with no charge and no row. If the new row is inserted and the allowance then rejects the request, that row is deleted before the 429 is returned. Any other failure after the insert marks the scan failed so a transient database error does not leave it stuck in `processing`. Cached results, in-progress scans, missing plants, and rejected files still do not consume a slot.
- **Regression test:** Deno: “concurrent insert conflict returns 409 SCAN_IN_PROGRESS” asserts `rateLimitCalls.length === 0`. “rate limited user gets 429” asserts the new row is removed. “a rate limit on an existing failed scan leaves that scan in place” asserts a retry of a failed scan is not deleted.
- **Verification:** `npm run test:edge` — 76 passed, 0 failed (34 AI-provider, 39 analyze-plant handler, 3 error helper). `npm run typecheck:edge` — exit 0.
- **Final status:** FIXED AND VERIFIED

### BUG-3 — A split Gemini chat reply kept only the last text part

- **Severity:** P2
- **Feature:** Agricultural assistant (Gemini)
- **Error message:** None. The saved reply was shorter than the model output. A thought part was already ignored; any earlier answer part was dropped too.
- **Reproduction:** Gemini `generateContent` returns `candidates[0].content.parts` with `thought: true` plus two answer strings. `geminiAnswerText` returned only the last string. Chat used that helper.
- **Root cause:** One helper served both JSON analysis and chat. Analysis must keep the last part so a preamble is not concatenated onto the JSON. Chat must keep every non-thought part.
- **Affected files:** `supabase/functions/_shared/aiProvider.ts`, `supabase/functions/tests/ai-provider_test.ts`
- **Fix:** Analysis still uses the last non-thought part. Chat joins every non-thought part and still skips parts with `thought: true`.
- **Regression test:** Deno: “Gemini chat keeps every answer part and skips thoughts”. The existing “Gemini skips a thought part and parses the JSON answer” test still passes.
- **Verification:** `npm run test:edge` — 76 passed, including that new test. No live Gemini request was made.
- **Final status:** FIXED AND VERIFIED

## Already in the working tree, re-checked

These edits were uncommitted at the start of this pass. They were not rewritten. Tests that cover them passed again.

### BUG-4 — Signup and reset emails rewrote a public https origin

- **Severity:** P1
- **Feature:** Auth email links
- **Error message:** The mail client opened `agrivision://...` even when `Linking.createURL` had produced a non-loopback `http:` or `https:` URL.
- **Root cause:** `emailRedirectUrl` kept only `exp`, `exps`, and `agrivision`. Every other URL, including a deployed web origin, was replaced.
- **Affected files:** `src/utils/authLinks.ts`, `src/services/auth.ts`, `tests/authLinks.test.ts`
- **Fix already present:** `http` and `https` are kept when the host is not loopback (`localhost`, `127.0.0.1`, `::1`, `0.0.0.0`). Loopback web and Expo Go URLs still become `agrivision://`.
- **Regression test:** `tests/authLinks.test.ts`, included in the Jest run.
- **Verification:** Jest 244 passed. A mail client was not opened.
- **Final status:** FIXED AND VERIFIED

### BUG-5 — Cached and rejected scans consumed the hourly allowance

- **Severity:** P1
- **Feature:** `analyze-plant`
- **Error message:** `429 RATE_LIMITED` instead of a saved result, or a slot spent on a missing plant or a non-image.
- **Root cause:** `enforceRateLimit` ran before the cache, in-progress, plant, and image checks.
- **Affected files:** `supabase/functions/analyze-plant/handler.ts`, `supabase/functions/tests/analyze-plant-handler_test.ts`
- **Fix already present:** Those checks return before the allowance is incremented. BUG-2 closes the remaining insert-race hole.
- **Verification:** Deno handler tests, including “repeating the same request” (`rateLimitCalls.length === 1`) and “a cached result is returned when the user is already over the rate limit”. `npm run test:edge` — 76 passed.
- **Final status:** FIXED AND VERIFIED

### BUG-6 — A failed message insert left a new empty conversation

- **Severity:** P1
- **Feature:** Agricultural assistant
- **Error message:** The function returned 500 and the new `conversations` row stayed with no messages.
- **Root cause:** The conversation was inserted after the model replied. The following `chat_messages` insert was not rolled back.
- **Affected files:** `supabase/functions/agricultural-assistant/index.ts`
- **Fix already present:** If this request created the conversation and the message insert fails, that conversation is deleted for the same user. A rollback error is logged with `describeError`. An existing conversation is not deleted.
- **Regression test:** None. No test forces the message insert to fail.
- **Verification:** `npm run typecheck:edge` passed. The function was not called against a live project.
- **Final status:** FIXED BUT NOT FULLY VERIFIED

### BUG-7 — Gemini thought text was parsed as the plant JSON, and the default model name was stale

- **Severity:** P1 for a Gemini deployment
- **Feature:** Plant analysis and chat provider
- **Error message:** `AI_INVALID_RESPONSE`, or HTTP 404 from `gemini-2.5-flash` for a key that has not used that model.
- **Root cause:** The first `parts[0].text` can be a thought. The previous default model was `gemini-2.5-flash`.
- **Affected files:** `supabase/functions/_shared/aiProvider.ts`, `supabase/functions/tests/ai-provider_test.ts`
- **Fix already present:** Thought parts are skipped. The default model is `gemini-3.5-flash-lite` unless `GEMINI_VISION_MODEL` or `GEMINI_CHAT_MODEL` is set. BUG-3 keeps the full chat answer.
- **Verification:** Deno tests with a fake `fetch`. No live Gemini call, so the model id was not confirmed against Google in this pass.
- **Final status:** FIXED BUT NOT FULLY VERIFIED

## Second pass — adversarial review

This pass did not treat the section above as evidence. The recent fixes were re-read and the tests that cover them were run again. Three more defects were confirmed and fixed. The app is not declared bug-free: device flows, Docker integration, and a live AI call are still untested.

### Regression check of the earlier fixes

- Analyse can be pressed again after returning from the analysis screen. Jest `lets Analyse be pressed again after returning from the analysis screen` passed.
- A lost insert race still does not charge the allowance, a 429 still removes the new scan row, and a rate limit on an existing failed scan still keeps that row. Deno handler tests passed (78 total, 0 failed).
- Gemini still skips thought parts. A follow-up defect in that filter is BUG-10 below.
- Public `https` email redirects, cached-scan rate limiting, and the empty-chat rollback were not rewritten. Jest and `npm run typecheck:edge` passed. BUG-6 still has no test that forces the message insert to fail.

### BUG-8 — Offline drafts never retry while the phone stays online

- **Severity:** P1
- **Feature:** Offline scan queue
- **Error message:** None. After `429 RATE_LIMITED` or a dropped network request, the draft stays on the device and is not sent again until the connection, account, or language changes.
- **Reproduction:** Sign in, save a draft, come online, and have `analyze-plant` return 429. `useOfflineSync` breaks out of the queue and sets `running` back to false. Its effect dependencies do not change, so it does not start another pass.
- **Root cause:** "Try again later" was only a `break`. Nothing scheduled a later pass.
- **Affected files:** `src/hooks/useOfflineSync.ts`, `src/constants/config.ts`, `tests/offline.sync.hook.test.tsx`
- **Fix:** After a temporary failure the hook waits `offlineRetryMs` (30 seconds) and runs the queue again. Logging out or losing the connection clears that timer. A second draft is not sent in the same pass after a rate limit, so the rest of the queue is not pushed into the same failure.
- **Regression test:** `sends a rate-limited draft again while the connection stays up`. The upload is called once, not again at 29.999 seconds, and again at 30 seconds.
- **Verification:** That test passed inside `npm test -- --ci --watchAll=false` (35 suites, 246 tests, 0 failed).
- **Final status:** FIXED AND VERIFIED

### BUG-9 — Leaving the preview during consent still opened analysis

- **Severity:** P1
- **Feature:** Scan preview
- **Error message:** None. Android back is not blocked on the preview. The Analyse button is disabled while consent is saved, but the hardware back button is not.
- **Reproduction:** Tap Analyse before consent has been stored, leave the preview while `grant()` is still in flight, then let `grant()` resolve. `pushOnce('/scan/analyzing')` still ran.
- **Root cause:** The in-flight tap checked only that the component was mounted. Covering or popping the screen does not always unmount it before the promise resolves. The earlier focus unlock also cleared the lock on every focus, including a focus event that arrived before navigation.
- **Affected files:** `app/scan/preview.tsx`, `tests/scan.flow.test.tsx`, `tests/scan.preview.leave.test.tsx`
- **Fix:** Blur increments a generation and clears the lock. The tap navigates only if that generation is unchanged. Returning to the preview unlocks the buttons. Saving a draft uses the same generation so a late success does not send the user to History after they have left.
- **Regression test:** `tests/scan.preview.leave.test.tsx` (`does not open analysis after the preview is left while consent is still saving`). `lets Analyse be pressed again after returning from the analysis screen` still expects a second navigation only after the screen is left.
- **Verification:** Both tests passed in the Jest run above (246 passed).
- **Final status:** FIXED AND VERIFIED

### BUG-10 — Gemini dropped a space-only part and a JSON object split across parts

- **Severity:** P2
- **Feature:** Gemini plant analysis and chat
- **Error message:** Chat text such as `Waterearly` instead of `Water early`, or `AI_INVALID_RESPONSE` when one JSON object arrived in two parts.
- **Reproduction:** A fake Gemini response with parts `Water`, ` `, `early.` returned `Waterearly` because blank-after-trim parts were removed. A `healthy.json` fixture split at the first comma failed `JSON.parse` on the last part alone.
- **Root cause:** BUG-3 kept every non-empty trimmed part and, for analysis, only the last part. A part that is only a space was treated as empty. A JSON object split across parts never reached the parser as one string.
- **Affected files:** `supabase/functions/_shared/aiProvider.ts`, `supabase/functions/tests/ai-provider_test.ts`
- **Fix:** Chat keeps any part with length greater than zero, including a single space, then trims the joined reply. Analysis still prefers the last non-blank part. If that part is not valid JSON and there is more than one part, the parts are joined and parsed. If the join also fails, the original parse error is thrown. Thought parts are still ignored.
- **Regression test:** `Gemini chat keeps a space-only part so words are not glued`. `Gemini analysis joins a JSON object that was split across parts`. The existing thought-part test still passed.
- **Verification:** `npm run test:edge` — 78 passed, 0 failed. No live Gemini request was made.
- **Final status:** FIXED AND VERIFIED

### Investigated and not changed

- Gemini 3 thought signatures. Google's current guidance says a text reply may include a signature and sending it back is recommended, but omitting it does not return 400 unless the response contains a function call. This app does not use function calls, and the signature is not stored. No code change.
- `npm audit` was not run again. Dependencies did not change. The previous result remains 22 moderate, 0 high, 0 critical.
- `npx expo-doctor` and `npx expo install --check` were not run again. Native dependencies did not change. The previous results remain 20/20 and "Dependencies are up to date".
- No Android or iOS bundle was exported. `adb` and `docker` are still not installed.

## Checked and not changed

- TypeScript (`npm run typecheck`, `npm run typecheck:edge`) and ESLint (`npm run lint`) reported no errors in both passes.
- First pass: Jest 244, PGlite 115, Deno 76. Second pass: Jest 246, PGlite 115, Deno 78. All exited 0.
- `npx expo-doctor`: 20/20. `npx expo install --check`: dependencies are up to date.
- `npm audit`: 22 moderate, 0 high, 0 critical. They come from `minimatch` and `glob` through Expo fingerprint tooling and Jest 30. `npm audit fix --force` was not run. That fix path downgrades Expo or Jest a major version.
- A search of source for `service_role` values, provider keys, and committed secrets found names in docs, tests, and env examples only. No secret value is recorded here.
- Auth links still exchange only a PKCE `code`. `access_token` and `token_hash` stay ignored.
- Failed AI results are still stored as failed scans and are not returned as a successful analysis.
- Demo mode is still labelled and is not written as a real scan.

## Unresolved

| Item | Severity | Status | Why it remains |
| --- | --- | --- | --- |
| Transitive `minimatch` / `glob` advisories (22 moderate) | P3 | NOT TESTED as an app exploit | Fixing them means downgrading Expo or Jest. Not applied. |
| `npm run test:integration` | — | BLOCKED | `docker` is not installed. |
| Camera, gallery, email link, reminder, and delete-account on a device | P1 to confirm in the field | NOT TESTED | `adb` is not installed. No emulator or phone was attached. |
| Live Supabase project matches these migrations and functions | — | NOT TESTED | No `supabase` deploy or live query was run. |
| Gemini model id `gemini-3.5-flash-lite` against the configured key | P1 if that project uses Gemini | NOT TESTED | No provider key was sent. |

## Summary

The first pass fixed BUG-1 through BUG-3 and re-checked BUG-4 through BUG-7. The second pass fixed BUG-8 through BUG-10. Counts below are for both passes together.

| | Count |
| --- | ---: |
| Confirmed bugs fixed in these passes | 6 |
| Of those, verified by an automated test in the second-pass suite | 6 |
| Earlier uncommitted fixes left in place | 4 |
| Of those, fully covered by an automated test | 2 |
| Of those, type-checked only | 2 (BUG-6, and the live model id in BUG-7) |
| Failed fixes | 0 |
| Security issues confirmed in application code | 0 |
| Unresolved dependency advisories | 22 moderate, 0 high, 0 critical |
| The application is not bug-free | Device, Docker, and live AI flows were not executed |

### Files modified

First pass:

- `app/scan/preview.tsx`
- `tests/scan.flow.test.tsx`
- `supabase/functions/analyze-plant/handler.ts`
- `supabase/functions/analyze-plant/store.ts`
- `supabase/functions/tests/analyze-plant-handler_test.ts`
- `supabase/functions/_shared/aiProvider.ts`
- `supabase/functions/tests/ai-provider_test.ts`

Second pass, in addition to further edits in `app/scan/preview.tsx`, `tests/scan.flow.test.tsx`, and `supabase/functions/_shared/aiProvider.ts`:

- `src/hooks/useOfflineSync.ts`
- `src/constants/config.ts`
- `tests/offline.sync.hook.test.tsx`
- `tests/scan.preview.leave.test.tsx`
- `supabase/functions/tests/ai-provider_test.ts`
- `BUG_FIX_REPORT.md`

The working tree also still has the earlier uncommitted edits in `src/utils/authLinks.ts`, `src/services/auth.ts`, `tests/authLinks.test.ts`, `supabase/functions/agricultural-assistant/index.ts`, `.gitignore`, `APP_AUDIT_REPORT.md`, and `docs/edge-functions.md`. Those were not reverted.

### Commands and results

First pass, after BUG-1 to BUG-3:

| Command | Result |
| --- | --- |
| `npm run typecheck` | Exit 0 |
| `npm run lint` | Exit 0 |
| `npm test -- --ci --watchAll=false` | Exit 0. 33 suites, 244 tests, 0 failed |
| `npm run test:db` | Exit 0. 2 suites, 115 tests (PGlite) |
| `npm run typecheck:edge` | Exit 0 |
| `npm run test:edge` | Exit 0. 76 passed, 0 failed |
| `npx expo-doctor` | Exit 0. 20/20 |
| `npx expo install --check` | Exit 0. Dependencies are up to date |
| `npm audit` | Exit 1 from the audit tool. 22 moderate, 0 high, 0 critical. Packages were not changed |

Second pass, after BUG-8 to BUG-10:

| Command | Result |
| --- | --- |
| `npm run typecheck` | Exit 0 |
| `npm run lint` | Exit 0 |
| `npm test -- --ci --watchAll=false` | Exit 0. 35 suites, 246 tests, 0 failed |
| `npm run test:db` | Exit 0. 2 suites, 115 tests (PGlite) |
| `npm run typecheck:edge` | Exit 0 |
| `npm run test:edge` | Exit 0. 78 passed, 0 failed |
| `npx expo-doctor` | Not re-run. Dependencies were not changed |
| `npx expo install --check` | Not re-run. Dependencies were not changed |
| `npm audit` | Not re-run. Dependencies were not changed |
| `npm run test:integration` | Not run. `docker` is not recognized |
| `adb devices -l` | Not run. `adb` is not recognized |

No Android or iOS bundle was exported. No store build was started. Passing tests are not evidence that a signed-in camera scan, an email link, or a live model call works.
