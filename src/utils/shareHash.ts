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

export function decodeStateFromHash(hash: string): QrSlipState | null {
  const clean = hash.replace(/^#/, '').trim();
  if (!clean) return null;

  const params = new URLSearchParams(clean);
  const modeParam = params.get('m') as PayloadMode | null;
  if (!modeParam || !VALID_MODES.includes(modeParam)) return null;

  const ecParam = params.get('ec') as ErrorCorrectionLevel | null;
  const plParam = params.get('pl') as PrintLayout | null;
  const weParam = params.get('we');

  return {
    mode: modeParam,
    url: { url: params.get('u') ?? '' },
    wifi: {
      ssid: params.get('ws') ?? '',
      password: params.get('wp') ?? '',
      encryption: weParam === 'WEP' || weParam === 'nopass' ? weParam : 'WPA',
      hidden: params.get('wh') === '1',
    },
    text: { text: params.get('tx') ?? '' },
    contact: {
      firstName: params.get('cf') ?? '',
      lastName: params.get('cl') ?? '',
      org: params.get('co') ?? '',
      phone: params.get('cp') ?? '',
      email: params.get('ce') ?? '',
      website: params.get('cw') ?? '',
    },
    email: {
      to: params.get('et') ?? '',
      subject: params.get('es') ?? '',
      body: params.get('eb') ?? '',
    },
    sms: {
      phone: params.get('sp') ?? '',
      message: params.get('sm') ?? '',
    },
    style: {
      fgColor: params.get('fg') || '#111827',
      bgColor: params.get('bg') || '#ffffff',
      ecLevel: ecParam && VALID_EC.includes(ecParam) ? ecParam : 'M',
      title: params.get('t') ?? '',
      subtitle: params.get('s') ?? '',
      logoDataUrl: null,
    },
    printLayout: plParam && VALID_LAYOUTS.includes(plParam) ? plParam : 'poster',
  };
}
