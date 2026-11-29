import { createFileRoute } from "@tanstack/react-router";
import { type StripeEnv, verifyWebhook } from "@/lib/stripe.server";
import { canVerifyPayment } from "@/lib/payment-verification";

// Only signature-verified live payments may queue real CJ fulfillment; test orders stay open.
async function markPaid(session: any, env: StripeEnv) {
  if (!canVerifyPayment(env, session?.livemode)) return;
  const orderId = session?.metadata?.orderId ?? session?.client_reference_id;
  if (typeof orderId !== "string" || !/^[0-9a-f-]{36}$/.test(orderId)) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order } = await supabaseAdmin.from("orders").select("total_cents").eq("id", orderId).maybeSingle();
  if (!order || session.amount_total !== order.total_cents || String(session.currency).toLowerCase() !== "eur") { console.error("Payment does not match order", orderId); return; }
  await supabaseAdmin.from("orders").update({ status: "betaald", payment_verified_at: new Date().toISOString() }).eq("id", orderId).eq("status", "nieuw").is("payment_verified_at", null);
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") return Response.json({ received: true, ignored: "invalid env" });
        const env: StripeEnv = rawEnv;
        try {
          const event = await verifyWebhook(request, env);
          const s = event.data.object;
          if ((event.type === "checkout.session.completed" && s.payment_status === "paid") || event.type === "checkout.session.async_payment_succeeded") await markPaid(s, env);
          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook error:", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
