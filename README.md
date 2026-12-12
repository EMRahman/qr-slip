# qr-slip

A free, zero-backend QR code generator and print studio. Everything runs 100% client-side in your browser — no accounts, no tracking redirects, and no expiring links.

## Features

- **6 QR Payload Modes:** Website URL, Wi-Fi login, plain text/notes, Contact card (vCard), Email, and SMS
- **Custom Styling:** Color presets, custom foreground/background pickers with automatic contrast warnings, optional title/subtitle caption, error correction control, and optional center logo upload
- **Instant Share & Export:**
  - Copy crisp PNG card straight to clipboard
  - Download high-res **PNG** or vector **SVG**
  - **Share Page Link:** Encodes your QR slip into the URL hash (`#m=...`) so anyone can open, scan, or print it with zero backend storage
- **Print Studio (`@media print`):** One-click clean print layouts — **Poster** (1× full page), **Flyers** (2× half page), or **Slips** (8× cuttable 2×4 cards)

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
