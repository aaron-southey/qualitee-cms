import { describe, expect, it } from 'vitest';
import { dataController, disclosureLine, operatorName } from '../../src/lib/business';

const preCompany = { businessName: 'Qualitee', ownerName: 'Aaron Southey', legalName: '', companyRegNo: '' };

describe('business identity', () => {
  it('shows only the brand before incorporation', () => {
    expect(disclosureLine(preCompany, 2026)).toBe('© 2026 Qualitee.');
    expect(disclosureLine(preCompany, 2026)).not.toContain('Aaron');
    expect(operatorName(preCompany)).toBe('Qualitee');
  });

  it('still identifies the data controller for UK GDPR', () => {
    expect(dataController(preCompany)).toBe('Aaron Southey, who runs Qualitee');
  });

  it('switches to company details once incorporated', () => {
    const company = {
      ...preCompany,
      legalName: 'Qualitee Ltd',
      companyRegNo: '12345678',
      registeredAddress: '1 High St, Bristol',
      icoNumber: 'ZA123456',
    };
    expect(operatorName(company)).toBe('Qualitee Ltd');
    expect(dataController(company)).toBe('Qualitee Ltd');
    expect(disclosureLine(company, 2026)).toBe(
      '© 2026 Qualitee Ltd. Registered in England and Wales, company no. 12345678. Registered office: 1 High St, Bristol. ICO registration: ZA123456.',
    );
  });

  it('never prints empty placeholders', () => {
    expect(disclosureLine({ ...preCompany, icoNumber: null, registeredAddress: null }, 2026)).not.toMatch(
      /undefined|null|: \./,
    );
  });
});
