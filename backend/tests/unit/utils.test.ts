import { EntryMode, RoleCode } from '@prisma/client';
import { hashSecret, hashToken, signAccessToken, verifyAccessToken, verifySecret } from '../../src/utils/crypto';
import { resolveDateRange } from '../../src/utils/dateRange';
import { formatMoney, toDecimal, toMoneyNumber } from '../../src/utils/decimal';
import { redactSensitiveData } from '../../src/utils/redaction';

describe('Backend Core Utilities', () => {
  it('hashes and verifies secrets with bcrypt', async () => {
    const hash = await hashSecret('4829');
    expect(hash).not.toBe('4829');
    expect(await verifySecret('4829', hash)).toBe(true);
    expect(await verifySecret('0000', hash)).toBe(false);
  });

  it('signs and verifies JWT access tokens with dual identity claims', () => {
    const token = signAccessToken({
      sub: '1',
      householdId: 1,
      role: RoleCode.FAMILY_MEMBER,
      sessionId: 10,
      accountOwnerId: 2,
      entryMode: EntryMode.ASSISTED,
    });
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe('1');
    expect(decoded.accountOwnerId).toBe(2);
    expect(decoded.entryMode).toBe(EntryMode.ASSISTED);
  });

  it('produces deterministic SHA-256 token hashes', () => {
    const h1 = hashToken('sample-refresh-token');
    const h2 = hashToken('sample-refresh-token');
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
  });

  it('handles Decimal money precision accurately', () => {
    const d = toDecimal('1234.56');
    expect(toMoneyNumber(d)).toBe(1234.56);
    expect(formatMoney(d, 'INR')).toContain('1,234.56');
  });

  it('resolves date presets accurately', () => {
    const today = resolveDateRange('today');
    const thisMonth = resolveDateRange('this_month');
    const custom = resolveDateRange('custom', '2026-01-01', '2026-01-31');
    expect(today?.startDate).toBeInstanceOf(Date);
    expect(thisMonth && thisMonth.startDate <= thisMonth.endDate).toBe(true);
    expect(custom?.startDate.toISOString().slice(0, 10)).toBe('2026-01-01');
  });

  it('redacts sensitive credentials from audit payloads', () => {
    const redacted = redactSensitiveData({
      displayName: 'Mom',
      pin: '1234',
      passwordHash: '$2a$12$xyz',
      nested: { cvv: '999', cardLast4: '4321' },
    });
    expect(redacted.pin).toBe('[REDACTED]');
    expect(redacted.passwordHash).toBe('[REDACTED]');
    expect(redacted.nested.cvv).toBe('[REDACTED]');
    expect(redacted.nested.cardLast4).toBe('4321');
  });
});
