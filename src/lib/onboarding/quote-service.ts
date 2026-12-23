import type { QuoteVersionState } from "@/lib/onboarding/types";

export interface QuoteStateCandidate {
  state: QuoteVersionState;
  validUntil: Date;
  requiresCustomQuote: boolean;
  supersededByVersionId?: string | null;
}

/**
 * Only unaccepted ISSUED quotes can expire. Accepted quotes NEVER expire automatically.
 */
export function isQuoteVersionExpired(
  quote: Pick<QuoteStateCandidate, "state" | "validUntil">,
  now = new Date()
): boolean {
  if (quote.state === "EXPIRED") return true;
  if (quote.state !== "ISSUED") return false;
  return quote.validUntil.getTime() < now.getTime();
}

export function canAcceptQuoteVersion(
  quote: QuoteStateCandidate,
  now = new Date()
): {
  allowed: boolean;
  code?: "QUOTE_EXPIRED" | "QUOTE_SUPERSEDED" | "UNPRICED_FEATURE" | "INVALID_STATE";
  message?: string;
} {
  if (quote.state === "SUPERSEDED" || quote.supersededByVersionId) {
    return {
      allowed: false,
      code: "QUOTE_SUPERSEDED",
      message: "A newer quotation version has been issued. Please review the latest version.",
    };
  }
  if (quote.state === "ACCEPTED") {
    return {
      allowed: false,
      code: "INVALID_STATE",
      message: "This quotation version has already been accepted.",
    };
  }
  if (quote.state !== "ISSUED") {
    return {
      allowed: false,
      code: "INVALID_STATE",
      message: `Quotation cannot be accepted from state '${quote.state}'.`,
    };
  }
  if (isQuoteVersionExpired(quote, now)) {
    return {
      allowed: false,
      code: "QUOTE_EXPIRED",
      message: "This quotation offer has expired. Please request a refreshed quote.",
    };
  }
  if (quote.requiresCustomQuote) {
    return {
      allowed: false,
      code: "UNPRICED_FEATURE",
      message:
        "This quotation contains custom-priced items pending administrator review and cannot be accepted yet.",
    };
  }
  return { allowed: true };
}

/**
 * Payment QR and evidence submission are permitted ONLY after an ACCEPTED, non-superseded,
 * fully priced quote version exists.
 */
export function canDisplayPaymentInstructions(
  quote: QuoteStateCandidate
): { allowed: boolean; reason?: string } {
  if (quote.state !== "ACCEPTED") {
    return {
      allowed: false,
      reason: "Quotation must be explicitly accepted before payment instructions are shown.",
    };
  }
  if (quote.supersededByVersionId) {
    return {
      allowed: false,
      reason: "This quotation version has been superseded by a newer revision.",
    };
  }
  if (quote.requiresCustomQuote) {
    return {
      allowed: false,
      reason: "Unresolved custom pricing blocks payment collection.",
    };
  }
  return { allowed: true };
}
