<div align="center">
  <img src="assets/logo.png" width="108" height="108" alt="Custom Tabs logo">

  <h1>Custom Tabs</h1>

  <p><strong>A calm, customizable new tab page for Chrome — built around your focus, not clutter.</strong></p>

  <p>
    <a href="https://github.com/Krishna62186/Custom-Tabs/releases/latest"><img src="https://img.shields.io/github/v/release/Krishna62186/Custom-Tabs?label=release&color=7a86ff&style=flat-square" alt="Latest release"></a>
    <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white&style=flat-square" alt="Chrome Manifest V3">
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2ea44f?style=flat-square" alt="MIT license"></a>
    <img src="https://img.shields.io/badge/zero--build-HTML%20%2F%20CSS%20%2F%20JS-ff7aa8?style=flat-square" alt="Plain HTML CSS JS">
  </p>

  <p>
    <a href="https://github.com/Krishna62186/Custom-Tabs/releases/latest"><strong>Download Latest Release</strong></a>
    ·
    <a href="#quick-start">Quick Start</a>
    ·
    <a href="#screenshots">Screenshots</a>
    ·
    <a href="#features">Features</a>
    ·
    <a href="https://github.com/Krishna62186/Custom-Tabs/issues">Report an Issue</a>
  </p>

  <br>

  <img src="assets/screenshot.jpg" width="840" alt="Custom Tabs preview: a large clock behind rolling hills at dusk, with a search bar and app dock below">
</div>

---

## Overview

Every new tab sets the tone for what comes next. Instead of busy dashboards, headlines, and notification counters, **Custom Tabs** turns your new tab into a quiet, TV-inspired home screen: a layered wallpaper with a clock tucked behind the landscape, a minimal dock for your apps, customizable modes, and floating widgets — all running locally with no account or backend.

### Core Principles

- **Calm by default** — Clean typography, soft frosted glass, and controls that stay out of your way.
- **Yours to shape** — Rename modes, pick custom icons, arrange widgets, choose wallpapers, and tune the clock to match your space.
- **Private & local** — No accounts, no analytics, and no tracking. Settings, notes, widgets, and wallpapers stay in your browser.
- **Fast & lightweight** — Pure HTML, CSS, and ES modules with no framework or build step.

---

## Screenshots

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="assets/screenshots/mountains-mode.jpg" alt="Layered clock behind mountains with minimal dock and search bar" width="100%">
      <br><sub><strong>Layered clock &amp; clean home screen</strong> — Calm dock, search bar, and Work mode</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="assets/screenshots/work-github.jpg" alt="Work mode with GitHub contributions widget and custom wallpaper" width="100%">
      <br><sub><strong>Work mode &amp; GitHub contributions</strong> — Custom 3D wallpaper with activity streak</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="assets/screenshots/inbox-widgets.jpg" alt="Multiple Gmail Inbox widgets showing recent unread emails and To-do widget" width="100%">
      <br><sub><strong>Gmail Inbox widgets</strong> — Recent unread emails (All or Primary) with To-do</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="assets/screenshots/chill-keep-watching.jpg" alt="Chill mode with Inbox widget (email blurred) and Keep watching Netflix card" width="100%">
      <br><sub><strong>Chill mode &amp; Keep watching</strong> — Resume Netflix alongside your inbox</sub>
    </td>
  </tr>
</table>

