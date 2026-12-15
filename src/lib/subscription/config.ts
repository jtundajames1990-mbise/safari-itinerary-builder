/**
 * Server-only platform configuration for subscriptions and payments.
 * Only *configured* payment methods are ever surfaced to the UI.
 */

export interface TaxConfig {
  ratePct: number;
  label: string;
  configured: boolean;
}

export function getTaxConfig(): TaxConfig {
  const raw = Number(process.env.SUBSCRIPTION_TAX_RATE_PCT ?? "0");
  const ratePct = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 100) : 0;
  const label = (process.env.SUBSCRIPTION_TAX_LABEL ?? "").trim();
  return {
    ratePct,
    label: label || "Tax",
    configured: ratePct > 0,
  };
}

export interface BankTransferDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  swiftCode: string | null;
  branch: string | null;
  instructions: string | null;
}

export function getBankTransferDetails(): BankTransferDetails | null {
  if (process.env.SUBSCRIPTION_BANK_TRANSFER_ENABLED !== "true") return null;
  const bankName = (process.env.SUBSCRIPTION_BANK_NAME ?? "").trim();
  const accountName = (process.env.SUBSCRIPTION_BANK_ACCOUNT_NAME ?? "").trim();
  const accountNumber = (process.env.SUBSCRIPTION_BANK_ACCOUNT_NUMBER ?? "").trim();
  if (!bankName || !accountName || !accountNumber) return null;
  return {
    bankName,
    accountName,
    accountNumber,
    swiftCode: (process.env.SUBSCRIPTION_BANK_SWIFT ?? "").trim() || null,
    branch: (process.env.SUBSCRIPTION_BANK_BRANCH ?? "").trim() || null,
    instructions: (process.env.SUBSCRIPTION_BANK_INSTRUCTIONS ?? "").trim() || null,
  };
}

export interface StripeConfig {
  secretKey: string;
  webhookSecret: string | null;
}

export function getStripeConfig(): StripeConfig | null {
  const secretKey = (process.env.STRIPE_SECRET_KEY ?? "").trim();
  if (!secretKey) return null;
  return {
    secretKey,
    webhookSecret: (process.env.STRIPE_WEBHOOK_SECRET ?? "").trim() || null,
  };
}

export type PaymentMethodId = "stripe" | "bank_transfer";

export interface PublicPaymentMethod {
  id: PaymentMethodId;
  label: string;
  description: string;
}

/** Only methods that are fully configured are returned — never placeholders. */
export function getPaymentMethods(): PublicPaymentMethod[] {
  const methods: PublicPaymentMethod[] = [];
  if (getStripeConfig()) {
    methods.push({
      id: "stripe",
      label: "Card payment",
      description: "You’ll be redirected to a secure checkout page hosted by Stripe to pay by card.",
    });
  }
  if (getBankTransferDetails()) {
    methods.push({
      id: "bank_transfer",
      label: "Bank transfer",
      description:
        "Transfer the total to the account shown on the next step, quoting your order reference. Your plan activates once our team verifies the payment.",
    });
  }
  return methods;
}

export interface PublicContactConfig {
  email: string | null;
  phone: string | null;
  hours: string | null;
}

export function getContactConfig(): PublicContactConfig {
  return {
    email: (process.env.SUPPORT_EMAIL ?? "").trim() || null,
    phone: (process.env.SUPPORT_PHONE ?? "").trim() || null,
    hours: (process.env.SUPPORT_HOURS ?? "").trim() || null,
  };
}

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

/** Platform admins can verify bank transfers and provider documents. */
export function isPlatformAdmin(user: { role: string; email: string }): boolean {
  if (user.role === "ADMIN" || user.role === "PLATFORM_ADMIN") return true;
  return adminEmails().includes(user.email.trim().toLowerCase());
}

export const ORDER_PENDING_TTL_HOURS = 72;
export const ORDER_AWAITING_TTL_DAYS = 14;
