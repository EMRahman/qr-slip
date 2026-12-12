import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { QrStyle } from '../types';

interface FullscreenQrModalProps {
  open: boolean;
  onClose: () => void;
  qrDataUrl: string | null;
  style: QrStyle;
  summary: string;
}

export function FullscreenQrModal({
  open,
  onClose,
  qrDataUrl,
  style,
  summary,
}: FullscreenQrModalProps) {
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    // Keep phone screen awake while showing QR code (if supported)
    let wakeLock: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (nav.wakeLock) {
      nav.wakeLock
        .request('screen')
        .then((sentinel) => {
          wakeLock = sentinel;
        })
        .catch(() => {
          // Ignore wake lock rejection
        });
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      wakeLock?.release().catch(() => {});
    };
  }, [open, onClose]);

  if (!open || !qrDataUrl) return null;

  return (
    <div
      className="fullscreen-overlay no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Fullscreen QR code"
      onClick={onClose}
    >
      <button
        type="button"
        className="fullscreen-close"
        onClick={onClose}
        aria-label="Close fullscreen"
      >
        <X size={22} />
        <span>Close</span>
      </button>

      <div
        className="fullscreen-card"
        style={{
          backgroundColor: style.bgColor,
          color: style.fgColor,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="fullscreen-qr-box">
          <img
            src={qrDataUrl}
            alt={style.title ? `QR code for ${style.title}` : 'Fullscreen QR code'}
            className="qr-image"
          />
          {style.logoDataUrl && (
            <div
              className="qr-logo-badge"
              style={{ backgroundColor: style.bgColor }}
            >
              <img src={style.logoDataUrl} alt="" />
            </div>
          )}
        </div>

        {(style.title.trim() || style.subtitle.trim()) && (
          <div className="fullscreen-caption">
            {style.title.trim() && <h2 className="fullscreen-title">{style.title.trim()}</h2>}
            {style.subtitle.trim() && (
              <p className="fullscreen-subtitle">{style.subtitle.trim()}</p>
            )}
          </div>
        )}

        {!style.title.trim() && !style.subtitle.trim() && summary && (
          <div className="fullscreen-summary">{summary}</div>
        )}
      </div>

      <p className="fullscreen-tip">Tap anywhere outside or press Esc to close</p>
    </div>
  );
}
