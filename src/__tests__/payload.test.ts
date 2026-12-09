import { payloads } from '../payload/build';
import { parseCodeValue } from '../payload/parse';

describe('payload builders round-trip through the parser', () => {
  it('wifi, with escaping', () => {
    const s = payloads.wifi({ ssid: 'Cafe;Guest', password: 'p:a"ss', hidden: true });
    expect(s).toBe('WIFI:T:WPA;S:Cafe\\;Guest;P:p\\:a\\"ss;H:true;;');
    expect(parseCodeValue(s)).toEqual({ type: 'wifi', ssid: 'Cafe;Guest', password: 'p:a"ss', security: 'WPA', hidden: true });
    expect(parseCodeValue(payloads.wifi({ ssid: 'Open' }))).toMatchObject({ security: 'nopass', password: undefined });
  });
  it('email, phone, sms, geo, url', () => {
    expect(parseCodeValue(payloads.email('a@b.co', { subject: 'Hi there', body: 'x&y' }))).toEqual({
      type: 'email', to: 'a@b.co', subject: 'Hi there', body: 'x&y',
    });
    expect(parseCodeValue(payloads.phone('+1 (555) 010-9999'))).toEqual({ type: 'phone', number: '+15550109999' });
    expect(parseCodeValue(payloads.sms('+15550109999', 'Hello: you'))).toEqual({ type: 'sms', number: '+15550109999', message: 'Hello: you' });
    expect(parseCodeValue(payloads.geo(12.5, -7.25, 'Office'))).toEqual({ type: 'geo', latitude: 12.5, longitude: -7.25, query: 'Office' });
    expect(parseCodeValue('www.example.com')).toEqual({ type: 'url', url: 'https://www.example.com' });
    expect(parseCodeValue('HTTPS://EXAMPLE.COM/a?b=1')).toMatchObject({ type: 'url' });
  });
  it('contact and event', () => {
    const vc = payloads.contact({ firstName: 'Ana', lastName: 'Roy', organization: 'Acme, Inc', phone: '+15550100', email: 'ana@acme.test' });
    expect(parseCodeValue(vc)).toMatchObject({ type: 'contact', name: 'Ana Roy', organization: 'Acme, Inc', phone: '+15550100', email: 'ana@acme.test' });
    const ev = payloads.event({ title: 'Launch', start: new Date('2026-12-24T10:00:00Z'), location: 'HQ' });
    expect(parseCodeValue(ev)).toMatchObject({ type: 'event', title: 'Launch', start: '20261224T100000Z', location: 'HQ' });
    expect(parseCodeValue('MECARD:N:Roy,Ana;TEL:123;;')).toMatchObject({ type: 'contact', name: 'Ana Roy', phone: '123' });
  });
  it('products and plain text', () => {
    expect(parseCodeValue('5901234123457')).toEqual({ type: 'product', gtin: '5901234123457' });
    expect(parseCodeValue('just words')).toEqual({ type: 'text', text: 'just words' });
  });
});
