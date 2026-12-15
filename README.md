# Panopto Downloader

A Chromium Manifest V3 extension (`v4.0.8`) that saves Panopto lecture recordings and course videos you have access to watch—supporting both primary camera and secondary screen/slides streams—as local MP4 files.

## Install

- **Chrome Web Store:** [Downloader for Panopto](https://chromewebstore.google.com/detail/aeaedmlphnmkameeingoidgadipepned)
- **Firefox Add-ons (AMO):** [Panopto Downloader](https://addons.mozilla.org/en-US/firefox/addon/panopto-downloader/)
- **Product Page & Docs:** [apps.serp.co/panopto-downloader](https://apps.serp.co/panopto-downloader)
- **Unpacked Chromium Release:** Download `panopto-downloader-v4.0.8.zip` from [GitHub Releases](https://github.com/GanjaFarmer/panopto-downloader/releases).

## How Panopto Lecture Capture Works

Universities and organizations host Panopto across regional subdomains (`*.panopto.com`, `*.panopto.eu`) and LMS embeds (Canvas, Blackboard, Moodle), often streaming primary speaker video and secondary screen/slide feeds via CloudFront. `site-adapter.js` and `provider-panopto-v1.js` extract the authorized session streams directly from the authenticated viewer tab, `inject.js` observes player manifest requests, and the MV3 offscreen worker downloads and transmuxes the selected stream to MP4 locally in your browser. Nothing is uploaded to external servers.

### Key Capabilities

- **Camera and screen stream support:** Detects primary and secondary Panopto streams so you can save the speaker feed, slide/screen capture, or both.
- **LMS & direct viewer support:** Works on direct `*.panopto.com` / `*.panopto.eu` viewer links as well as Panopto players embedded inside course portals.
- **In-player button & toolbar popup:** Trigger a save straight from `player-button.js` or pick specific streams in `popup.html`.
- **Authenticated browser session:** Uses your existing signed-in browser cookies locally—no credentials are ever collected or transmitted elsewhere.

## Repository Layout

```text
.
├── extension/
│   ├── manifest.json                 # MV3 manifest (v4.0.8)
│   ├── background-enhanced.js        # Service worker: queue, context menu, notifications
│   ├── background-bridge.js          # Message bridge between viewer tab, popup, and offscreen
│   ├── content.js / content-bridge.js# Panopto viewer and LMS embed content scripts
│   ├── site-adapter.js               # Panopto session and title metadata extraction
│   ├── provider-panopto-v1.js        # Panopto camera/screen stream resolution provider
│   ├── inject.js / player-button.js  # Page-context observer and in-player download control
│   ├── offscreen.html / offscreen.js # Local stream downloader and MP4 muxer
│   ├── popup.html / popup.js         # Stream picker popup and activation screen
│   ├── auth/                         # SERP email-code activation modules
│   └── modules/                      # Stream engine and shared utilities
├── scripts/package-extension.mjs     # Manifest validator and ZIP release packager
├── CHANGELOG.md
└── LICENSE
```

## Loading Unpacked Locally

Works in Chrome, Brave, Edge, Arc, Opera, and Vivaldi:

1. Download `panopto-downloader-v4.0.8.zip` from [GitHub Releases](https://github.com/GanjaFarmer/panopto-downloader/releases), or build it locally:
   ```bash
   node scripts/package-extension.mjs
   ```
2. Extract the archive to a permanent folder (or load `extension/` directly).
3. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select that folder.
4. Sign in to your Panopto portal or course LMS, open a lecture recording, and click the download button or toolbar icon.

## Permissions Explained

- `activeTab` / `tabs` / `scripting` / `webRequest`: Detects Panopto viewer sessions and CloudFront media streams on `*.panopto.com`, `*.panopto.eu`, and LMS embeds.
- `offscreen`: Performs local segment downloading and MP4 assembly inside Chromium's offscreen runtime.
- `declarativeNetRequest`: Applies scoped origin/referer headers temporarily during active downloads.
- `downloads` / `storage` / `contextMenus` / `notifications`: Saves lecture MP4s to Downloads, remembers settings, and shows progress/completion notices.
