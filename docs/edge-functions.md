# Edge Functions — contract and error codes

All functions are `POST`, require `Authorization: Bearer <user JWT>`, and reply with JSON.

## Who checks the JWT

`supabase/config.toml` sets `verify_jwt = false` for every function, and each function
verifies the caller itself: `requireUser()` in `_shared/auth.ts` asks Supabase Auth to validate
the token and is the first call in every handler. A request without a valid user token gets
`401 UNAUTHORIZED` from the function.

Why: this project signs user tokens with an asymmetric **ES256** key, while the gateway's
`verify_jwt` check was built for the legacy shared secret. Verifying inside the function was
adopted **as a precaution**; a gateway failure with ES256 tokens was not reproduced or proven.
The consequence to remember: a new function has no protection unless it calls `requireUser()`
first.

## Error format

Errors always look like:

```json
{ "error": "Human readable message", "code": "MACHINE_CODE" }
```

The app reads `code` through `src/services/functionErrors.ts` (`EdgeFunctionError.code`).

## Error codes

| Code | HTTP | Meaning | Retry? |
|------|------|---------|--------|
| `METHOD_NOT_ALLOWED` | 405 | Not a POST | No |
| `UNAUTHORIZED` | 401 | Missing / invalid / expired JWT | Sign in again |
| `FORBIDDEN_PATH` | 403 | `storagePath` is not under `{your user id}/`, or contains `..`, empty segments, or unsafe characters | No |
| `INVALID_JSON` | 400 | Body is not JSON | No |
| `INVALID_REQUEST` | 400 | Body failed Zod validation (`details` included) | No |
| `PROMPT_REJECTED` | 400 | Notes/message matched the prompt-injection filter | Edit text |
| `RATE_LIMITED` | 429 | Per-user hourly limit reached (`Retry-After` header) | After header |
| `DAILY_LIMIT_REACHED` | 429 | The user's or the whole project's daily AI limit is reached; resets at 00:00 UTC | Next day |
| `IMAGE_NOT_FOUND` | 404 | Nothing at `storagePath` in `plant-images` | Re-upload |
| `INVALID_IMAGE` | 400 | The stored file's bytes are not a JPEG, PNG or WebP image, or it is over 10 MB | Choose another photo |
| `PLANT_NOT_FOUND` | 404 | `plantId` is missing, deleted, or belongs to someone else | No |
| `SCAN_NOT_FOUND` | 404 | `scanId` missing, deleted, or owned by someone else | No |
| `SCAN_PATH_MISMATCH` | 409 | `scanId` exists but belongs to a different image | No |
| `SCAN_IN_PROGRESS` | 409 | Same image is being analyzed right now (`Retry-After: 10`) | Yes |
| `CONVERSATION_NOT_FOUND` | 404 | Chat `conversationId` not yours / missing | No |
| `AI_PROVIDER_NOT_CONFIGURED` | 503 | No `AI_PROVIDER` / API key secret, unsupported provider, or key rejected (401/403) | After admin sets secrets |
| `AI_PROVIDER_RATE_LIMITED` | 503 | Provider returned 429 (`Retry-After`) | Yes |
| `AI_PROVIDER_ERROR` | 502 | Provider 5xx / network failure | Yes |
| `AI_TIMEOUT` | 504 | Provider slower than `AI_TIMEOUT_MS` (default 45000) | Yes |
| `AI_INVALID_RESPONSE` | 502 | Model output was not valid JSON or failed the schema | Yes |
| `STORAGE_DELETE_FAILED` | 500 | Image removal through the Storage API failed; nothing else was deleted | Yes |
| `INTERNAL_ERROR` | 500 | Anything else (details only in server logs) | Yes |

**No fake results:** on every `AI_*` error the scan row is set to `status = 'failed'` with
`error_message = <code>`, no `scan_results` row is written, and the response has no `analysis`.

## analyze-plant

Request (`supabase/functions/_shared/schemas.ts` → `analyzePlantRequestSchema`):

```json
{ "storagePath": "<uid>/<file>.jpg", "additionalPaths": ["<uid>/<file2>.jpg"], "scanId": "uuid?", "plantId": "uuid?", "userNotes": "string? (≤2000, trimmed to 500)", "cropType": "string? (≤60)", "locale": "en|te|hi?" }
```

`additionalPaths` (optional, at most 2) are more photos of the same plant. Each must be in the
caller's folder and different from the others; the photos together may be at most 15 MB. They are
stored in `scans.extra_paths`, and a retry uses the stored list, not the request. A scan counts
once against the rate limit however many photos it has, but every photo is sent to the AI
provider, so a three-photo scan can cost up to about three times as much image input.

`locale` selects the language of the AI's reply; any other value is `400 INVALID_REQUEST`.
`cropType` is the English crop name and goes through the same prompt filter as the notes.

Success:

```json
{ "scanId": "uuid", "analysis": { "schemaVersion": "1.0", "...": "..." }, "model": { "provider": "openai|gemini", "name": "..." }, "cached": false }
```

Idempotency: one active scan per `(user, storagePath)`. Repeating a request for an image that
already has a completed result returns that stored result with `cached: true` and does **not**
call the AI again. The stored payload is parsed with the analysis schema first: unexpected
fields are dropped, and a payload that does not validate is not returned (the image is
analyzed again). Failed scans may be retried. A scan stuck in `processing` for more than
2 minutes is treated as stale and may be retried. Only a request that is about to call the
AI counts toward the limits; cached replays do not. If the rate-limit check itself fails or returns an
unusable result, the request is refused (`500`) rather than allowed through.

