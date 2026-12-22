# AgriVision AI — mobile UI re-audit

> **Historical report from November 2026.** Parts are out of date (for example, Google sign-in, profile photos and CI now exist). See the README and `docs/` for the current state.

Independent re-check after the UI fix wave. The earlier logs were treated as claims. Every finding below was checked in the current source.

Verification labels:

- **automated test** — Jest asserted the behaviour
- **code review only** — read in source, not executed on a device
- **not verified** — needs a phone or emulator

No Android emulator was attached. `adb devices -l` (SDK `platform-tools\adb.exe`) returned an empty list twice. No viewport, font scale, locale, or screen reader was exercised. Jest cannot measure a 320 dp layout.

## Screens inspected

Code review of every route:

- Gate: `app/index.tsx`, `app/+not-found.tsx`
- Onboarding: `app/onboarding/index.tsx`
- Auth: login, register, verify, forgot-password, reset-password
- Tabs: Home, My Plants, Scan, History, Profile, and `app/(tabs)/_layout.tsx`
- Scan: capture, preview, analysing, result
- Plants: new, details, edit
- Diseases: library, details
- Assistant: list, chat
- Reminders: list, new
- Settings: settings, edit profile, change password, feedback
- Legal: privacy, terms, about

Shared shell: `Screen`, tab bar, headers, buttons, inputs, cards, chips, lists.

## Problems

### Already fixed before this pass (re-checked, left in place)

| ID | Severity | What | How checked |
|---|---|---|---|
| S1 | Critical | Analyse and the photo buttons could run twice | Code review of the locks in `app/scan/preview.tsx` and `usePhotoPicker`. Automated test `tests/scan.flow.test.tsx` still passes |
| C1–C6 | High | Contrast, 48 dp targets, button loading, card actions, text line height, password toggle | Code review of `src/theme` and `src/components/ui`. Existing `tests/ui.*.test.ts(x)` still pass |
| L1–L5, L8, L9 | High | Safe area once, opaque headers, keyboard math, tab inset, auth redirect, singular routes | Code review of `Screen`, `useScreenMetrics`, tab layout. Automated tests `tests/layout.screen.test.tsx`, `tests/layout.metrics.test.ts`, `tests/navigation.*.test.ts` |
| A1, A3, A4 | High | Onboarding page size, notification row, two-step delete | Code review. Automated test `tests/account.ui.test.tsx` still in the suite |
| S2–S5 | High | Preview aspect, recovered camera photo, Scan tab instead of a second capture, hardware back during analysis | Code review. Covered by `tests/scan.flow.test.tsx` |
| G1–G7 | High | Chat send lock, `pushOnce`, chat footer, list bottom inset, separate delete, save locks, list `flex: 1` | Code review of assistant, plants, reminders. Assistant list test still passes |

### Found in this re-audit

| ID | Severity | Screen | Root cause | Fix | Verified |
|---|---|---|---|---|---|
| Q1 | High | History, disease library | Search sat under drafts or the disclaimer. Those lists did not shrink for the keyboard, so on a short Android screen the field could sit under it | Search is the first header control and scrolls to the top on focus. `Screen` `avoidKeyboard` shrinks the list | Automated test: `tests/scan.flow.test.tsx`, `tests/qa.ui.test.tsx`. On-device keyboard: not verified |
| Q2 | High | Five-tab bar | Labels were one line at 11/14 inside a 64 dp bar. Telugu “నా మొక్కలు” and Hindi “मेरे पौधे” and a large font scale would clip | Two lines, 12/16, scale cap 1.25. Bar content height is 76, plus up to 10 dp as the font scale rises to 1.25. Active tab is heavier, not only a different colour | Automated test: `tests/layout.metrics.test.ts` (height math). Fitting on a 320 dp phone: not verified |
| Q3 | Medium | Scan cards, tips, badges, result bullets, analysing steps, home tip | Text beside an icon had `flex` but no `minWidth: 0`, so a long title can overflow on Android | `minWidth: 0` on those text columns | Code review only |
| Q4 | Medium | Add plant, edit plant, new reminder | Save sat at the end of a long scrolling form, so the keyboard and a short screen hid it | Save is in the `Screen` footer, above the keyboard and the system navigation inset. Plant form still saves once | Plant double-submit: automated test `tests/garden.forms.test.tsx` (inline button). Footer placement: code review only |

## Files changed in this pass

