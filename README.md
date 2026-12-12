![qr-slip — Free QR Code Generator & Print Studio](docs/splash.jpg)

# qr-slip

A free, zero-backend QR code generator, fullscreen phone scanner view, and print studio. Everything runs 100% client-side in your browser — no accounts, no tracking redirects, and no expiring links.

**Live site:** https://emrahman.github.io/qr-slip/  
**Agent / Bot spec:** https://emrahman.github.io/qr-slip/llms.txt

## Features

- **6 QR Payload Modes:** Website URL, Wi-Fi login, plain text/notes, Contact card (vCard), Email, and SMS
- **Custom Styling & Dark Mode:** Color presets, custom foreground/background pickers with contrast warnings, optional title/subtitle caption, error correction control, center logo upload, and automatic/manual Dark Mode
- **Fullscreen Scan Mode:** Tap the QR code (or **Fullscreen for Scanning**) for a distraction-free phone view with Screen Wake Lock
- **Instant Share & Export:** Copy crisp PNG card to clipboard, download high-res **PNG** or vector **SVG**, or share a pre-filled page link
- **Print Studio (`@media print`):** One-click clean print layouts — **Poster** (1× full page), **Flyers** (2× half page), or **Slips** (8× cuttable 2×4 cards)

## URL Integration API (Link from Another Website)

Any webpage can link directly to `qr-slip` using standard query parameters (`?...`) or hash parameters (`#...` for extra privacy) to pre-generate a QR code for sharing, fullscreen scanning, or printing.

### Parameters

| Parameter | Values / Example | Description |
| --- | --- | --- |
| `url` | `https://example.com` | Website URL to encode (auto-selects Link mode) |
| `text` | `Hello world` | Plain text / note (auto-selects Text mode) |
| `ssid`, `password`, `encryption`, `hidden` | `GuestWiFi`, `WPA` \| `WEP` \| `nopass`, `1` | Wi-Fi login QR (auto-selects Wi-Fi mode) |
| `email`, `subject`, `body` | `hi@example.com` | Pre-filled email QR |
| `sms`, `message` | `+15550109988` | Pre-filled SMS QR |
| `mode=contact` | `firstName`, `lastName`, `org`, `phone`, `email`, `website` | vCard 3.0 Contact QR |
| `title` | `Join CyberQueue` | Heading shown and printed below the QR code |
| `subtitle` | `Scan to join the queue` | Caption shown and printed below the title |
| `layout` | `poster` \| `half` \| `slips` | Print Studio layout (`poster` = 1×, `half` = 2×, `slips` = 8×) |
| `fg`, `bg` | `111827`, `ffffff` | Foreground / background hex colors |
| `ec` | `L` \| `M` \| `Q` \| `H` | Error correction level (default `M`) |
| `fullscreen` | `1` | Opens straight into fullscreen phone scan mode |
| `print` | `1` | Opens the browser print dialog automatically once ready |

### Example Links

```text
# Open a ready-to-print poster:
https://emrahman.github.io/qr-slip/?url=https%3A%2F%2Fexample.com&title=Join+CyberQueue&subtitle=Scan+to+join&layout=poster

# Jump straight to the print dialog with 8 cuttable slips:
https://emrahman.github.io/qr-slip/?url=https%3A%2F%2Fexample.com&title=Join+CyberQueue&layout=slips&print=1

# Open fullscreen on a phone for in-person scanning:
https://emrahman.github.io/qr-slip/?url=https%3A%2F%2Fexample.com&title=Join+CyberQueue&fullscreen=1
```

### JavaScript Helper (Drop into Any Web App)

```js
function getQrSlipUrl({ url, title, subtitle, layout = 'poster', print = false, fullscreen = false }) {
  const params = new URLSearchParams({ url });
  if (title) params.set('title', title);
  if (subtitle) params.set('subtitle', subtitle);
  if (layout) params.set('layout', layout);
  if (print) params.set('print', '1');
  if (fullscreen) params.set('fullscreen', '1');
  return `https://emrahman.github.io/qr-slip/?${params.toString()}`;
}
```

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Free Hosting (GitHub Pages)

This repo includes [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Push to `main` and enable **Settings → Pages → Source: GitHub Actions** to host it for free.
