import type { ErrorCorrectionLevel, PayloadMode, PrintLayout, QrSlipState } from '../types';

export const DEFAULT_STATE: QrSlipState = {
  mode: 'url',
  url: { url: 'https://example.com' },
  wifi: { ssid: '', password: '', encryption: 'WPA', hidden: false },
  text: { text: '' },
  contact: { firstName: '', lastName: '', org: '', phone: '', email: '', website: '' },
  email: { to: '', subject: '', body: '' },
  sms: { phone: '', message: '' },
  style: {
    fgColor: '#111827',
    bgColor: '#ffffff',
    ecLevel: 'M',
    title: '',
    subtitle: '',
    logoDataUrl: null,
  },
  printLayout: 'poster',
};

const VALID_MODES: PayloadMode[] = ['url', 'wifi', 'text', 'contact', 'email', 'sms'];
const VALID_EC: ErrorCorrectionLevel[] = ['L', 'M', 'Q', 'H'];
const VALID_LAYOUTS: PrintLayout[] = ['poster', 'half', 'slips'];

export interface DecodedLocation {
  state: QrSlipState;
  autoFullscreen: boolean;
  autoPrint: boolean;
}

function normalizeColor(raw: string | null, fallback: string): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(trimmed)) return trimmed;
  if (/^[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(trimmed)) return `#${trimmed}`;
  return fallback;
}

