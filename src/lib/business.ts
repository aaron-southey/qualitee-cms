export interface BusinessIdentity {
  businessName: string;
  ownerName: string;
  legalName?: string | null;
  companyRegNo?: string | null;
  registeredAddress?: string | null;
  icoNumber?: string | null;
}

/** Who the legal entity is: the registered company once incorporated, otherwise the sole trader. */
export function legalEntity(s: BusinessIdentity): string {
  return s.legalName?.trim() || `${s.ownerName}, trading as ${s.businessName}`;
}

/** UK disclosure line for the footer. Only states what is actually set. */
export function disclosureLine(s: BusinessIdentity, year: number): string {
  const parts: string[] = [];
  if (s.legalName?.trim() && s.companyRegNo?.trim()) {
    parts.push(
      `© ${year} ${s.legalName.trim()}. Registered in England and Wales, company no. ${s.companyRegNo.trim()}.`,
    );
    if (s.registeredAddress?.trim()) parts.push(`Registered office: ${s.registeredAddress.trim()}.`);
  } else {
    parts.push(`© ${year} ${s.businessName} is a trading name of ${s.ownerName}.`);
    if (s.registeredAddress?.trim()) parts.push(`Business address: ${s.registeredAddress.trim()}.`);
  }
  if (s.icoNumber?.trim()) parts.push(`ICO registration: ${s.icoNumber.trim()}.`);
  return parts.join(' ');
}
