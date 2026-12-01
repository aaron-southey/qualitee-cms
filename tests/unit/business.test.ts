import { describe, expect, it } from 'vitest';
import { disclosureLine, legalEntity } from '../../src/lib/business';

const soleTrader = { businessName: 'Qualitee', ownerName: 'Aaron Southey', legalName: '', companyRegNo: '' };

describe('business identity', () => {
  it('describes a sole trader trading name', () => {
    expect(legalEntity(soleTrader)).toBe('Aaron Southey, trading as Qualitee');
    expect(disclosureLine(soleTrader, 2026)).toBe('© 2026 Qualitee is a trading name of Aaron Southey.');
  });

  it('switches to company details once incorporated', () => {
    const company = {
      ...soleTrader,
      legalName: 'Qualitee Ltd',
      companyRegNo: '12345678',
      registeredAddress: '1 High St, Leeds',
      icoNumber: 'ZA123456',
    };
    expect(legalEntity(company)).toBe('Qualitee Ltd');
    expect(disclosureLine(company, 2026)).toBe(
      '© 2026 Qualitee Ltd. Registered in England and Wales, company no. 12345678. Registered office: 1 High St, Leeds. ICO registration: ZA123456.',
    );
  });

  it('never prints empty placeholders', () => {
    expect(disclosureLine({ ...soleTrader, icoNumber: null, registeredAddress: null }, 2026)).not.toMatch(
      /undefined|null|: \./,
    );
  });
});
