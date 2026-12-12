import { AlertTriangle, Maximize2, QrCode } from 'lucide-react';
import type { QrStyle } from '../types';
import { checkContrast } from '../utils/payload';

interface QrPreviewCardProps {
  qrDataUrl: string | null;
  payload: string;
  summary: string;
  style: QrStyle;
  error: string | null;
  onOpenFullscreen: () => void;
}

export function QrPreviewCard({
  qrDataUrl,
  payload,
  summary,
  style,
  error,
  onOpenFullscreen,
}: QrPreviewCardProps) {
  const contrast = checkContrast(style.fgColor, style.bgColor);

  return (
    <div className="preview-wrapper">
      <div
        className={`qr-card ${qrDataUrl && payload ? 'qr-card-clickable' : ''}`}
        style={{
          backgroundColor: style.bgColor,
          color: style.fgColor,
        }}
        onClick={qrDataUrl && payload ? onOpenFullscreen : undefined}
        role={qrDataUrl && payload ? 'button' : undefined}
        tabIndex={qrDataUrl && payload ? 0 : undefined}
        onKeyDown={
          qrDataUrl && payload
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenFullscreen();
                }
              }
            : undefined
        }
        title={qrDataUrl && payload ? 'Tap to show fullscreen for scanning' : undefined}
      >
        {qrDataUrl && payload && (
          <span className="qr-expand-badge" aria-hidden="true">
            <Maximize2 size={14} />
          </span>
        )}
        {qrDataUrl && payload ? (
          <div className="qr-graphic-box">
            <img
              src={qrDataUrl}
              alt={style.title ? `QR code for ${style.title}` : 'Generated QR code'}
              className="qr-image"
            />
            {style.logoDataUrl && (
              <div
                className="qr-logo-badge"
                style={{ backgroundColor: style.bgColor }}
              >
                <img src={style.logoDataUrl} alt="Center logo" />
              </div>
            )}
          </div>
        ) : (
          <div className="qr-placeholder">
            <QrCode size={48} strokeWidth={1.5} />
            <p>{error || 'Enter content on the left to generate a QR code'}</p>
          </div>
        )}

        {(style.title.trim() || style.subtitle.trim()) && (
          <div className="qr-card-caption">
            {style.title.trim() && <h2 className="qr-card-title">{style.title.trim()}</h2>}
            {style.subtitle.trim() && (
              <p className="qr-card-subtitle">{style.subtitle.trim()}</p>
            )}
          </div>
        )}

        {payload && !style.title.trim() && !style.subtitle.trim() && summary && (
          <div className="qr-card-summary" title={payload}>
            {summary}
          </div>
        )}
      </div>

      {(contrast.lowContrast || contrast.inverted) && (
        <div className="contrast-warning" role="alert">
          <AlertTriangle size={16} />
          <span>
            {contrast.inverted
              ? 'Light-on-dark QR codes may fail on some older scanners. Dark foreground on light background scans most reliably.'
              : `Low color contrast (${contrast.ratio.toFixed(1)}:1). Increase contrast so scanners can read it easily.`}
          </span>
        </div>
      )}
    </div>
  );
}
