<img src="assets/icon.svg" width="64" height="64" alt="">

# Score Print

Save an open MuseScore score as a single PDF using Chrome’s print dialog.

## Install locally

1. Run `npm ci` and `npm run build` in this directory.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select `.output/chrome-mv3`. On macOS, press Command-Shift-G in the folder picker to enter the path.

## Use

Refresh any already-open MuseScore tab after installing or reloading the extension. Open a score and click **Download score as PDF** in the lower-right corner. The extension collects the sheets, restores your scroll position, and opens Chrome’s print dialog in the same tab. Choose **Save as PDF**. You can also start the same export from the extension toolbar icon.

The MVP supports the desktop SVG viewer with numbered English page labels and fits each sheet onto one A4 page. If the viewer cannot supply every page, Score Print reports the missing page and stops. All PDF processing happens locally.

For development, run `npm run dev`.

Run `npm run typecheck` to check TypeScript and `npm run format` to apply Prettier and Tailwind class sorting.
