/** Structured view of a scanned value. */
export type ParsedPayload =
  | { type: 'url'; url: string }
  | { type: 'wifi'; ssid: string; password?: string; security: string; hidden: boolean }
  | { type: 'email'; to: string; subject?: string; body?: string }
  | { type: 'phone'; number: string }
  | { type: 'sms'; number: string; message?: string }
  | { type: 'geo'; latitude: number; longitude: number; query?: string }
  | { type: 'contact'; name?: string; phone?: string; email?: string; organization?: string; raw: string }
  | { type: 'event'; title?: string; start?: string; end?: string; location?: string; raw: string }
  | { type: 'product'; gtin: string }
  | { type: 'text'; text: string };

/** Split on an unescaped delimiter and unescape \\x sequences. */
function splitEscaped(s: string, delim: string): string[] {
  const out: string[] = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]!;
    if (ch === '\\' && i + 1 < s.length) {
      cur += s[++i];
    } else if (ch === delim) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

const decode = (s: string | undefined) => {
  if (s === undefined) return undefined;
  try {
    return decodeURIComponent(s.replace(/\+/g, ' '));
  } catch {
    return s;
  }
};

function query(q: string | undefined): Record<string, string> {
  const res: Record<string, string> = {};
  if (!q) return res;
  for (const part of q.split('&')) {
    const [k, v] = part.split('=');
    if (k) res[k.toLowerCase()] = decode(v) ?? '';
  }
  return res;
}

function field(raw: string, name: string): string | undefined {
  const m = raw.match(new RegExp(`^${name}(?:;[^:\\n]*)?:(.*)$`, 'im'));
  return m?.[1]?.trim().replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, '\n');
}

/** Work out what a scanned string is: a link, wifi login, contact, and so on. */
export function parseCodeValue(value: string): ParsedPayload {
  const v = value.trim();
  const lower = v.toLowerCase();

  if (/^https?:\/\/\S+$/i.test(v) || /^www\.\S+\.\S+$/i.test(v)) {
    return { type: 'url', url: lower.startsWith('www.') ? `https://${v}` : v };
  }
  if (lower.startsWith('wifi:')) {
    const fields: Record<string, string> = {};
    for (const part of splitEscaped(v.slice(5), ';')) {
      const idx = part.indexOf(':');
      if (idx > 0) fields[part.slice(0, idx).toUpperCase()] = part.slice(idx + 1);
    }
    return {
      type: 'wifi',
      ssid: fields.S ?? '',
      password: fields.P || undefined,
      security: fields.T || 'nopass',
      hidden: (fields.H ?? '').toLowerCase() === 'true',
    };
  }
  if (lower.startsWith('mailto:')) {
    const [to, q] = v.slice(7).split('?');
    const p = query(q);
    return { type: 'email', to: decode(to) ?? '', subject: p.subject, body: p.body };
  }
  if (lower.startsWith('matmsg:')) {
    const f: Record<string, string> = {};
    for (const part of splitEscaped(v.slice(7), ';')) {
      const idx = part.indexOf(':');
      if (idx > 0) f[part.slice(0, idx).toUpperCase()] = part.slice(idx + 1);
    }
    return { type: 'email', to: f.TO ?? '', subject: f.SUB, body: f.BODY };
  }
  if (lower.startsWith('tel:')) return { type: 'phone', number: v.slice(4) };
  if (lower.startsWith('smsto:') || lower.startsWith('sms:')) {
    const rest = v.slice(v.indexOf(':') + 1);
    const [numberPart, ...msg] = rest.split(/[:?]/);
    const message = msg.join(':').replace(/^body=/i, '');
    return { type: 'sms', number: numberPart ?? '', message: message ? decode(message) : undefined };
  }
  if (lower.startsWith('geo:')) {
    const [coords, q] = v.slice(4).split('?');
    const [lat, lng] = (coords ?? '').split(',');
    const latitude = Number(lat);
    const longitude = Number(lng);
    if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
      return { type: 'geo', latitude, longitude, query: query(q).q };
    }
  }
  if (lower.startsWith('begin:vcard')) {
    return {
      type: 'contact',
      name: field(v, 'FN') ?? field(v, 'N')?.split(';').filter(Boolean).reverse().join(' '),
      phone: field(v, 'TEL'),
      email: field(v, 'EMAIL'),
      organization: field(v, 'ORG'),
      raw: v,
    };
  }
  if (lower.startsWith('mecard:')) {
    const f: Record<string, string> = {};
    for (const part of splitEscaped(v.slice(7), ';')) {
      const idx = part.indexOf(':');
      if (idx > 0) f[part.slice(0, idx).toUpperCase()] = part.slice(idx + 1);
    }
    return { type: 'contact', name: f.N?.split(',').reverse().join(' ').trim(), phone: f.TEL, email: f.EMAIL, organization: f.ORG, raw: v };
  }
  if (lower.startsWith('begin:vevent') || lower.startsWith('begin:vcalendar')) {
    return {
      type: 'event',
      title: field(v, 'SUMMARY'),
      start: field(v, 'DTSTART'),
      end: field(v, 'DTEND'),
      location: field(v, 'LOCATION'),
      raw: v,
    };
  }
  if (/^\d{8}$|^\d{12,14}$/.test(v)) return { type: 'product', gtin: v };
  return { type: 'text', text: value };
}
