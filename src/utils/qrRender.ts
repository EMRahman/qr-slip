import QRCode from 'qrcode';
import type { ErrorCorrectionLevel, QrStyle } from '../types';

function effectiveEcLevel(style: QrStyle): ErrorCorrectionLevel {
  return style.logoDataUrl ? 'H' : style.ecLevel;
}

export async function generateQrDataUrl(
  payload: string,
  style: QrStyle,
  width = 512
): Promise<string> {
  return QRCode.toDataURL(payload, {
    width,
    margin: 2,
    errorCorrectionLevel: effectiveEcLevel(style),
    color: {
      dark: style.fgColor,
      light: style.bgColor,
    },
  });
}

export async function generateQrSvg(payload: string, style: QrStyle): Promise<string> {
  let svg = await QRCode.toString(payload, {
    type: 'svg',
    margin: 2,
    errorCorrectionLevel: effectiveEcLevel(style),
    color: {
      dark: style.fgColor,
      light: style.bgColor,
    },
  });

  if (style.logoDataUrl) {
    const viewBoxMatch = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
    const vbSize = viewBoxMatch ? Number(viewBoxMatch[1]) : 40;
    const logoSize = vbSize * 0.22;
    const pad = vbSize * 0.035;
    const boxSize = logoSize + pad * 2;
    const boxPos = (vbSize - boxSize) / 2;
    const logoPos = (vbSize - logoSize) / 2;
    const radius = vbSize * 0.04;

    const overlay = `<rect x="${boxPos}" y="${boxPos}" width="${boxSize}" height="${boxSize}" rx="${radius}" fill="${style.bgColor}" /><image href="${style.logoDataUrl}" x="${logoPos}" y="${logoPos}" width="${logoSize}" height="${logoSize}" preserveAspectRatio="xMidYMid meet" />`;
    svg = svg.replace('</svg>', `${overlay}</svg>`);
  }

  return svg;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function renderQrExportCanvas(
  payload: string,
  style: QrStyle,
  qrSize = 900
): Promise<HTMLCanvasElement> {
  const hasTitle = style.title.trim().length > 0;
  const hasSubtitle = style.subtitle.trim().length > 0;
  const padding = Math.round(qrSize * 0.08);
  const titleBlockHeight = hasTitle ? 76 : 0;
  const subtitleBlockHeight = hasSubtitle ? 56 : 0;
  const extraBottom = hasTitle || hasSubtitle ? 24 : 0;

  const width = qrSize + padding * 2;
  const height = qrSize + padding * 2 + titleBlockHeight + subtitleBlockHeight + extraBottom;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize canvas context');

  // Card background
  ctx.fillStyle = style.bgColor;
  ctx.fillRect(0, 0, width, height);

  // Draw QR image
  const qrDataUrl = await generateQrDataUrl(payload, style, qrSize);
  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, padding, padding, qrSize, qrSize);

  // Draw optional center logo
  if (style.logoDataUrl) {
    try {
      const logoImg = await loadImage(style.logoDataUrl);
      const logoSize = Math.round(qrSize * 0.2);
      const boxPad = Math.round(qrSize * 0.03);
      const boxSize = logoSize + boxPad * 2;
      const boxX = padding + (qrSize - boxSize) / 2;
      const boxY = padding + (qrSize - boxSize) / 2;
      const radius = Math.round(boxSize * 0.16);

      ctx.fillStyle = style.bgColor;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxSize, boxSize, radius);
      ctx.fill();

      ctx.drawImage(
        logoImg,
        padding + (qrSize - logoSize) / 2,
        padding + (qrSize - logoSize) / 2,
        logoSize,
        logoSize
      );
    } catch {
      // Ignore invalid logo image on export
    }
  }

  // Draw optional title & subtitle
  let textY = padding + qrSize + 24;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  if (hasTitle) {
    ctx.fillStyle = style.fgColor;
    ctx.font = '700 48px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(style.title.trim(), width / 2, textY, qrSize);
    textY += titleBlockHeight;
  }

  if (hasSubtitle) {
    ctx.fillStyle = style.fgColor;
    ctx.globalAlpha = 0.72;
    ctx.font = '500 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(style.subtitle.trim(), width / 2, textY, qrSize);
    ctx.globalAlpha = 1;
  }

  return canvas;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function copyCanvasToClipboard(canvas: HTMLCanvasElement): Promise<void> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Failed to create PNG blob');
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    throw new Error('Clipboard image copy is not supported in this browser');
  }
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
}
