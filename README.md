# OrbKit Studio

Client-side studio and Chrome extension toolkit for collecting, previewing, exporting, and embedding Discord Avatar Decorations, Profile Effects, and Nameplates.

## Features

- **Single-file HTML Build**: Compiles the entire studio (React UI, Tailwind styles, default assets, and the Chrome extension ZIP bundler) into a single standalone `dist/index.html` file ready for GitHub Pages or offline use.
- **Built-in Chrome Extension Downloader**: Open the **Extension Hub** tab inside the app to inspect all Manifest V3 source files or download a ready-to-load `orbkit-chrome-extension.zip` directly in the browser.
- **Zero Backend Required**: Runs 100% client-side with no API keys or server needed.

## Local Development

```bash
npm install
npm run dev
```

## Build Single-File HTML

```bash
npm run build
```

Outputs a single self-contained `dist/index.html`.

## Chrome Extension (`chrome-extension/`)

You can either download `orbkit-chrome-extension.zip` directly from the web app's **Extension Hub**, or load the `chrome-extension/` directory in Chrome/Brave/Edge via `chrome://extensions` → **Developer mode** → **Load unpacked**.

## GitHub Pages Deployment

Pushing to `main` automatically builds `dist/index.html` and deploys it to GitHub Pages via `.github/workflows/deploy.yml`.
