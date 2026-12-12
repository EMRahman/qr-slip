import { useEffect, useState } from 'react';
import { Check, Code2, Copy, ExternalLink, X } from 'lucide-react';
import type { QrSlipState } from '../types';
import { buildReadableApiUrl } from '../utils/shareHash';

interface ApiDocsModalProps {
  open: boolean;
  onClose: () => void;
  state: QrSlipState;
}

export function ApiDocsModal({ open, onClose, state }: ApiDocsModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const base = `${window.location.origin}${window.location.pathname}`;
  const liveExampleUrl = buildReadableApiUrl(state, base);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(liveExampleUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div
      className="modal-backdrop no-print"
      role="dialog"
      aria-modal="true"
      aria-label="URL Integration API Documentation"
      onClick={onClose}
    >
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <Code2 size={18} />
            <h2>URL Integration API</h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-intro">
            Any webpage can link directly to <strong>qr-slip</strong> with query parameters (or hash
            parameters) to pre-generate a printable or fullscreen QR code — zero backend required.
          </p>

          <div className="api-example-box">
            <div className="api-example-header">
              <span>Live link for your current QR</span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopy}>
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy URL'}
              </button>
            </div>
            <code className="api-code">{liveExampleUrl}</code>
          </div>

          <div className="api-table-wrap">
            <table className="api-table">
              <thead>
                <tr>
                  <th>Parameter</th>
                  <th>Values / Example</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>url</code></td>
                  <td><code>https://example.com</code></td>
                  <td>Website link to encode (auto-selects Link mode)</td>
                </tr>
                <tr>
                  <td><code>text</code></td>
                  <td><code>Hello world</code></td>
                  <td>Plain text / note (auto-selects Text mode)</td>
                </tr>
                <tr>
                  <td><code>ssid</code>, <code>password</code>, <code>encryption</code></td>
                  <td><code>GuestWiFi</code>, <code>WPA|WEP|nopass</code></td>
                  <td>Wi-Fi login QR (auto-selects Wi-Fi mode)</td>
                </tr>
                <tr>
                  <td><code>email</code>, <code>subject</code>, <code>body</code></td>
                  <td><code>hi@example.com</code></td>
                  <td>Pre-filled email QR</td>
                </tr>
                <tr>
                  <td><code>sms</code>, <code>message</code></td>
                  <td><code>+15550109988</code></td>
                  <td>Pre-filled SMS QR</td>
                </tr>
                <tr>
                  <td><code>title</code>, <code>subtitle</code></td>
                  <td><code>Join CyberQueue</code></td>
                  <td>Label printed/shown below the QR code</td>
                </tr>
                <tr>
                  <td><code>layout</code></td>
                  <td><code>poster</code> | <code>half</code> | <code>slips</code></td>
                  <td>Print Studio layout (1×, 2×, or 8× cuttable)</td>
                </tr>
                <tr>
                  <td><code>fg</code>, <code>bg</code></td>
                  <td><code>111827</code>, <code>ffffff</code></td>
                  <td>Foreground / background hex colors</td>
                </tr>
                <tr>
                  <td><code>ec</code></td>
                  <td><code>L</code> | <code>M</code> | <code>Q</code> | <code>H</code></td>
                  <td>Error correction level (default <code>M</code>)</td>
                </tr>
                <tr>
                  <td><code>fullscreen</code></td>
                  <td><code>1</code></td>
                  <td>Opens straight into fullscreen phone scan mode</td>
                </tr>
                <tr>
                  <td><code>print</code></td>
                  <td><code>1</code></td>
                  <td>Opens the print dialog automatically once ready</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="api-footer-links">
            <a href="./llms.txt" target="_blank" rel="noreferrer" className="api-link">
              <ExternalLink size={14} />
              Machine-readable spec (<code>llms.txt</code>)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
