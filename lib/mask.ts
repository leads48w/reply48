export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "••••@company.com";
  return `${local[0]}••••@${domain}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\d/g, "•");
  return digits;
}

export function maskCompany(name: string): string {
  return name;
}
