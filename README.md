# T2 Strip DRM

A fast, focused **Linux DRM/KMS Touch Bar renderer and Control Center** for **Apple T2 MacBooks** (`appletbdrm`).

Built on a native C++17 (`libdrm` + `Cairo` + `Pango` + `librsvg`) backend with a lightweight React + Yoga layout layer, engineered to write frames to the Touch Bar smoothly without stalling touch input or the UI loop.

---

## What It Does

- **Direct DRM/KMS rendering** to the T2 Touch Bar (`2008×60` / `2170×60` via `appletbdrm`) with automatic 90° panel rotation.
- **Ambient home strip**: time-of-day mood sky, live weather, calendar badge, rotating stock/crypto ticker, and optional quick-action button.
- **System controls**: volume and brightness sliders (tap or press-and-drag), media playback controls, system metrics bar (CPU, RAM, temp, network, battery, clock), and on-screen `Esc` on wide Touch Bars.
- **Layers & app awareness**: Fn-key overlay, app dock, app launcher, lock screen controls, and active-window panels (Browser, VS Code, Konsole, Dolphin, Gwenview, VLC).
- **Sleep/resume lifecycle**: cleanly detaches before suspend and re-attaches on wake via `systemd-logind`.

---

## Performance Architecture

Writing directly to an `mmap()`'d DRM dumb buffer and calling `drmModeDirtyFB()` synchronously on the main thread causes severe lag on T2 hardware because:
1. Alpha-blending directly on write-combining (WC) `mmap` memory is slow.
2. `appletbdrm` flushes over USB synchronously, blocking for 15–50 ms per frame and freezing touch/event processing.

This codebase solves both:

- **Triple-buffered async C++ DRM flush (`native/src/drm.cpp`)**: Cairo draws exclusively into a cached RAM back buffer. Presenting copies into a staging buffer (< 0.05 ms) and wakes a dedicated C++ flush thread that performs an O(1) buffer swap, copies only dirty scanlines to `mmap`, and runs `drmModeDirtyFB()` off the main thread with latest-frame-wins coalescing.
- **Binary command encoding (`src/scene/serialize.ts`)**: Draw commands are packed into a pooled `Float32Array` with interned strings to minimize N-API overhead.
- **Zero-allocation frame deduplication**: Identical frames are skipped using structural comparison (`framesEqual`) without per-frame string hashing.
- **Native Cairo/Pango caching (`native/src/cairo_renderer.cpp`)**: Reusable scratch Cairo/Pango contexts, single-font fast path, axis-aligned rectangle fast path, and bounded LRU bitmap caches (512 text entries, 128 SVG entries).
- **Pre-cached Yoga enums (`src/scene/layout-yoga.ts`)**: Avoids per-node object allocations during layout passes.

---

## Requirements

- **Hardware**: Apple T2 MacBook running Linux with `appletbdrm` (`t2linux` kernel).
- **Runtime**: Node.js `>= 20.19.0`, npm, Python 3 (for `node-gyp`).
- **Build libraries**: C++17 compiler (`g++`), `make`, `pkg-config`, and dev headers for `libdrm`, `cairo`, `pangocairo`, `librsvg-2.0`, and `libudev`.
- **Permissions**: Your user in the `video` and `input` groups (or udev rules installed via `install.sh`).
- **No conflicting daemons**: Stop/disable `tiny-dfr` or `mac-touchbar-plus` before running.

---

## Quick Start

### Option 1: Automated Installer

```sh
./install.sh
```

To inspect what the installer detects without modifying your system:

```sh
./install.sh analyze
```

### Option 2: Manual Build & Run

```sh
# 1. Install dependencies
npm install

# 2. Build native C++ addon + core renderer + control center
npm run build
npm --prefix linux-touchbar-control-center run build

# 3. Run in production mode
npm --prefix linux-touchbar-control-center start
```

For development with hot-reload:

```sh
npm --prefix linux-touchbar-control-center run dev
```

To preview in a browser without physical Touch Bar hardware:

```sh
npm --prefix linux-touchbar-control-center run dev:preview
```

---

## Systemd User Service

```sh
# Install udev rules (T2)
sudo install -Dm644 system/99-react-drm-t2linux.rules /etc/udev/rules.d/99-react-drm.rules
sudo udevadm control --reload-rules && sudo udevadm trigger

# Enable and start the user service
install -Dm644 system/react-drm.service ~/.config/systemd/user/react-drm.service
systemctl --user daemon-reload
systemctl --user enable --now react-drm
```

Check logs:

```sh
journalctl --user -u react-drm -f
```

---

## Configuration

Edit [`linux-touchbar-control-center/config.ts`](linux-touchbar-control-center/config.ts) (seeded from `config.blueprint.ts`) and rebuild:

| Section | What it controls |
|---|---|
| `DISPLAY` | Idle dim/off timeouts, brightness level (`0`/`1`/`2`), `flushFps` (default `60`), `partialFlush`, AMOLED pixel shift |
| `THEME` | Font family and OLED color palette (`obsidian`, `midnight`, `aurora`, `sunset`, `macos`, `nord`, `dracula`, etc.) |
| `ESC_KEY` | On-screen Esc width, gap, and layer visibility for 2170 px bars |
| `DOCK` | Pinned apps, icon theme, and toggle shortcut (default: double-tap `Right Alt`) |
| `FN_LAYER` | Fn-key activation mode (`hold`, `toggle`, `double-tap`) and extra keys |
| `AMBIENT_STRIP` | Market tickers, Finnhub API key, calendar `.ics` URL, Alexa webhook |
| `SLEEP` | Enable/disable automatic suspend detach & resume re-attach |

### Environment Overrides & Profiling

| Variable | Effect |
|---|---|
| `REACT_DRM_DEVICE_PATH` | Force a specific DRM card (e.g. `/dev/dri/card1`) |
| `REACT_DRM_FLUSH_FPS` | Override `DISPLAY.flushFps` at runtime |
| `REACT_DRM_PARTIAL_FLUSH` | `1` to enable partial band flushes, `0` to force full-frame |
| `REACT_DRM_PROFILE=1` | Print per-second JS layout/serialize/blit timings + native async DRM flush latency |

Run with profiling enabled:

```sh
npm --prefix linux-touchbar-control-center run dev:profile
```

---

## Project Structure

```text
.
├── native/src/                      # C++17 N-API addon (async DRM, Cairo/Pango, touch/key input)
├── src/                             # Core react-drm reconciler, Yoga layout, binary serializer, renderer
├── linux-touchbar-control-center/   # T2 Touch Bar UI (ambient strip, media, sliders, dock, app panels)
├── system/                          # systemd user service, T2 udev rules, detach helper
├── tools/                           # Watchdog utility
├── binding.gyp                      # Native addon build config (-O3, C++17)
├── install.sh / uninstall.sh        # Setup and teardown scripts
```

---

## Testing

```sh
npm --prefix linux-touchbar-control-center test
```

## Uninstall

```sh
./uninstall.sh
```

Stops and removes the user service, removes the udev rules, and restores the default firmware Touch Bar strip.

## License

GPL-3.0-or-later — see [LICENSE](LICENSE).
