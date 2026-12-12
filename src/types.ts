export type PayloadMode = 'url' | 'wifi' | 'text' | 'contact' | 'email' | 'sms';

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export type PrintLayout = 'poster' | 'half' | 'slips';

export interface UrlPayload {
  url: string;
}

export interface WifiPayload {
  ssid: string;
  password: string;
  encryption: 'WPA' | 'WEP' | 'nopass';
  hidden: boolean;
}

export interface TextPayload {
  text: string;
}

export interface ContactPayload {
  firstName: string;
  lastName: string;
  org: string;
  phone: string;
  email: string;
  website: string;
}

export interface EmailPayload {
  to: string;
  subject: string;
  body: string;
}

export interface SmsPayload {
  phone: string;
  message: string;
}

export interface QrStyle {
  fgColor: string;
  bgColor: string;
  ecLevel: ErrorCorrectionLevel;
  title: string;
  subtitle: string;
  logoDataUrl: string | null;
}

export interface QrSlipState {
  mode: PayloadMode;
  url: UrlPayload;
  wifi: WifiPayload;
  text: TextPayload;
  contact: ContactPayload;
  email: EmailPayload;
  sms: SmsPayload;
  style: QrStyle;
  printLayout: PrintLayout;
}