- `src/components/ui/Screen.tsx` — `avoidKeyboard`, `shouldLiftForKeyboard`
- `src/constants/layout.ts` — tab content height 76
- `src/components/navigation/tabBarMetrics.ts` — font-scale growth
- `src/components/navigation/TabBarLabel.tsx` — two-line labels
- `app/(tabs)/_layout.tsx` — passes the system font scale
- `app/(tabs)/history.tsx`, `app/diseases/index.tsx` — search order and keyboard
- `app/(tabs)/index.tsx`, `src/components/scan/ScanCard.tsx`, `CaptureView.tsx`, `ResultBody.tsx`, `AssessmentBadge.tsx`, `app/scan/analyzing.tsx` — text can shrink
- `src/components/plants/PlantForm.tsx`, `app/plants/new.tsx`, `app/plants/edit/[id].tsx`, `app/reminders/new.tsx` — Save in the footer
- `tests/layout.screen.test.tsx`, `tests/layout.metrics.test.ts`, `tests/scan.flow.test.tsx`, `tests/qa.ui.test.tsx`

No dependency was added. `supabase/`, `tests/db/`, auth services, `app.json`, and `docs/` were not edited.

## Responsive, navigation, and accessibility

- Tab bar grows with the bottom inset and, up to a cap, with the system font scale. Labels wrap to two lines instead of being forced onto one clipped line. The Scan control stays a 36 dp circle inside the tab; the touch target is the whole tab.
- History and the disease library shrink when the keyboard opens, and the search field is the first thing in the list.
- Add, edit, and reminder Save stay in the footer, using the same keyboard and inset rules as sign-in.
- Row text can shrink instead of pushing past the screen edge.
- Prior shell behaviour is unchanged: one safe-area pass, hidden duplicate titles on Home, Scan, and Profile, singular stack routes, signed-out users cannot return to a private screen with Back.

## Commands and actual results

| Command | Result |
|---|---|
| `npm run typecheck` | Exit 0. `tsc --noEmit` printed no errors |
| `npm run lint` | Exit 0. `expo lint` printed no errors or warnings |
| `npm test -- --ci --maxWorkers=2` | Exit 0. 31 suites passed, 224 tests passed, 0 failed. Time 19.535 s |
| `npx expo-doctor` | Exit 0. `expo-doctor@1.21.8` ran 20 checks. 20/20 passed |

The account engineer’s earlier claim was 30 suites and 221 tests. This run is 31 suites and 224 tests because of the new regression tests. Nothing failed.

## Remaining issues

| ID | Severity | Issue | Why it is still open |
|---|---|---|---|
| R1 | Low | Result “Send feedback” stays in the scrolling result, just under the comment | The screen already lifts for the keyboard. Moving only that button would split the feedback form. Not verified on a device |
| R2 | Low | `Alert.alert` does nothing on web, so sign-out, delete, and discard cannot be confirmed there | Mobile alerts work through the system dialog. A shared dialog was not added |
| R3 | Low | Android notification channel name is the English string “Plant reminders” in `src/services/notifications.ts` | Shown in system settings, not on an app screen. Left unchanged |
| R4 | Low | Native stack header titles have no font-scale cap in this SDK | A very large system font can crowd a header title. Not verified |
| R5 | Low | `app.json` has a light-only splash, `userInterfaceStyle: automatic` without `expo-system-ui`, and predictive back off | `app.json` was out of scope for this pass |

No Critical or High issue was left open in the code that was reviewed.

## Manual real-device checklist

Do these on a phone. This audit did not.

- Signed-in scan: Home or Scan → system camera → preview shows the whole leaf → Analyse once → result has no confidence percentage. Demo mode, if on, is labelled on Home, Scan, preview, analysing, and the result.
- Email link: open a confirm link and a reset link on the same phone that requested them. A link opened on a different phone should not sign that phone in.
- Reminder: turn notifications on, save a reminder, and confirm the system schedules it. Deny permission and confirm the app explains how to open settings.
- Delete account: Settings asks twice, and the account is removed only after the second confirm. Sign out still asks once.
- Small Android phone, about 320–360 dp wide, portrait and landscape.
- Gesture navigation and three-button navigation: tab bar, the last list row, and footer buttons stay above the system bar. They are not padded twice.
- Keyboard: sign-in, register, forgot password, verify, reset password, edit profile, change password, plant notes, reminder Save, history search, disease search, and the assistant composer. The field and the submit control stay visible once, not lifted twice.
- Telugu and Hindi, including tab labels “నా మొక్కలు” and “मेरे पौधे”.
- Largest system font: titles, buttons, chips, and headers stay readable and on screen.
- TalkBack: a history card’s status is announced and Delete is a separate control. An assistant row’s Open and Delete are separate. Buttons have names while loading.
