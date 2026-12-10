import { formatINR, formatShortDate, getInitials } from '../src/utils/formatters';
import { translations } from '../src/constants/i18n';

describe('Frontend Formatters and Bilingual i18n', () => {
  it('formats INR currency amounts cleanly', () => {
    expect(formatINR(10000)).toBe('₹10,000.00');
    expect(formatINR(0)).toBe('₹0.00');
    expect(formatINR(null)).toBe('₹0.00');
  });

  it('extracts member initials accurately', () => {
    expect(getInitials('Mom')).toBe('MO');
    expect(getInitials('Rameshbhai Patel')).toBe('RP');
    expect(getInitials('')).toBe('?');
  });

  it('formats dates cleanly', () => {
    const formatted = formatShortDate('2026-12-10T00:00:00.000Z');
    expect(formatted).toContain('2026');
  });

  it('contains matching translation keys for English and Gujarati', () => {
    const enKeys = Object.keys(translations.en);
    const guKeys = Object.keys(translations.gu);
    expect(enKeys).toEqual(guKeys);
    expect(translations.gu.appName).toBeTruthy();
  });
});