---

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Home Screen & Theme</h3>
      <ul>
        <li>Layered clock tucked behind hills, trees, and mountains with live date and weather</li>
        <li>Four built-in wallpapers (<strong>Dusk</strong>, <strong>Glen</strong>, <strong>Mist</strong>, and <strong>Mountains</strong>)</li>
        <li>Custom clock size, weight, fade, position, 12/24-hour format, colour picker, and compact top-bar mode</li>
        <li>Automatic dark/light clock text contrast based on wallpaper brightness</li>
        <li><strong>Night / Light mode toggle</strong> with a smooth moon ↔ sun icon transition</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Custom Modes</h3>
      <ul>
        <li>Switch effortlessly between modes from the top-left pill switcher</li>
        <li>Add up to <strong>5 modes</strong> directly in <strong>Settings → Modes</strong> (no Advanced toggle required)</li>
        <li><strong>Rename any mode</strong> — including default <em>Chill</em> and <em>Work</em> modes</li>
        <li><strong>Custom icon picker</strong> with 18 built-in icons (Coffee, Briefcase, Study, Code, Gaming, Music, Focus, and more)</li>
        <li>Optional <strong>Separate setups</strong> so each mode keeps its own apps, wallpaper, clock, weather, and night mode</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Apps & Search</h3>
      <ul>
        <li>Minimal app dock — paste any URL and Custom Tabs fetches its name and icon automatically</li>
        <li><strong>Bar</strong> or <strong>Drawer</strong> layout with drag-to-reorder and keyboard navigation</li>
        <li>Unified search for your apps and the web (Google, Claude, ChatGPT, Perplexity, and more)</li>
        <li>Type anywhere on the new tab page to start searching immediately</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>3D Wallpaper Engine</h3>
      <ul>
        <li>Turn any photo into a depth-layered wallpaper with the clock behind the foreground subject</li>
        <li>Powered by an optional on-device depth model (~27 MB) — your photos never leave your computer</li>
        <li>Adjust depth threshold, edge softness, clock height, or refine the cut-out manually</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Widgets & Notes</h3>
      <ul>
        <li>To-do, Notes, Sticky note, Pomodoro, World clock, Weather, Calendar, Events, and App folders</li>
        <li>Gmail accounts switcher, GitHub contributions, GitLab, Jira, and Pinterest widgets</li>
        <li>Grid-snapping or free placement with per-widget themes and settings</li>
        <li>Built-in <strong>Notes</strong> overlay with starred notes pinned to the top</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Keep Watching</h3>
      <ul>
        <li>Pick up where you left off on <strong>Prime Video</strong>, <strong>Netflix</strong>, and <strong>JioHotstar</strong></li>
        <li>Saved strictly on your device from what you watch in this browser</li>
        <li>Toggle off anytime to clear stored watch progress immediately</li>
      </ul>
    </td>
  </tr>
</table>

---

## Quick Start

### Install in Chrome (or any Chromium browser)

> Works in **Chrome** (`chrome://extensions`), **Edge** (`edge://extensions`), **Brave** (`brave://extensions`), **Arc**, **Opera**, and **Vivaldi**.

