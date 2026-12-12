import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FileCode2,
  FileText,
  Grid2x2,
  ImagePlus,
  Link2,
  Mail,
  Maximize2,
  MessageSquare,
  Moon,
  Printer,
  QrCode,
  RotateCcw,
  Share2,
  ShieldCheck,
  Square,
  Sun,
  Rows2,
  Trash2,
  UserRound,
  Wifi,
} from 'lucide-react';
import type { ErrorCorrectionLevel, PayloadMode, PrintLayout, QrSlipState } from './types';
import { buildQrPayload, getDisplaySummary } from './utils/payload';
import {
  copyCanvasToClipboard,
  downloadBlob,
  generateQrDataUrl,
  generateQrSvg,
  renderQrExportCanvas,
} from './utils/qrRender';
import {
  decodeLocation,
  decodeStateFromHash,
  DEFAULT_STATE,
  encodeStateToHash,
} from './utils/shareHash';
import { QrPreviewCard } from './components/QrPreviewCard';
import { PrintSheet } from './components/PrintSheet';
import { FullscreenQrModal } from './components/FullscreenQrModal';
import { ApiDocsModal } from './components/ApiDocsModal';

const MODE_TABS: { id: PayloadMode; label: string; icon: typeof Link2 }[] = [
  { id: 'url', label: 'Link', icon: Link2 },
  { id: 'wifi', label: 'Wi-Fi', icon: Wifi },
  { id: 'text', label: 'Text', icon: FileText },
  { id: 'contact', label: 'Contact', icon: UserRound },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'sms', label: 'SMS', icon: MessageSquare },
];

const COLOR_PRESETS = [
  { name: 'Classic Ink', fg: '#111827', bg: '#ffffff' },
  { name: 'Ocean', fg: '#0f4c81', bg: '#f8fafc' },
  { name: 'Forest', fg: '#14532d', bg: '#f7fee7' },
  { name: 'Burgundy', fg: '#7f1d1d', bg: '#fffbeb' },
  { name: 'Indigo', fg: '#312e81', bg: '#eef2ff' },
];

const PRINT_LAYOUTS: { id: PrintLayout; label: string; desc: string; icon: typeof Square }[] = [
  { id: 'poster', label: 'Poster', desc: '1× full page', icon: Square },
  { id: 'half', label: 'Flyers', desc: '2× half page', icon: Rows2 },
  { id: 'slips', label: 'Slips', desc: '8× cuttable', icon: Grid2x2 },
];

