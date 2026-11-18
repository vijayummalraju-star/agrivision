# Edge Functions — contract and error codes

All functions are `POST`, require `Authorization: Bearer <user JWT>`, and reply with JSON.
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
| `IMAGE_NOT_FOUND` | 404 | Nothing at `storagePath` in `plant-images` | Re-upload |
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
{ "storagePath": "<uid>/<file>.jpg", "scanId": "uuid?", "plantId": "uuid?", "mimeType": "image/jpeg?", "userNotes": "string? (≤2000, trimmed to 500)" }
```

Success:

```json
{ "scanId": "uuid", "analysis": { "schemaVersion": "1.0", "...": "..." }, "model": { "provider": "openai|gemini", "name": "..." }, "cached": false }
```

Idempotency: one active scan per `(user, storagePath)`. Repeating a request for an image that
already has a completed result returns that stored result with `cached: true` and does **not**
call the AI again. Failed scans may be retried. A scan stuck in `processing` for more than
2 minutes is treated as stale and may be retried. Every call (including cached replays)
counts toward the hourly rate limit.

Order of checks: JWT → JSON → schema → path ownership → prompt filter → rate limit → scan
lookup → image download → AI.

## Secrets (Edge only — never in the app)

| Secret | Purpose |
|--------|---------|
| `AI_PROVIDER` | `openai` (default) or `gemini` |
| `OPENAI_API_KEY` / `GEMINI_API_KEY` | Provider key |
| `OPENAI_VISION_MODEL`, `OPENAI_CHAT_MODEL` | Default `gpt-4o-mini` |
| `GEMINI_VISION_MODEL`, `GEMINI_CHAT_MODEL` | Default `gemini-2.5-flash` (model names change — check Google AI Studio) |
| `AI_TIMEOUT_MS` | Provider timeout, default 45000 |
| `RATE_LIMIT_ANALYZE_PLANT`, `RATE_LIMIT_AGRICULTURAL_ASSISTANT`, `RATE_LIMIT_DELETE_SCAN` | Per-hour limits (defaults 30 / 60 / 100) |

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` are injected automatically by
Supabase (cloud and `supabase functions serve`).

## Deletion

- `delete-scan` removes the image with the Storage API, then calls `delete_scan_cascade`
  (soft-deletes the scan, removes result + feedback).
- `delete-account` removes every object under `{uid}/` with the Storage API, calls
  `delete_user_account` (removes all rows), then `auth.admin.deleteUser` (cascades the profile).
- Supabase blocks direct SQL `DELETE` on `storage.objects`, so the SQL helpers no longer touch storage.
- The SQL helpers are executable **only** by `service_role` (migration `20260101000004`).

## Tests

```bash
npm run test:edge        # Deno: handler + AI provider (mocked fetch, no keys, no network to AI)
npm run typecheck:edge   # deno check of all functions + tests
npm run test:integration -- --functions   # live, needs Docker + `npx supabase functions serve`
```
