<h1 align="center">AgriVision AI</h1>

<p align="center"><strong>Scan. Detect. Protect.</strong><br>
A plant health assistant for farmers and gardeners, in English, Telugu and Hindi.</p>

<p align="center">
  <img src="docs/assets/plant-scan.svg" alt="A scan line passes over a green seedling" width="880">
</p>

<p align="center">
  <a href="https://github.com/vijayummalraju-star/agrivision/releases/download/v1.2.0/AgriVision-AI-v1.2.0.apk"><img src="docs/assets/download-android.svg" alt="Download AgriVision AI v1.2.0 for Android" width="300" height="60"></a><br>
  Version 1.2.0 · Android 7.0 or newer (arm64) · <a href="https://github.com/vijayummalraju-star/agrivision/releases/tag/v1.2.0">What's new</a>
</p>

Take a photo of a plant to see possible signs of common problems and learn how to care for it.

> [!IMPORTANT]
> Results are educational guidance, not a diagnosis. Ask a local agricultural expert before you treat a crop.

## How it works

<table>
  <tr>
    <td align="center" valign="top" width="33%"><img src="docs/assets/step-photo.svg" alt="" width="240"><br><strong>1. Take a photo</strong><br>Get close to the leaves that worry you.</td>
    <td align="center" valign="top" width="33%"><img src="docs/assets/step-check.svg" alt="" width="240"><br><strong>2. See what it might be</strong><br>Read or listen to possible issues.</td>
    <td align="center" valign="top" width="33%"><img src="docs/assets/step-care.svg" alt="" width="240"><br><strong>3. Care for your plant</strong><br>Follow the tips and set reminders.</td>
  </tr>
</table>

## See the app

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/screen-result.png">
    <img src="docs/assets/app-demo.gif" alt="Demo: choose a photo, check it, then scroll through a sample result for a tomato plant" width="31%">
  </picture>
  <img src="docs/assets/screen-library.png" alt="Disease library with search, crop and problem type filters" width="31%">
  <img src="docs/assets/screen-telugu.png" alt="Home screen in Telugu" width="31%">
</p>

<p align="center"><sub>A scan from photo to result, the disease library, and the app in Telugu. Captured from the web version in demo mode with sample data, not real AI analysis.</sub></p>

## What you can do

**Check a plant**
- Scan up to three photos of the same plant and see possible issues, care suggestions and next steps.
- Listen to the result read aloud, or translate it between English, Telugu and Hindi.
- Browse the disease library or ask the plant assistant a question.

**Look after your plants**
- Keep a collection of your plants and compare two scans side by side.
- Set care reminders on your phone and build a care history.
- See a crop calendar for eight crops, and weather tips for a town you choose. The app doesn't use your phone's location.

**Get help anywhere**
- Call the Kisan Call Centre or open the Krishi Vigyan Kendra portal.
- Read saved information offline. Photos wait on your phone and upload when you reconnect.

Telugu and Hindi library entries are drafts awaiting expert review. Chemical guidance stays in English.

## Install on Android

1. [Download the APK](https://github.com/vijayummalraju-star/agrivision/releases/download/v1.2.0/AgriVision-AI-v1.2.0.apk) on your phone.
2. Open the file. If Android asks, allow your browser to install apps.
3. Create an account, then take your first photo.

Already have v1.1.0? This version updates it, so don't uninstall it first. The original v1.0.0 stays as a separate app.

<details>
<summary>No voice when you tap Listen?</summary>

Install a voice for your language in your phone's text-to-speech settings. If you prefer an open-source engine, install [eSpeak NG](https://f-droid.org/packages/com.reecedunn.espeak/) and choose it as your preferred engine.

</details>

## Safety and privacy

- **Your photos are private.** Only your account can open them in the app.
- **You choose.** The app asks before it sends a photo to the server and an AI service. You can withdraw consent in Settings.
- **No invented certainty.** Results never show a made-up confidence percentage.
- **You can leave.** Deleting your account removes or anonymizes your data.
- **Signing out cleans the phone.** Unsent photos, cached summaries and scheduled reminders are removed. Reminders return when you sign in again.
- **Error reports are limited.** They leave out links, emails, ids and tokens.

AI use has hourly and daily limits. Reminders are phone notifications and don't monitor your plant.

## For developers

Built with Expo, React Native, TypeScript and Supabase.

```bash
git clone https://github.com/vijayummalraju-star/agrivision.git
cd agrivision
npm install
```

You need a Supabase project to sign in, either the free local one or a cloud one. The [development guide](docs/development.md) covers both. Never put AI keys or the Supabase `service_role` key in `.env`.

| Guide | What it covers |
| --- | --- |
| [Development guide](docs/development.md) | Setup, commands, tests, security scans and project folders |
| [Architecture](docs/architecture.md) | How the app and backend fit together |
| [Edge Functions](docs/edge-functions.md) | Backend functions, limits and error codes |
| [Deployment checklist](docs/deployment-checklist.md) | Supabase, builds and release steps |
| [Development progress](docs/development-progress.md) | What is done and what still needs checking |
| [AGENTS.md](AGENTS.md) | Rules for AI coding agents |

## Project status

v1.2.0 is available to download. Signed-in scans, email links, Google sign-in, reminders and account deletion still need to be checked on a physical phone. The in-app privacy policy and terms are drafts.

## License

[MIT](LICENSE)