1. **Download** the project from the [latest release](https://github.com/Krishna62186/Custom-Tabs/releases/latest) or clone this repository:
   ```bash
   git clone https://github.com/Krishna62186/Custom-Tabs.git
   ```
2. Keep the folder in a permanent location (Chrome loads the extension directly from it).
3. Open `chrome://extensions` in your address bar.
4. Enable **Developer mode** using the toggle in the top-right corner.
5. Click **Load unpacked** and select the folder that contains **`manifest.json` directly inside it**.
6. Open a new tab and click **Keep it** if Chrome asks to confirm the new tab page.

### Preview as a Web Page (Optional)

Custom Tabs includes a `localStorage` fallback in `js/store.js`, so you can also preview the UI without loading it as an extension:

```bash
python -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/newtab.html`. *(Extension-only APIs such as Chrome favicons, Keep watching, and Gmail account detection require loading it as an unpacked extension.)*

### Troubleshooting

- **"Manifest file is missing or unreadable"** — Unzipping sometimes nests folders (e.g. `Custom-Tabs/Custom-Tabs`). Make sure you select the folder that has `manifest.json` directly inside it, next to `assets`, `js`, and `vendor`.
- **Extension disappeared after a restart** — Move the folder somewhere permanent (such as `Documents`) and load it again via **Load unpacked**.

---

## Using Custom Tabs

| Action | How |
| --- | --- |
| **Add an app** | Click **+** in the dock and paste a URL — name and icon fill in automatically |
| **Edit or reorder apps** | Right-click an app tile to edit, refresh its icon, move modes, or remove; drag to reorder |
| **Customize modes** | Open **Settings → Modes** to add modes (up to 5), rename them, or click any mode's icon to pick a new one |
| **Toggle Night / Light mode** | Click the moon/sun button in the top-right corner |
| **Add a widget** | Click **+** → **Widgets** tab, then drag by the top bar or right-click for settings |
| **Change wallpaper or clock** | Open **Settings → Wallpaper** or **Settings → Clock** (toggle **Advanced** for extra controls) |
| **Create a 3D wallpaper** | Open **Settings → Wallpaper → 3D Wallpaper Engine → Download → Open** |
| **Export / Import backup** | Open **Settings → Backup** (toggle **Advanced**) to save or restore apps, modes, widgets, and settings |

### Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `/` or start typing | Open search |
| `Enter` | Open top match |
| `Shift` + `Enter` | Search the web |
| `←` `→` | Navigate dock apps |
| `↑` | Open app drawer *(Drawer mode)* |
| `Esc` | Close drawer, menu, dialog, or Notes |
| `Ctrl/⌘` + `N` | New note *(inside Notes)* |
| `Ctrl/⌘` + `D` | Star / unstar note *(inside Notes)* |

---

## Project Structure

```text
Custom-Tabs/
├── manifest.json        # Chrome extension manifest (MV3)
├── newtab.html          # Main new tab page
├── styles.css           # Styles, themes, glass UI, and animations
├── engine.html / .css   # 3D Wallpaper Engine UI
├── js/
│   ├── app.js           # Boot, settings, dock, wallpapers, clock, modes, night toggle
│   ├── widgets*.js      # Widget engine and widget implementations
│   ├── notes.js         # Built-in Notes app
│   ├── search.js        # Search bar and engines
│   ├── engine.js        # On-device depth model and foreground cut-out
│   ├── palette.js       # Colour extraction from wallpapers
│   ├── watch-*.js       # Keep watching content scripts
│   └── ...              # Storage fallback, weather, motion, dialogs, updater
├── assets/              # Icons, fonts, and built-in wallpapers
└── vendor/ort/          # ONNX Runtime Web for the 3D Wallpaper Engine
```

No build step required — edit any file, click **↻ reload** on the extension card in `chrome://extensions`, and open a new tab.

---

## Updating & Uninstalling

- **Updating:** If cloned with Git, run `git pull` and click **↻ reload** in `chrome://extensions`. Otherwise, download the [latest release](https://github.com/Krishna62186/Custom-Tabs/releases/latest), overwrite the folder contents, and reload. One-click updates are also available in **Settings → About**.
- **Uninstalling:** Click **Remove** on the extension card in `chrome://extensions`. To keep your setup first, export a backup from **Settings → Backup → Export**.

---

## Privacy & Permissions

Custom Tabs has **no backend server**, **no accounts**, and **no telemetry**.

- **Local storage** (`chrome.storage` / IndexedDB) keeps your settings, apps, notes, widgets, and wallpapers on your device.
- **Network requests** happen only for features you actively use: app icons, weather via [Open-Meteo](https://open-meteo.com/), the optional depth model from Hugging Face, daily update checks against GitHub Releases (toggleable in **Settings → About**), and any widgets you explicitly connect (Google Calendar, GitHub, GitLab, Jira, Pinterest). Tokens stay on your computer and are excluded from backups.

| Permission | Purpose |
| --- | --- |
| `storage`, `unlimitedStorage` | Save settings, notes, widgets, and wallpapers locally |
| `favicon` | Retrieve cached site icons for your dock apps |
| `geolocation` | Fetch local weather *(only if allowed; city search works too)* |
| `identity` | Authenticate the optional Pinterest widget |
| Host permissions (`<all_urls>`) | Fetch app icons and read watch progress on supported streaming sites |

---

## Contributing

Contributions, ideas, and bug reports are welcome!

1. Fork the repository: `https://github.com/Krishna62186/Custom-Tabs`
2. Create a feature branch: `git checkout -b feat/my-change`
3. Make your changes and test them by reloading the unpacked extension
4. Open a pull request describing what changed (screenshots or a short clip help for UI updates)

Please keep changes lightweight, private by default, calm in aesthetic, and respectful of `prefers-reduced-motion`.

---

## Acknowledgements

- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT) — runs the depth model in the browser
- [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) (Apache-2.0) — powers the 3D Wallpaper Engine
- [Open-Meteo](https://open-meteo.com/) — weather data
- [Oswald](https://fonts.google.com/specimen/Oswald) & [Inter](https://rsms.me/inter/) — typography (SIL OFL)

## License

Released under the [MIT License](LICENSE).

<div align="center">
  <br>
  <p>Made with care by <strong>Krishna Maheshwari</strong>.</p>
  <p>If you enjoy <strong>Custom Tabs</strong>, consider giving the repo a ⭐ on <a href="https://github.com/Krishna62186/Custom-Tabs">GitHub</a>.</p>
</div>
