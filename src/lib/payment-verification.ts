/** Sandbox events must never authorize real fulfillment, even with a live URL parameter. */
export function canVerifyPayment(env: "sandbox" | "live", livemode: unknown): boolean {
  return env === "live" && livemode === true;
}