Order of checks: JWT → JSON → schema → path ownership → consent → prompt filter → scan lookup →
plant ownership → image download → image type and size → hourly and daily limits → AI.

In the app these codes are turned into translated messages by `src/utils/errors.ts`
(`errorMessageKey`); the raw `error` text is never shown to the user.

## agricultural-assistant

Request: `{ "message": "string (1–4000)", "conversationId": "uuid?", "locale": "en|te|hi?", "plantContext": { "plantName": "?", "crop": "?" } }`.
Success: `{ "conversationId": "uuid", "reply": "string" }`. The function writes both chat
messages; clients can read them but cannot insert, update or delete `chat_messages` rows.

## translate-scan

Request: `{ "scanId": "uuid", "locale": "en|te|hi" }`. Success:
`{ "scanId": "uuid", "locale": "te", "analysis": { ... }, "cached": false }`.

Only readable text is sent to the AI. The assessment, severity and expert-advice flags come from the
original result, and a reply that drops or adds an item is refused (`AI_INVALID_RESPONSE`). Each
translation is saved in `scan_results.translations`, so a language is paid for once per scan.

## Checking accuracy

`supabase/functions/eval/evaluate-scans.ts` compares the AI with photos labelled by an expert. The
instructions are at the top of the file. It calls the paid AI service.

## Secrets (Edge only — never in the app)

| Secret | Purpose |
|--------|---------|
| `AI_PROVIDER` | `openai` (default) or `gemini` |
| `OPENAI_API_KEY` / `GEMINI_API_KEY` | Provider key |
| `OPENAI_VISION_MODEL`, `OPENAI_CHAT_MODEL` | Default `gpt-4o-mini` |
| `GEMINI_VISION_MODEL`, `GEMINI_CHAT_MODEL` | Default `gemini-3.5-flash-lite` (model names change — check Google AI Studio) |
| `AI_TIMEOUT_MS` | Provider timeout, default 45000 |
| `RATE_LIMIT_ANALYZE_PLANT`, `RATE_LIMIT_AGRICULTURAL_ASSISTANT`, `RATE_LIMIT_DELETE_SCAN`, `RATE_LIMIT_DELETE_ACCOUNT` | Per-hour limits (defaults 30 / 60 / 100 / 3) |
| `RATE_LIMIT_TRANSLATE_SCAN` | Per-hour translations, default 30 |
| `DAILY_LIMIT_ANALYZE_PLANT`, `DAILY_LIMIT_AGRICULTURAL_ASSISTANT`, `DAILY_LIMIT_TRANSLATE_SCAN` | Per user per day (defaults 60 / 120 / 60) |
| `GLOBAL_DAILY_LIMIT_ANALYZE_PLANT`, `GLOBAL_DAILY_LIMIT_AGRICULTURAL_ASSISTANT`, `GLOBAL_DAILY_LIMIT_TRANSLATE_SCAN` | Whole project per day (defaults 1000 / 2000 / 1000) |
| `ALLOWED_ORIGIN` | Website allowed to call the functions from a browser; default `*` |

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` are injected automatically by
Supabase (cloud and `supabase functions serve`).

## Runtime hardening

- **Pinned SDK:** `_shared/supabase.ts` and `supabase/functions/tests/deno.json` pin `npm:@supabase/supabase-js@2.119.0` so Edge deployments never pull an unreviewed version.
- **Safe error logging:** Catch blocks format errors through `describeError(err)` (`_shared/errors.ts`), which logs only a 300-char `name: message` summary and strips stack traces, causes, tokens, images, and upstream provider payloads.
- **Database helpers:** Every `public` SQL function pins `SET search_path = ''`, and `SECURITY DEFINER` RPCs (`check_and_increment_usage`, `delete_scan_cascade`, `delete_user_account`, `handle_new_user`) revoke `EXECUTE` from `PUBLIC`, `anon`, and `authenticated` (migrations `20260101000004` and `20261118174606`).

## Deletion

- `delete-scan` removes every photo of the scan (`storage_path` and `extra_paths`) with the Storage API only when its path is inside the
  caller's own folder and passes the same segment checks as `analyze-plant`. A stored path
  that points anywhere else is left untouched (so a forged row cannot delete another
  person's photo) and the scan row is still redacted. It then calls `delete_scan_cascade`
  (soft-deletes the scan, clears notes/AI summary fields, removes result + feedback).
- `delete-account` removes every object under `{uid}/` with the Storage API (names such as
  `.` or `..` are not followed), calls `delete_user_account` (removes all rows), revokes
  refresh tokens on every device (`signOut` global), then `auth.admin.deleteUser`
  (cascades the profile). Access tokens already issued stay valid until they expire; with
  the profile gone they cannot read or create rows.
- A new assistant conversation is created only after the model replies, so an AI failure
  does not leave an empty chat.
- Supabase blocks direct SQL `DELETE` on `storage.objects`, so the SQL helpers no longer touch storage.
- The SQL helpers are executable **only** by `service_role` (migration `20260101000004`), verified across the catalog by `tests/db/security.hardening.test.ts`.

## Tests

```bash
npm run test:edge        # Deno: handler + AI provider + error logging (mocked fetch, no keys, no network to AI)
npm run typecheck:edge   # deno check of all functions + tests
npm run test:integration -- --functions   # live, needs Docker + `npx supabase functions serve`
```
