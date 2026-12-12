import type { QrSlipState } from '../types';

function escapeWifiValue(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1');
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function buildQrPayload(state: QrSlipState): string {
  switch (state.mode) {
    case 'url':
      return normalizeUrl(state.url.url);

    case 'wifi': {
      const ssid = state.wifi.ssid.trim();
      if (!ssid) return '';
      const enc = state.wifi.encryption;
      const pass = enc === 'nopass' ? '' : escapeWifiValue(state.wifi.password);
      const hidden = state.wifi.hidden ? 'H:true;' : '';
      return `WIFI:T:${enc};S:${escapeWifiValue(ssid)};P:${pass};${hidden};`;
    }

    case 'text':
      return state.text.text.trim();

    case 'contact': {
      const { firstName, lastName, org, phone, email, website } = state.contact;
      const hasAny = [firstName, lastName, org, phone, email, website].some(
        (v) => v.trim().length > 0
      );
      if (!hasAny) return '';
      const fn = `${firstName.trim()} ${lastName.trim()}`.trim() || org.trim() || 'Contact';
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${lastName.trim()};${firstName.trim()};;;`,
        `FN:${fn}`,
      ];
      if (org.trim()) lines.push(`ORG:${org.trim()}`);
      if (phone.trim()) lines.push(`TEL;TYPE=CELL:${phone.trim()}`);
      if (email.trim()) lines.push(`EMAIL:${email.trim()}`);
      if (website.trim()) lines.push(`URL:${normalizeUrl(website)}`);
      lines.push('END:VCARD');
      return lines.join('\n');
    }

    case 'email': {
      const to = state.email.to.trim();
      if (!to) return '';
      const params = new URLSearchParams();
      if (state.email.subject.trim()) params.set('subject', state.email.subject.trim());
      if (state.email.body.trim()) params.set('body', state.email.body.trim());
      const query = params.toString();
      return query ? `mailto:${to}?${query}` : `mailto:${to}`;
    }

    case 'sms': {
      const phone = state.sms.phone.trim();
      if (!phone) return '';
      const msg = state.sms.message.trim();
      return msg ? `smsto:${phone}:${msg}` : `smsto:${phone}`;
    }
  }
}

export function getDisplaySummary(state: QrSlipState): string {
  switch (state.mode) {
    case 'url':
      return state.url.url.trim().replace(/^https?:\/\//i, '');
    case 'wifi':
      return state.wifi.ssid.trim() ? `Wi-Fi: ${state.wifi.ssid.trim()}` : '';
    case 'text': {
      const t = state.text.text.trim();
      return t.length > 60 ? `${t.slice(0, 57)}…` : t;
    }
    case 'contact': {
      const name = `${state.contact.firstName} ${state.contact.lastName}`.trim();
      return name || state.contact.org.trim() || state.contact.email.trim();
    }
    case 'email':
      return state.email.to.trim();
    case 'sms':
      return state.sms.phone.trim();
  }
}

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function relativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function checkContrast(fgHex: string, bgHex: string): {
  ratio: number;
  lowContrast: boolean;
  inverted: boolean;
} {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  if (!fg || !bg) {
    return { ratio: 21, lowContrast: false, inverted: false };
  }
  const lFg = relativeLuminance(...fg);
  const lBg = relativeLuminance(...bg);
  const lighter = Math.max(lFg, lBg);
  const darker = Math.min(lFg, lBg);
  const ratio = (lighter + 0.05) / (darker + 0.05);
  return {
    ratio,
    lowContrast: ratio < 3.5,
    inverted: lFg > lBg,
  };
}
