export interface BusinessIdentity {
  businessName: string;
  ownerName: string;
  legalName?: string | null;
  companyRegNo?: string | null;
  registeredAddress?: string | null;
  icoNumber?: string | null;
}

const set = (v?: string | null) => (v ?? '').trim();

/** True once a registered company name and number are filled in. */
export function isIncorporated(s: BusinessIdentity): boolean {
  return Boolean(set(s.legalName) && set(s.companyRegNo));
}

/** Public-facing name of whoever operates the site: the company once incorporated, otherwise the brand. */
export function operatorName(s: BusinessIdentity): string {
  return isIncorporated(s) ? set(s.legalName) : s.businessName;
}

/**
 * The data controller for the privacy policy. UK GDPR requires the controller to be identified, so until a
 * company exists this has to be the individual behind the business.
 */
export function dataController(s: BusinessIdentity): string {
  return isIncorporated(s) ? set(s.legalName) : `${s.ownerName}, who runs ${s.businessName}`;
}

/** Footer line. Only states what is actually set, and never shows the owner's name. */
export function disclosureLine(s: BusinessIdentity, year: number): string {
  const parts: string[] = [];
  if (isIncorporated(s)) {
    parts.push(
      `© ${year} ${set(s.legalName)}. Registered in England and Wales, company no. ${set(s.companyRegNo)}.`,
    );
    if (set(s.registeredAddress)) parts.push(`Registered office: ${set(s.registeredAddress)}.`);
  } else {
    parts.push(`© ${year} ${s.businessName}.`);
  }
  if (set(s.icoNumber)) parts.push(`ICO registration: ${set(s.icoNumber)}.`);
  return parts.join(' ');
}
