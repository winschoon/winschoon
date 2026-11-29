import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js";
import { useServerFn } from "@tanstack/react-start";
import { useCallback } from "react";
import { getStripe, getStripeEnvironment } from "@/lib/stripe";
import { createOrderCheckout } from "@/lib/payments.functions";

export function OrderCheckout({ orderId, returnUrl }: { orderId: string; returnUrl: string }) {
  const create = useServerFn(createOrderCheckout);
  const fetchClientSecret = useCallback(async () => {
    const r = await create({ data: { orderId, returnUrl, environment: getStripeEnvironment() } });
    if ("error" in r) throw new Error(r.error);
    if (!r.clientSecret) throw new Error("Stripe gaf geen betaalsessie terug");
    return r.clientSecret;
  }, [create, orderId, returnUrl]);
  return <EmbeddedCheckoutProvider stripe={getStripe()} options={{ fetchClientSecret }}><EmbeddedCheckout /></EmbeddedCheckoutProvider>;
}

export function PaymentTestModeBanner() {
  const token = import.meta.env['VITE_PAYMENTS_CLIENT_TOKEN'] as string | undefined;
  if (!token) return <p className="rounded bg-red-100 px-3 py-2 text-sm text-red-800">Online betalen is nog niet geactiveerd.</p>;
  if (token.startsWith("pk_test_")) return <p className="rounded bg-orange-100 px-3 py-2 text-sm text-orange-800">Testmodus: betalingen in de preview zijn niet echt.</p>;
  return null;
}
