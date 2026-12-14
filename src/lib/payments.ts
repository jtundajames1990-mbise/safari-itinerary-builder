/**
 * Payment integration interface.
 *
 * Manual payments (bank transfer, cash, card terminal) are fully supported.
 * Online gateways plug in behind `PaymentProvider`; nothing here simulates a
 * successful charge or stores card details.
 */
export interface PaymentRequest {
  bookingId: string;
  amount: number;
  currency: string;
  description: string;
  returnUrl: string;
}

export interface PaymentInitResult {
  provider: string;
  status: "requires_external_confirmation" | "configured_not_implemented";
  reference: string;
  redirectUrl?: string;
  message: string;
}

export interface PaymentProvider {
  name: string;
  configured: boolean;
  initialize(request: PaymentRequest): Promise<PaymentInitResult>;
}

const manualProvider: PaymentProvider = {
  name: "manual",
  configured: true,
  async initialize(request) {
    return {
      provider: "manual",
      status: "configured_not_implemented",
      reference: request.bookingId,
      message:
        "Manual payments are recorded by the operator (bank transfer, cash or card terminal). No charge was attempted.",
    };
  },
};

export function getPaymentProvider(): PaymentProvider {
  if (process.env.STRIPE_SECRET_KEY) {
    // Integration point: implement a Stripe-backed provider here and return it.
    // Until then we keep behavior explicit rather than pretending to charge.
    return {
      name: "stripe",
      configured: true,
      async initialize(request) {
        return {
          provider: "stripe",
          status: "configured_not_implemented",
          reference: request.bookingId,
          message:
            "STRIPE_SECRET_KEY is set but the Stripe provider is not wired up yet. Use manual payment records meanwhile.",
        };
      },
    };
  }
  return manualProvider;
}

export const PAYMENT_METHODS = ["BANK_TRANSFER", "CASH", "CARD_TERMINAL", "OTHER"] as const;
