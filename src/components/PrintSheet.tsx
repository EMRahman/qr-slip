import type { PrintLayout, QrStyle } from '../types';

interface PrintSheetProps {
  qrDataUrl: string | null;
  layout: PrintLayout;
  style: QrStyle;
  summary: string;
}

export function PrintSheet({ qrDataUrl, layout, style, summary }: PrintSheetProps) {
  if (!qrDataUrl) return null;

  const count = layout === 'poster' ? 1 : layout === 'half' ? 2 : 8;
  const items = Array.from({ length: count }, (_, i) => i);

  return (
    <div className={`print-only print-sheet print-layout-${layout}`}>
      {items.map((idx) => (
        <div
          key={idx}
          className="print-slip"
          style={{
            backgroundColor: style.bgColor,
            color: style.fgColor,
          }}
        >
          <div className="print-qr-wrap">
            <img src={qrDataUrl} alt="QR Code" className="print-qr-img" />
            {style.logoDataUrl && (
              <div
                className="print-logo-badge"
                style={{ backgroundColor: style.bgColor }}
              >
                <img src={style.logoDataUrl} alt="" />
              </div>
            )}
          </div>
          {style.title.trim() && <div className="print-title">{style.title.trim()}</div>}
          {style.subtitle.trim() && (
            <div className="print-subtitle">{style.subtitle.trim()}</div>
          )}
          {!style.title.trim() && !style.subtitle.trim() && summary && (
            <div className="print-summary">{summary}</div>
          )}
        </div>
      ))}
    </div>
  );
}
