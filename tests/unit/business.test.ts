import { describe, expect, it } from 'vitest';
import { dataController, disclosureLine, operatorName } from '../../src/lib/business';

const preCompany = { businessName: 'QUALITEE', ownerName: 'Aaron Southey', legalName: '', companyRegNo: '' };

describe('business identity', () => {
  it('shows only the brand before incorporation', () => {
    expect(disclosureLine(preCompany, 2026)).toBe('© 2026 QUALITEE.');
    expect(disclosureLine(preCompany, 2026)).not.toContain('Aaron');
    expect(operatorName(preCompany)).toBe('QUALITEE');
  });

  it('still identifies the data controller for UK GDPR', () => {
    expect(dataController(preCompany)).toBe('Aaron Southey, who runs QUALITEE');
  });

  it('switches to company details once incorporated', () => {
    const company = {
      ...preCompany,
      legalName: 'QUALITEE Ltd',
      companyRegNo: '12345678',
      registeredAddress: '1 High St, Bristol',
      icoNumber: 'ZA123456',
    };
    expect(operatorName(company)).toBe('QUALITEE Ltd');
    expect(dataController(company)).toBe('QUALITEE Ltd');
    expect(disclosureLine(company, 2026)).toBe(
      '© 2026 QUALITEE Ltd. Registered in England and Wales, company no. 12345678. Registered office: 1 High St, Bristol. ICO registration: ZA123456.',
    );
  });

  it('never prints empty placeholders', () => {
    expect(disclosureLine({ ...preCompany, icoNumber: null, registeredAddress: null }, 2026)).not.toMatch(
      /undefined|null|: \./,
    );
  });
});
