import { describe, expect, it } from 'vitest';
import { checkLegalProfile } from '@/lib/domain/legal-profile';

describe('checkLegalProfile', () => {
  const form = (fields: Record<string, string>) => {
    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) data.set(key, value);
    return data;
  };
  const VALID = {
    phone: ' 028 3822 1234 ',
    address: ' 12 Nguyễn Huệ, Quận 1 ',
    taxCode: '0312345678-001',
    bankAccount: '0123 456.789',
    bankName: 'ACB',
    representativeTitle: 'Giám đốc',
  };

  it('trims the fields and keeps only the digits of the account', () => {
    expect(checkLegalProfile(form(VALID))).toEqual({
      ok: true,
      value: { ...VALID, phone: '028 3822 1234', address: '12 Nguyễn Huệ, Quận 1', bankAccount: '0123456789' },
    });
  });

  it('names each field that is wrong', () => {
    const checked = checkLegalProfile(form({ ...VALID, taxCode: '12345', bankAccount: '12ab', representativeTitle: ' ' }));
    expect(checked.ok).toBe(false);
    expect(Object.keys(checked.ok ? {} : checked.errors).sort()).toEqual(['bankAccount', 'representativeTitle', 'taxCode']);
  });

  it.each(['', '12345', 'abc 123456', '++++++'])('refuses the phone %j', (phone) => {
    expect(checkLegalProfile(form({ ...VALID, phone }))).toMatchObject({ ok: false, errors: { phone: expect.any(String) } });
  });
});
