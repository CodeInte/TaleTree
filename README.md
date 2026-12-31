# TaleTree

Seven original animal fables for ages 6–8, each in Swedish and Indian English. No build, account, analytics or external assets. Favourites, settings and stars stay in the browser on this device.

## Publish and install

1. Upload the **contents** of this folder to the root of a GitHub repository. Keep the filenames unchanged.
2. In **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/(root)`, and save.
3. Open the published HTTPS URL in Chrome on Android. Let the first load finish, then use **⋮ → Add to Home screen → Install**. This installs a Progressive Web App, not an APK or Google Play Instant app.
4. Test reading in airplane mode after the first online visit. For offline audio, download English (India) and Swedish voice data in Android's text-to-speech settings. Voice support and accents depend on the device. Highlight timing is approximate on voices that don't send word boundaries.

Tap any word to hear it, or use Read aloud for the story and moral. Pause resumes at the highlighted word. A star is awarded once per story per language, either after narration or via the finish button.

## Updates

Keep story order stable because saved progress uses story numbers. After changing files, increment the cache version in [sw.js](./sw.js) and add any new assets to its file list. Close old tabs and reopen online to activate the update. Local testing requires localhost with a JavaScript MIME type for the service worker; opening [index.html](./index.html) directly only previews the interface.
