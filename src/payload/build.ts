/**
 * Builders for common QR payloads, so callers don't need to remember
 * the string formats phones understand.
 */

const wifiEscape = (s: string) => s.replace(/([\;,:"])/g, '\\$1');
const vEscape = (s: string) => s.replace(/([\;,])/g, '\\$1').replace(/\n/g, '\\n');

export interface WifiPayload {
  ssid: string;
  password?: string;
  /** Default 'WPA' when a password is set, otherwise 'nopass'. */
  security?: 'WPA' | 'WEP' | 'nopass';
  hidden?: boolean;
}

export interface ContactPayload {
  firstName?: string;
  lastName?: string;
  organization?: string;
  title?: string;
  phone?: string;
  email?: string;
  url?: string;
  address?: string;
  note?: string;
}

export interface EventPayload {
  title: string;
  start: Date;
  end?: Date;
  location?: string;
  description?: string;
}

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export const payloads = {
  url: (url: string) => url,
  text: (text: string) => text,
  wifi: ({ ssid, password, security, hidden }: WifiPayload) => {
    const t = security ?? (password ? 'WPA' : 'nopass');
    let s = `WIFI:T:${t};S:${wifiEscape(ssid)};`;
    if (password && t !== 'nopass') s += `P:${wifiEscape(password)};`;
    if (hidden) s += 'H:true;';
    return s + ';';
  },
  email: (to: string, opts: { subject?: string; body?: string } = {}) => {
    const q = [
      opts.subject ? `subject=${encodeURIComponent(opts.subject)}` : '',
      opts.body ? `body=${encodeURIComponent(opts.body)}` : '',
    ].filter(Boolean);
    return `mailto:${to}${q.length ? `?${q.join('&')}` : ''}`;
  },
  phone: (number: string) => `tel:${number.replace(/[^\d+]/g, '')}`,
  sms: (number: string, message?: string) =>
    `SMSTO:${number.replace(/[^\d+]/g, '')}${message ? `:${message}` : ''}`,
  geo: (latitude: number, longitude: number, query?: string) =>
    `geo:${latitude},${longitude}${query ? `?q=${encodeURIComponent(query)}` : ''}`,
  contact: (c: ContactPayload) => {
    const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
    lines.push(`N:${vEscape(c.lastName ?? '')};${vEscape(c.firstName ?? '')};;;`);
    lines.push(`FN:${vEscape([c.firstName, c.lastName].filter(Boolean).join(' ') || c.organization || '')}`);
    if (c.organization) lines.push(`ORG:${vEscape(c.organization)}`);
    if (c.title) lines.push(`TITLE:${vEscape(c.title)}`);
    if (c.phone) lines.push(`TEL:${c.phone}`);
    if (c.email) lines.push(`EMAIL:${c.email}`);
    if (c.url) lines.push(`URL:${c.url}`);
    if (c.address) lines.push(`ADR:;;${vEscape(c.address)};;;;`);
    if (c.note) lines.push(`NOTE:${vEscape(c.note)}`);
    lines.push('END:VCARD');
    return lines.join('\n');
  },
  event: (e: EventPayload) => {
    const lines = ['BEGIN:VEVENT', `SUMMARY:${vEscape(e.title)}`, `DTSTART:${icsDate(e.start)}`];
    if (e.end) lines.push(`DTEND:${icsDate(e.end)}`);
    if (e.location) lines.push(`LOCATION:${vEscape(e.location)}`);
    if (e.description) lines.push(`DESCRIPTION:${vEscape(e.description)}`);
    lines.push('END:VEVENT');
    return lines.join('\n');
  },
};
