export type NeedInput = {
  product: string;
  hs_code: string;
  quantity: string;
  unit: string;
  country: string;
  port: string;
  payment_terms: string;
  supplier_country_allowed: string;
};

export type NeedCheck = {
  duplicate?: boolean;
  hsValid: boolean;
  quantityPresent: boolean;
  termsPresent: boolean;
  verified: boolean;
};

const HS_FORMAT = /^\d{4,6}$/;

export function normalizeHs(hs: string): string {
  return hs.replace(/[.\s-]/g, "");
}

export function checkNeed(input: NeedInput): NeedCheck {
  const hsValid = HS_FORMAT.test(normalizeHs(input.hs_code));
  const quantityPresent = Number.isFinite(Number(input.quantity)) && Number(input.quantity) > 0 && ["kg","ton","tons","tonne","tonnes"].includes(input.unit.trim().toLowerCase());
  const termsPresent = ["TT", "LC", "DP", "DA"].includes(input.payment_terms.trim());
  return {
    hsValid,
    quantityPresent,
    termsPresent,
    verified: hsValid && quantityPresent && termsPresent && Boolean(input.product && input.country && input.port && input.supplier_country_allowed),
  };
}
