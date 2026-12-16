# 💧 Little Water Buddy

A cute little browser extension that reminds you to drink water.
A friendly droplet pops up in a small window with a soft sound and a happy message.

![Little Water Buddy](docs/preview-1.png)

## Features
- Reminders every 15 min to 24 hours (or any custom time)
- Active hours, so it stays quiet at night
- "Remind me later" (5 minutes), pause and resume
- "Next reminder at ..." on the home screen and a Test reminder button
- 7 gentle sounds (or silent)
- 10 themes, each with its own colours, emojis and droplet buddy
- Random cute messages
- No account, no tracking, no data collected, works offline

![Themes](docs/preview-themes.png)

## Install (Chrome, Edge, Brave, Opera, Vivaldi)
1. Download this repository (green **Code** button, then **Download ZIP**) and unzip it.
2. Open `chrome://extensions` (or `edge://extensions`, `brave://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose this folder (the one with `manifest.json`).
5. Pin the droplet in the toolbar.

## Install (Firefox)
1. Make a copy of the folder. In the copy, delete `manifest.json` and rename `manifest.firefox.json` to `manifest.json`.
2. Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on...** and pick that `manifest.json`.
3. Firefox removes temporary add-ons when it closes, so repeat after a restart.

## How it works
- `background.js` sets the reminder alarms and opens the reminder window.
- `popup.html` / `popup.js` is the home screen and Settings.
- `reminder.html` / `reminder.js` is the reminder window.
- `sounds.js` makes the sounds with the Web Audio API (no audio files).
- `themes.js` and `themes.css` hold the 10 themes.
- Built with Manifest V3 and plain JavaScript, with no libraries.

## Privacy
Settings are saved only in your browser's local storage. Nothing is sent anywhere.

## License
MIT, see [LICENSE](LICENSE). Fonts are under the SIL Open Font License (see `fonts/LICENSES.txt`).
