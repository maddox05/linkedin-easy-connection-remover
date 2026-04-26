# One-Click Remove for LinkedIn

Chrome extension that adds a **Remove** button next to every connection on your LinkedIn Connections page, so you don't have to open the 3‑dots menu for each one.

## How it works

On `linkedin.com/mynetwork/invite-connect/connections/`, the content script:

1. Finds every `button[aria-label^="More actions for "]` (the 3‑dots menu).
2. Inserts a sibling **Remove** button right before it, in the order: Message → Remove → ⋯.
3. On click, shows a confirmation modal (LinkedIn does **not** show a native confirm — removal is instant), then opens the menu and clicks the `[role="menuitem"]` whose text matches `Remove connection`.
4. Fades the row to indicate success and shows a toast.

The script uses stable `aria-label` and `role` selectors only — no obfuscated CSS classes — and re-runs via a `MutationObserver` for infinite scroll and SPA navigation.

## Load the unpacked extension

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this repository's root folder.
4. Click the toolbar icon → **Open Connections page**, or visit `https://www.linkedin.com/mynetwork/invite-connect/connections/`.

> Add icons at `icons/icon-{16,32,48,128}.png` before publishing, or remove the `icons` block in `manifest.json` to silence Chrome's warning.

## Project structure

```
manifest.json           Manifest V3 config
src/background.js       Service worker
src/content.js          Injects Remove button + handles removal flow
src/content.css         Button, modal, and toast styles
src/popup/              Toolbar popup (HTML/CSS/JS)
icons/                  Extension icons (add 16/32/48/128 PNGs)
```

## Permissions

The extension declares no `permissions` or `host_permissions`. Site access is granted by the content script's `matches: ["*://*.linkedin.com/*"]`, so the extension can only read or modify pages on `linkedin.com`.

## Safety notes

- LinkedIn removes the connection **instantly** when "Remove connection" is clicked. The custom confirmation modal is the only safeguard.
- Removed connections are not notified by LinkedIn, but the action cannot be undone — re-connecting requires a fresh invite.
- A "Don't ask again this session" checkbox in the modal disables the prompt until you reload the page.
