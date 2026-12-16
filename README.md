# Little Water Buddy - How to Install

Works in Chrome, Microsoft Edge, Brave, Opera, Vivaldi, and Firefox.

First, unzip this file and move the `little-water-buddy` folder somewhere
you will keep it (for example, `Documents`). Do not delete it later; the
browser reads the extension from this folder.

## Chrome, Edge, Brave, Opera, and Vivaldi

1. Open the extensions page by typing the appropriate address into the address bar:

   | Browser | Address |
   | --- | --- |
   | Chrome | `chrome://extensions` |
   | Edge | `edge://extensions` |
   | Brave | `brave://extensions` |
   | Opera | `opera://extensions` |
   | Vivaldi | `vivaldi://extensions` |

2. Turn on **Developer mode** (a switch at the top right, or on the left side in Edge).
3. Click **Load unpacked** and choose the `little-water-buddy` folder (the one that contains `manifest.json`).
4. Click the puzzle icon in the toolbar and pin **Little Water Buddy**.

## Firefox (one extra step)

Firefox needs its own settings file. Do this once, **before loading it**:

1. In the `little-water-buddy` folder, delete `manifest.json`.
2. Rename `manifest.firefox.json` to `manifest.json`.
3. Open `about:debugging#/runtime/this-firefox` in the address bar.
4. Click **Load Temporary Add-on...** and choose `manifest.json` inside the `little-water-buddy` folder.
5. Click the puzzle icon and pin **Little Water Buddy**.

> [!TIP]
> If you use Firefox and another browser, make a second copy of the folder for Firefox so the other browsers keep the normal `manifest.json`.

> [!NOTE]
> Firefox removes temporary add-ons when Firefox is closed, so you need to repeat steps 3-4 after restarting Firefox.

## Updating to a New Version

Replace the files in your `little-water-buddy` folder with the new ones, then click the reload button (**&#8635;**) on **Little Water Buddy** in the extensions page. Your settings and theme are kept.

Stay hydrated! 💧