function isTruthyFlag(val: string | null): boolean {
  if (!val) return false;
  const v = val.toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

export function encodeStateToHash(state: QrSlipState): string {
  const params = new URLSearchParams();
  params.set('m', state.mode);

  switch (state.mode) {
    case 'url':
      if (state.url.url) params.set('u', state.url.url);
      break;
    case 'wifi':
      if (state.wifi.ssid) params.set('ws', state.wifi.ssid);
      if (state.wifi.password) params.set('wp', state.wifi.password);
      if (state.wifi.encryption !== 'WPA') params.set('we', state.wifi.encryption);
      if (state.wifi.hidden) params.set('wh', '1');
      break;
    case 'text':
      if (state.text.text) params.set('tx', state.text.text);
      break;
    case 'contact':
      if (state.contact.firstName) params.set('cf', state.contact.firstName);
      if (state.contact.lastName) params.set('cl', state.contact.lastName);
      if (state.contact.org) params.set('co', state.contact.org);
      if (state.contact.phone) params.set('cp', state.contact.phone);
      if (state.contact.email) params.set('ce', state.contact.email);
      if (state.contact.website) params.set('cw', state.contact.website);
      break;
    case 'email':
      if (state.email.to) params.set('et', state.email.to);
      if (state.email.subject) params.set('es', state.email.subject);
      if (state.email.body) params.set('eb', state.email.body);
      break;
    case 'sms':
      if (state.sms.phone) params.set('sp', state.sms.phone);
      if (state.sms.message) params.set('sm', state.sms.message);
      break;
  }

  if (state.style.title) params.set('t', state.style.title);
  if (state.style.subtitle) params.set('s', state.style.subtitle);
  if (state.style.fgColor !== '#111827') params.set('fg', state.style.fgColor);
  if (state.style.bgColor !== '#ffffff') params.set('bg', state.style.bgColor);
  if (state.style.ecLevel !== 'M') params.set('ec', state.style.ecLevel);
  if (state.printLayout !== 'poster') params.set('pl', state.printLayout);

  return `#${params.toString()}`;
}

export function buildReadableApiUrl(state: QrSlipState, originAndPath: string): string {
  const params = new URLSearchParams();

  switch (state.mode) {
    case 'url':
      if (state.url.url) params.set('url', state.url.url);
      break;
    case 'wifi':
      params.set('mode', 'wifi');
      if (state.wifi.ssid) params.set('ssid', state.wifi.ssid);
      if (state.wifi.password) params.set('password', state.wifi.password);
      if (state.wifi.encryption !== 'WPA') params.set('encryption', state.wifi.encryption);
      if (state.wifi.hidden) params.set('hidden', '1');
      break;
    case 'text':
      if (state.text.text) params.set('text', state.text.text);
      break;
    case 'contact':
      params.set('mode', 'contact');
      if (state.contact.firstName) params.set('firstName', state.contact.firstName);
      if (state.contact.lastName) params.set('lastName', state.contact.lastName);
      if (state.contact.org) params.set('org', state.contact.org);
      if (state.contact.phone) params.set('phone', state.contact.phone);
      if (state.contact.email) params.set('email', state.contact.email);
      if (state.contact.website) params.set('website', state.contact.website);
      break;
    case 'email':
      if (state.email.to) params.set('email', state.email.to);
      if (state.email.subject) params.set('subject', state.email.subject);
      if (state.email.body) params.set('body', state.email.body);
      break;
    case 'sms':
      if (state.sms.phone) params.set('sms', state.sms.phone);
      if (state.sms.message) params.set('message', state.sms.message);
      break;
  }

  if (state.style.title) params.set('title', state.style.title);
  if (state.style.subtitle) params.set('subtitle', state.style.subtitle);
  if (state.style.fgColor !== '#111827') params.set('fg', state.style.fgColor.replace('#', ''));
  if (state.style.bgColor !== '#ffffff') params.set('bg', state.style.bgColor.replace('#', ''));
  if (state.style.ecLevel !== 'M') params.set('ec', state.style.ecLevel);
  if (state.printLayout !== 'poster') params.set('layout', state.printLayout);

  const qs = params.toString();
  return qs ? `${originAndPath}?${qs}` : originAndPath;
}

function decodeParams(params: URLSearchParams): DecodedLocation | null {
  const explicitMode = (params.get('mode') ?? params.get('m')) as PayloadMode | null;

  // Infer mode from human-readable params if mode/m isn't explicitly set
  let mode: PayloadMode | null =
    explicitMode && VALID_MODES.includes(explicitMode) ? explicitMode : null;

  if (!mode) {
    if (params.has('url') || params.has('u')) mode = 'url';
    else if (params.has('ssid') || params.has('ws')) mode = 'wifi';
    else if (params.has('text') || params.has('tx')) mode = 'text';
    else if (params.has('sms') || params.has('sp')) mode = 'sms';
    else if (params.has('email') || params.has('et')) mode = 'email';
    else if (
      params.has('firstName') ||
      params.has('lastName') ||
      params.has('cf') ||
      params.has('cl')
    ) {
      mode = 'contact';
    }
  }

  if (!mode) return null;

  const ecRaw = (params.get('ec') ?? '').toUpperCase() as ErrorCorrectionLevel;
  const layoutRaw = (params.get('layout') ?? params.get('pl') ?? '').toLowerCase() as PrintLayout;
  const encRaw = params.get('encryption') ?? params.get('we');

  const state: QrSlipState = {
    mode,
    url: { url: params.get('url') ?? params.get('u') ?? '' },
    wifi: {
      ssid: params.get('ssid') ?? params.get('ws') ?? '',
      password: params.get('password') ?? params.get('wp') ?? '',
      encryption: encRaw === 'WEP' || encRaw === 'nopass' ? encRaw : 'WPA',
      hidden: isTruthyFlag(params.get('hidden') ?? params.get('wh')),
    },
    text: { text: params.get('text') ?? params.get('tx') ?? '' },
    contact: {
      firstName: params.get('firstName') ?? params.get('cf') ?? '',
      lastName: params.get('lastName') ?? params.get('cl') ?? '',
      org: params.get('org') ?? params.get('co') ?? '',
      phone: params.get('phone') ?? params.get('cp') ?? '',
      email: params.get('email') ?? params.get('ce') ?? '',
      website: params.get('website') ?? params.get('cw') ?? '',
    },
    email: {
      to: params.get('email') ?? params.get('to') ?? params.get('et') ?? '',
      subject: params.get('subject') ?? params.get('es') ?? '',
      body: params.get('body') ?? params.get('eb') ?? '',
    },
    sms: {
      phone: params.get('sms') ?? params.get('phone') ?? params.get('sp') ?? '',
      message: params.get('message') ?? params.get('sm') ?? '',
    },
    style: {
      fgColor: normalizeColor(params.get('fg'), '#111827'),
      bgColor: normalizeColor(params.get('bg'), '#ffffff'),
      ecLevel: VALID_EC.includes(ecRaw) ? ecRaw : 'M',
      title: params.get('title') ?? params.get('t') ?? '',
      subtitle: params.get('subtitle') ?? params.get('s') ?? '',
      logoDataUrl: null,
    },
    printLayout: VALID_LAYOUTS.includes(layoutRaw) ? layoutRaw : 'poster',
  };

  return {
    state,
    autoFullscreen: isTruthyFlag(params.get('fullscreen') ?? params.get('fs')),
    autoPrint: isTruthyFlag(params.get('print')),
  };
}

export function decodeStateFromHash(hash: string): QrSlipState | null {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean) return null;
  return decodeParams(new URLSearchParams(clean))?.state ?? null;
}

export function decodeLocation(search: string, hash: string): DecodedLocation | null {
  const cleanHash = hash.replace(/^#/, '').trim();
  if (cleanHash) {
    const fromHash = decodeParams(new URLSearchParams(cleanHash));
    if (fromHash) return fromHash;
  }

  const cleanSearch = search.replace(/^\?/, '').trim();
  if (cleanSearch) {
    return decodeParams(new URLSearchParams(cleanSearch));
  }

  return null;
}