export default function App() {
  const initialDecoded = useMemo(
    () => decodeLocation(window.location.search, window.location.hash),
    []
  );

  const [state, setState] = useState<QrSlipState>(() => initialDecoded?.state ?? DEFAULT_STATE);

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedAction, setCopiedAction] = useState<'image' | 'link' | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(initialDecoded?.autoFullscreen));
  const [isApiDocsOpen, setIsApiDocsOpen] = useState(false);
  const autoPrintTriggeredRef = useRef(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('qr-slip-theme');
      if (saved === 'dark' || saved === 'light') return saved;
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('qr-slip-theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const payload = useMemo(() => buildQrPayload(state), [state]);
  const summary = useMemo(() => getDisplaySummary(state), [state]);

  // Listen for manual hash changes (e.g. browser back/forward)
  useEffect(() => {
    const onHashChange = () => {
      const decoded = decodeStateFromHash(window.location.hash);
      if (decoded) setState(decoded);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Generate live QR preview whenever payload or style changes
  useEffect(() => {
    let cancelled = false;

    if (!payload) {
      setQrDataUrl(null);
      setQrError(null);
      return;
    }

    generateQrDataUrl(payload, state.style, 720)
      .then((url) => {
        if (!cancelled) {
          setQrDataUrl(url);
          setQrError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setQrDataUrl(null);
          setQrError(err instanceof Error ? err.message : 'Content is too long for a QR code.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [payload, state.style]);

  // Auto-trigger print dialog when ?print=1 is passed, once QR has rendered
  useEffect(() => {
    if (initialDecoded?.autoPrint && qrDataUrl && !autoPrintTriggeredRef.current) {
      autoPrintTriggeredRef.current = true;
      const timer = window.setTimeout(() => window.print(), 250);
      return () => window.clearTimeout(timer);
    }
  }, [initialDecoded, qrDataUrl]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2600);
  }

  function updateStyle<K extends keyof QrSlipState['style']>(
    key: K,
    value: QrSlipState['style'][K]
  ) {
    setState((prev) => ({
      ...prev,
      style: { ...prev.style, [key]: value },
    }));
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file (PNG, SVG, JPG).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateStyle('logoDataUrl', reader.result);
        showToast('Center logo added (error correction set to High).');
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleDownloadPng() {
    if (!payload) return;
    try {
      const canvas = await renderQrExportCanvas(payload, state.style, 1000);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('PNG generation failed');
      const slug = (state.style.title || state.mode || 'qr-slip')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      downloadBlob(blob, `${slug || 'qr-slip'}.png`);
      showToast('Downloaded PNG.');
    } catch {
      showToast('Could not export PNG.');
    }
  }

  async function handleDownloadSvg() {
    if (!payload) return;
    try {
      const svg = await generateQrSvg(payload, state.style);
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const slug = (state.style.title || state.mode || 'qr-slip')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      downloadBlob(blob, `${slug || 'qr-slip'}.svg`);
      showToast('Downloaded SVG.');
    } catch {
      showToast('Could not export SVG.');
    }
  }

  async function handleCopyImage() {
    if (!payload) return;
    try {
      const canvas = await renderQrExportCanvas(payload, state.style, 900);
      await copyCanvasToClipboard(canvas);
      setCopiedAction('image');
      showToast('QR image copied to clipboard.');
      window.setTimeout(() => setCopiedAction(null), 2000);
    } catch {
      showToast('Clipboard image copy not supported here — try Download PNG.');
    }
  }

  async function handleShareLink() {
    if (!payload) return;
    const hash = encodeStateToHash(state);
    window.history.replaceState(null, '', hash);
    const shareUrl = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedAction('link');
      showToast(
        state.style.logoDataUrl
          ? 'Share link copied (uploaded logo stays local).'
          : 'Shareable page link copied!'
      );
      window.setTimeout(() => setCopiedAction(null), 2000);
    } catch {
      showToast('URL updated in address bar — copy it to share.');
    }
  }

  function handlePrint() {
    if (!payload) return;
    window.print();
  }

  function handleReset() {
    setState({
      ...DEFAULT_STATE,
      url: { url: '' },
    });
    window.history.replaceState(null, '', window.location.pathname);
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast('Cleared form.');
  }

  return (
    <>
      <div className="app-shell no-print">
        <header className="top-bar">
          <div className="brand">
            <div className="brand-icon">
              <QrCode size={20} strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="brand-name">qr-slip</h1>
              <p className="brand-tagline">Free static QR generator &amp; print studio</p>
            </div>
          </div>

          <div className="top-actions">
            <span className="privacy-pill" title="Everything runs locally in your browser">
              <ShieldCheck size={14} />
              100% client-side · No expiring links
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setIsApiDocsOpen(true)}
              title="Link to qr-slip from another website"
            >
              <Code2 size={15} />
              URL API
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleReset}
              title="Clear all fields"
            >
              <RotateCcw size={14} />
              Reset
            </button>
          </div>
        </header>

        <main className="studio-grid">
          {/* LEFT: Content & Style Controls */}
          <section className="panel controls-panel" aria-label="QR Code Settings">
            <div className="section-block">
              <label className="section-label">1. What are you sharing?</label>
              <div className="mode-tabs" role="tablist">
                {MODE_TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={state.mode === id}
                    className={`mode-tab ${state.mode === id ? 'active' : ''}`}
                    onClick={() => setState((prev) => ({ ...prev, mode: id }))}
                  >
                    <Icon size={15} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="section-block form-fields">
              {state.mode === 'url' && (
                <div className="field">
                  <label htmlFor="input-url">Website URL</label>
                  <input
                    id="input-url"
                    type="url"
                    placeholder="https://example.com"
                    value={state.url.url}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, url: { url: e.target.value } }))
                    }
                    autoFocus
                  />
                  <span className="field-hint">
                    Encoded directly into the QR code — no redirect server, never expires.
                  </span>
                </div>
              )}

              {state.mode === 'wifi' && (
                <>
                  <div className="field">
                    <label htmlFor="wifi-ssid">Network Name (SSID)</label>
                    <input
                      id="wifi-ssid"
                      type="text"
                      placeholder="Guest Wi-Fi"
                      value={state.wifi.ssid}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          wifi: { ...prev.wifi, ssid: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="wifi-enc">Security</label>
                      <select
                        id="wifi-enc"
                        value={state.wifi.encryption}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            wifi: {
                              ...prev.wifi,
                              encryption: e.target.value as 'WPA' | 'WEP' | 'nopass',
                            },
                          }))
                        }
                      >
                        <option value="WPA">WPA / WPA2 / WPA3</option>
                        <option value="WEP">WEP</option>
                        <option value="nopass">Open (No Password)</option>
                      </select>
                    </div>
                    {state.wifi.encryption !== 'nopass' && (
                      <div className="field">
                        <label htmlFor="wifi-pass">Password</label>
                        <input
                          id="wifi-pass"
                          type="text"
                          placeholder="Network password"
                          value={state.wifi.password}
                          onChange={(e) =>
                            setState((prev) => ({
                              ...prev,
                              wifi: { ...prev.wifi, password: e.target.value },
                            }))
                          }
                        />
                      </div>
                    )}
                  </div>
                  <label className="checkbox-field">
                    <input
                      type="checkbox"
                      checked={state.wifi.hidden}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          wifi: { ...prev.wifi, hidden: e.target.checked },
                        }))
                      }
                    />
                    <span>Hidden network</span>
                  </label>
                </>
              )}

              {state.mode === 'text' && (
                <div className="field">
                  <label htmlFor="input-text">Text or Note</label>
                  <textarea
                    id="input-text"
                    rows={4}
                    placeholder="Write any text, instructions, or code to share..."
                    value={state.text.text}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, text: { text: e.target.value } }))
                    }
                  />
                </div>
              )}

              {state.mode === 'contact' && (
                <>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="c-first">First Name</label>
                      <input
                        id="c-first"
                        type="text"
                        placeholder="Alex"
                        value={state.contact.firstName}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            contact: { ...prev.contact, firstName: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="c-last">Last Name</label>
                      <input
                        id="c-last"
                        type="text"
                        placeholder="Rivera"
                        value={state.contact.lastName}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            contact: { ...prev.contact, lastName: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="c-phone">Phone</label>
                      <input
                        id="c-phone"
                        type="tel"
                        placeholder="+1 555 010 9988"
                        value={state.contact.phone}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            contact: { ...prev.contact, phone: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="c-email">Email</label>
                      <input
                        id="c-email"
                        type="email"
                        placeholder="alex@example.com"
                        value={state.contact.email}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            contact: { ...prev.contact, email: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="c-org">Organization</label>
                      <input
                        id="c-org"
                        type="text"
                        placeholder="Studio / Company"
                        value={state.contact.org}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            contact: { ...prev.contact, org: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="c-web">Website</label>
                      <input
                        id="c-web"
                        type="url"
                        placeholder="https://example.com"
                        value={state.contact.website}
                        onChange={(e) =>
                          setState((prev) => ({
                            ...prev,
                            contact: { ...prev.contact, website: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>
                </>
              )}

              {state.mode === 'email' && (
                <>
                  <div className="field">
                    <label htmlFor="e-to">Recipient Email</label>
                    <input
                      id="e-to"
                      type="email"
                      placeholder="hello@example.com"
                      value={state.email.to}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          email: { ...prev.email, to: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="e-subject">Subject (optional)</label>
                    <input
                      id="e-subject"
                      type="text"
                      placeholder="Quick question"
                      value={state.email.subject}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          email: { ...prev.email, subject: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="e-body">Message (optional)</label>
                    <textarea
                      id="e-body"
                      rows={3}
                      placeholder="Pre-filled email body..."
                      value={state.email.body}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          email: { ...prev.email, body: e.target.value },
                        }))
                      }
                    />
                  </div>
                </>
              )}

              {state.mode === 'sms' && (
                <>
                  <div className="field">
                    <label htmlFor="sms-phone">Phone Number</label>
                    <input
                      id="sms-phone"
                      type="tel"
                      placeholder="+1 555 010 9988"
                      value={state.sms.phone}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          sms: { ...prev.sms, phone: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="sms-msg">Pre-filled Message (optional)</label>
                    <textarea
                      id="sms-msg"
                      rows={3}
                      placeholder="Hey! Scanning from your QR slip..."
                      value={state.sms.message}
                      onChange={(e) =>
                        setState((prev) => ({
                          ...prev,
                          sms: { ...prev.sms, message: e.target.value },
                        }))
                      }
                    />
                  </div>
                </>
              )}
            </div>

            <hr className="divider" />

            {/* Label / Caption */}
            <div className="section-block">
              <label className="section-label">2. Label for sharing &amp; printing (optional)</label>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="slip-title">Title</label>
                  <input
                    id="slip-title"
                    type="text"
                    placeholder="e.g. Guest Wi-Fi or Scan for Menu"
                    value={state.style.title}
                    onChange={(e) => updateStyle('title', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="slip-subtitle">Subtitle / Caption</label>
                  <input
                    id="slip-subtitle"
                    type="text"
                    placeholder="e.g. Point your camera here"
                    value={state.style.subtitle}
                    onChange={(e) => updateStyle('subtitle', e.target.value)}
                  />
                </div>
              </div>
            </div>

            <hr className="divider" />

            {/* Style Controls */}
            <div className="section-block">
              <label className="section-label">3. Appearance</label>

              <div className="swatches-row">
                {COLOR_PRESETS.map((preset) => {
                  const active =
                    state.style.fgColor.toLowerCase() === preset.fg &&
                    state.style.bgColor.toLowerCase() === preset.bg;
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      className={`swatch-btn ${active ? 'active' : ''}`}
                      onClick={() =>
                        setState((prev) => ({
                          ...prev,
                          style: { ...prev.style, fgColor: preset.fg, bgColor: preset.bg },
                        }))
                      }
                      title={preset.name}
                    >
                      <span
                        className="swatch-dot"
                        style={{ backgroundColor: preset.fg, borderColor: preset.bg }}
                      />
                      <span>{preset.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="style-grid">
                <div className="field">
                  <label htmlFor="color-fg">Foreground</label>
                  <div className="color-input-wrap">
                    <input
                      id="color-fg"
                      type="color"
                      value={state.style.fgColor}
                      onChange={(e) => updateStyle('fgColor', e.target.value)}
                    />
                    <input
                      type="text"
                      value={state.style.fgColor}
                      onChange={(e) => updateStyle('fgColor', e.target.value)}
                      aria-label="Foreground hex color"
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="color-bg">Background</label>
                  <div className="color-input-wrap">
                    <input
                      id="color-bg"
                      type="color"
                      value={state.style.bgColor}
                      onChange={(e) => updateStyle('bgColor', e.target.value)}
                    />
                    <input
                      type="text"
                      value={state.style.bgColor}
                      onChange={(e) => updateStyle('bgColor', e.target.value)}
                      aria-label="Background hex color"
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="ec-level">Error Correction</label>
                  <select
                    id="ec-level"
                    value={state.style.logoDataUrl ? 'H' : state.style.ecLevel}
                    disabled={Boolean(state.style.logoDataUrl)}
                    onChange={(e) =>
                      updateStyle('ecLevel', e.target.value as ErrorCorrectionLevel)
                    }
                  >
                    <option value="L">Low (7%)</option>
                    <option value="M">Medium (15%)</option>
                    <option value="Q">Quartile (25%)</option>
                    <option value="H">High (30%)</option>
                  </select>
                </div>
              </div>

              <div className="logo-row">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={handleLogoUpload}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImagePlus size={15} />
                  {state.style.logoDataUrl ? 'Replace Center Logo' : 'Add Center Logo'}
                </button>
                {state.style.logoDataUrl && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      updateStyle('logoDataUrl', null);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* RIGHT: Live Preview, Export & Print Studio */}
          <aside className="panel preview-panel" aria-label="Preview and Export">
            <QrPreviewCard
              qrDataUrl={qrDataUrl}
              payload={payload}
              summary={summary}
              style={state.style}
              error={qrError}
              onOpenFullscreen={() => setIsFullscreen(true)}
            />

            <button
              type="button"
              className="btn btn-primary btn-fullscreen"
              disabled={!payload}
              onClick={() => setIsFullscreen(true)}
            >
              <Maximize2 size={16} />
              Fullscreen for Scanning
            </button>

            <div className="action-grid">
              <button
                type="button"
                className="btn btn-secondary"
                disabled={!payload}
                onClick={handleCopyImage}
              >
                {copiedAction === 'image' ? <Check size={16} /> : <Copy size={16} />}
                {copiedAction === 'image' ? 'Copied!' : 'Copy Image'}
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={!payload}
                onClick={handleShareLink}
              >
                {copiedAction === 'link' ? <Check size={16} /> : <Share2 size={16} />}
                {copiedAction === 'link' ? 'Link Copied!' : 'Share Page Link'}
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={!payload}
                onClick={handleDownloadPng}
              >
                <Download size={16} />
                Download PNG
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                disabled={!payload}
                onClick={handleDownloadSvg}
              >
                <FileCode2 size={16} />
                Download SVG
              </button>
            </div>

            <div className="print-studio">
              <div className="print-studio-header">
                <span className="section-label" style={{ marginBottom: 0 }}>
                  Print Studio
                </span>
                <span className="print-hint">Clean paper layout, no UI chrome</span>
              </div>

              <div className="print-layout-picker">
                {PRINT_LAYOUTS.map(({ id, label, desc, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    className={`layout-option ${state.printLayout === id ? 'active' : ''}`}
                    onClick={() => setState((prev) => ({ ...prev, printLayout: id }))}
                  >
                    <Icon size={16} />
                    <span className="layout-name">{label}</span>
                    <span className="layout-desc">{desc}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="btn btn-print"
                disabled={!payload}
                onClick={handlePrint}
              >
                <Printer size={16} />
                Print {PRINT_LAYOUTS.find((l) => l.id === state.printLayout)?.label}
              </button>
            </div>
          </aside>
        </main>

        <footer className="footer">
          <span>
            <strong>qr-slip</strong> — Open &amp; free forever. QR codes are generated directly in
            your browser with zero tracking or servers. ·{' '}
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => setIsApiDocsOpen(true)}
            >
              URL API
            </button>{' '}
            ·{' '}
            <a href="./llms.txt" target="_blank" rel="noreferrer" className="footer-link">
              llms.txt
            </a>
          </span>
        </footer>

        {toast && (
          <div className="toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </div>

      {/* URL API documentation modal */}
      <ApiDocsModal
        open={isApiDocsOpen}
        onClose={() => setIsApiDocsOpen(false)}
        state={state}
      />

      {/* Fullscreen scan modal */}
      <FullscreenQrModal
        open={isFullscreen}
        onClose={() => setIsFullscreen(false)}
        qrDataUrl={qrDataUrl}
        style={state.style}
        summary={summary}
      />

      {/* Print-only sheet */}
      <PrintSheet
        qrDataUrl={qrDataUrl}
        layout={state.printLayout}
        style={state.style}
        summary={summary}
      />
    </>
  );
}
