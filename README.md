# TaleTree

Seven original Panchatantra-inspired animal fables for ages 6–8, written in both **Indian English (`en-IN`)** and **Swedish (`sv-SE`)**. Built with zero external dependencies, native ES modules, semantic CSS design tokens, and offline PWA support.

## Publish and install

1. Upload the **contents** of this folder to the root of a GitHub repository.
2. In **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/(root)`, and save.
3. Open the published HTTPS URL in Chrome on Android. Let the first load finish, then tap **⋮ → Add to Home screen → Install**.
4. For offline narration, download **English (India)** and **Swedish** voice data in Android's text-to-speech settings.

## Interactive reading & practice features

- **3-Star Mastery per Story**: Earn stars for reading in English, reading in Swedish, and completing the 30-second **Word Game** (*Listen & Catch* sight words + *Build the Moral* sentence scramble).
- **Word Magic Bar**: Tap any word in a story to hear it, sound it out slowly (**Snail `0.48x`**), start reading from that point, or save it to your **Word Basket**.
- **Echo Read Mode**: Narrates one sentence at a time with sentence highlighting, then pauses so the child can read the glowing sentence aloud before moving on.
- **Bilingual Sentence Peek**: Toggle parallel Swedish / English translations directly beneath each paragraph.
- **Living TaleTree & Daily Streak**: Tap the star counter in the header to watch your TaleTree grow leaves, blossoms, golden mangoes, and animal visitors as you earn stars.
- **Moral Value Filters**: Filter stories on the shelf by theme (*Patience*, *Kindness*, *Courage*, etc.).

## Themes, story management & backups

Tap the gear icon (**Settings**) to:
- Switch between **5 semantic colour themes**: *Forest*, *Blossom* (pink & lavender), *Ocean*, *Warm Sepia* (dyslexia-friendly), and *Night*.
- Toggle gentle Web Audio marimba chimes on or off.
- **Add a story** via the form (English, Swedish, or both) with an optional PNG, JPEG, or WebP cover.
- **Import stories or restore a backup** via JSON, or **Export library backup** (`TaleTree-backup-YYYY-MM-DD.json`) to move custom stories, covers, stars, streak, and Word Basket across tablets.
- **Manage stories** to hide/restore built-in stories or permanently delete imported ones.

### Story pack JSON format

Both `paragraphs` (array) and `text` (`\n`-separated string) are accepted:

```json
[
  {
    "image": "pear.jpg",
    "en": {
      "title": "One Pear",
      "value": "Sharing",
      "paragraphs": ["A hare found a pear.", "She shared it with a mouse."],
      "moral": "Sharing brings joy."
    },
    "sv": {
      "title": "Ett päron",
      "value": "Dela med sig",
      "paragraphs": ["En hare hittade ett päron.", "Hon delade det med en mus."],
      "moral": "Det är roligt att dela med sig."
    }
  }
]
```

## Architecture & maintenance

- **[stories.json](./stories.json)** — Built-in stories keyed by stable string `id` slugs (`"tiger-teacher"`, etc.). Reordering or adding stories requires zero JavaScript changes.
- **[i18n.js](./i18n.js)** — Centralized UI translation table (`en` and `sv`).
- **[style.css](./style.css)** — Semantic CSS custom properties (`:root` + `html[data-theme="..."]`); adding a new theme takes ~12 lines of CSS variables.
- **[store.js](./store.js)**, **[audio.js](./audio.js)**, **[practice.js](./practice.js)**, **[art.js](./art.js)**, **[settings.js](./settings.js)**, **[app.js](./app.js)** — Modular ES modules (`<script type="module">`).
- **[sw.js](./sw.js)** — Stale-While-Revalidate service worker that loads instantly offline and silently refreshes updated GitHub Pages files in the background when online. Local testing requires serving over `http://localhost` (e.g. `python -m http.server`) because ES modules and `fetch('./stories.json')` do not run over `file://`.
